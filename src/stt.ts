import * as auth from './auth';

export function getSR(): any {
    try { const w = window as any; return w.SpeechRecognition || w.webkitSpeechRecognition || null; } catch { return null; }
}
export function canRecord(): boolean {
    return !!(navigator.mediaDevices && navigator.mediaDevices.getUserMedia && typeof (window as any).MediaRecorder !== 'undefined');
}
export function sttSupported(): boolean { return !!getSR() || canRecord(); }

export type SttError = 'denied' | 'nomic' | 'nospeech' | 'failed';
export interface ListenOpts {
    lang: string;
    interim?: boolean;
    onPartial?: (t: string) => void;
    onFinal: (t: string) => void;
    onEnd: () => void;
    onError: (e: SttError) => void;
}

async function probeMic(): Promise<SttError | null> {
    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) return null;
    try {
        const s = await navigator.mediaDevices.getUserMedia({ audio: true });
        s.getTracks().forEach((t) => t.stop());
        return null;
    } catch (e: any) {
        const n = String(e && e.name);
        return n === 'NotFoundError' || n === 'OverconstrainedError' ? 'nomic' : 'denied';
    }
}

async function recordAndTranscribe(o: ListenOpts, ctl: { stopped: boolean; stopNow?: () => void }): Promise<void> {
    let stream: MediaStream;
    try { stream = await navigator.mediaDevices.getUserMedia({ audio: true }); }
    catch { o.onError('denied'); o.onEnd(); return; }
    const MR = (window as any).MediaRecorder;
    const types = ['audio/webm;codecs=opus', 'audio/webm', 'audio/mp4', 'audio/ogg;codecs=opus'];
    const mime = types.find((t) => MR.isTypeSupported && MR.isTypeSupported(t)) || '';
    const rec = new MR(stream, mime ? { mimeType: mime } : undefined);
    const chunks: Blob[] = [];
    rec.ondataavailable = (e: any) => { if (e.data && e.data.size) chunks.push(e.data); };
    let ac: AudioContext | null = null;
    let timer: any = null;
    const finish = new Promise<void>((resolve) => { rec.onstop = () => resolve(); });
    const stopNow = () => { try { if (rec.state !== 'inactive') rec.stop(); } catch { /* noop */ } };
    ctl.stopNow = stopNow;
    try {
        ac = new ((window as any).AudioContext || (window as any).webkitAudioContext)();
        const src = ac!.createMediaStreamSource(stream);
        const an = ac!.createAnalyser(); an.fftSize = 1024; src.connect(an);
        const buf = new Uint8Array(an.fftSize);
        let heard = false; let quietSince = Date.now(); const t0 = Date.now();
        timer = setInterval(() => {
            an.getByteTimeDomainData(buf);
            let peak = 0; for (let i = 0; i < buf.length; i++) peak = Math.max(peak, Math.abs(buf[i] - 128));
            const now = Date.now();
            if (peak > 14) { heard = true; quietSince = now; }
            if ((heard && now - quietSince > 1400) || (!heard && now - t0 > 7000) || now - t0 > 25000) stopNow();
        }, 120);
    } catch { /* no VAD: rely on manual stop and 15s cap */ setTimeout(stopNow, 15000); }
    rec.start();
    await finish;
    if (timer) clearInterval(timer);
    stream.getTracks().forEach((t) => t.stop());
    try { ac && ac.close(); } catch { /* noop */ }
    if (ctl.stopped && !chunks.length) { o.onEnd(); return; }
    const blob = new Blob(chunks, { type: (rec.mimeType || mime || 'audio/webm') });
    if (blob.size < 1500) { o.onError('nospeech'); o.onEnd(); return; }
    try {
        const cur = auth.loadSession();
        const s = cur && await auth.fresh(cur);
        const l = o.lang === 'auto' ? '' : o.lang.split('-')[0];
        const res = await fetch('/api/stt?lang=' + encodeURIComponent(l), {
            method: 'POST',
            headers: { 'Content-Type': blob.type || 'audio/webm', Authorization: 'Bearer ' + (s ? s.access_token : '') },
            body: blob,
        });
        if (!res.ok) throw new Error('stt');
        const j = await res.json();
        const text = String(j.text || '').trim();
        if (text) o.onFinal(text); else o.onError('nospeech');
    } catch { o.onError('failed'); }
    o.onEnd();
}

export function listen(o: ListenOpts): { stop: () => void } {
    const ctl: { stopped: boolean; stopNow?: () => void; rec?: any } = { stopped: false };
    const stop = () => { ctl.stopped = true; try { ctl.rec && ctl.rec.stop(); } catch { /* noop */ } if (ctl.stopNow) ctl.stopNow(); };
    (async () => {
        const bad = await probeMic();
        if (bad) { o.onError(bad); o.onEnd(); return; }
        if (ctl.stopped) { o.onEnd(); return; }
        const SR = getSR();
        let wsFailed = false;
        try { wsFailed = sessionStorage.getItem('tr.ws.fail') === '1'; } catch { /* noop */ }
        if (SR && !wsFailed) {
            let got = false, errored = false;
            const rec = new SR();
            ctl.rec = rec;
            rec.lang = o.lang === 'auto' ? 'ar-EG' : o.lang;
            rec.interimResults = !!o.interim;
            rec.continuous = false;
            let finalText = '';
            rec.onresult = (e: any) => {
                let interim = '';
                for (let i = e.resultIndex; i < e.results.length; i++) {
                    const r = e.results[i];
                    if (r.isFinal) finalText += r[0].transcript; else interim += r[0].transcript;
                }
                got = true;
                if (o.onPartial) o.onPartial(finalText || interim);
            };
            rec.onerror = (e: any) => {
                const c = String(e && e.error);
                if (c === 'no-speech' || c === 'aborted') return;
                errored = true;
                try { sessionStorage.setItem('tr.ws.fail', '1'); } catch { /* noop */ }
            };
            rec.onend = () => {
                if (finalText.trim()) { o.onFinal(finalText.trim()); o.onEnd(); return; }
                if (errored && canRecord() && !ctl.stopped) { void recordAndTranscribe(o, ctl); return; }
                if (!got && !ctl.stopped) o.onError('nospeech');
                o.onEnd();
            };
            try { rec.start(); return; } catch { try { sessionStorage.setItem('tr.ws.fail', '1'); } catch { /* noop */ } }
        }
        if (canRecord()) { await recordAndTranscribe(o, ctl); return; }
        o.onError('failed'); o.onEnd();
    })();
    return { stop };
}

export function sttMessage(e: SttError, ar: boolean): string {
    if (e === 'denied') return ar ? 'الميكروفون مقفول. افتح إعدادات الموقع أو التطبيق واسمح بالميكروفون، وبعدين جرّب تاني.' : 'Microphone is blocked. Allow the microphone in site or app settings, then try again.';
    if (e === 'nomic') return ar ? 'مفيش ميكروفون متاح على الجهاز.' : 'No microphone found on this device.';
    if (e === 'nospeech') return ar ? 'ما سمعتش صوت. قرّب من الميكروفون وجرّب تاني.' : 'I did not hear anything. Move closer and try again.';
    return ar ? 'تعذّر تحويل الصوت لنص. جرّب تاني.' : 'Could not turn your voice into text. Try again.';
}
