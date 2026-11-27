import React, { useEffect, useRef, useState } from 'react';
import { Callout, Caption, CopyButton, FileButton } from './kit-shim';
import { translateText } from './api';
import { loadTesseract } from './loader';
import { useApp, speak } from './ctx';
import { Icon } from './icons';
import { LangSelect } from './Translate';

export function Camera() {
    const { t, ui, ttsRate } = useApp();
    const [imgUrl, setImgUrl] = useState('');
    const [progress, setProgress] = useState<number | null>(null);
    const [text, setText] = useState('');
    const [error, setError] = useState('');
    const [dst, setDst] = useState('en');
    const [busy, setBusy] = useState(false);
    const [result, setResult] = useState('');
    const inputRef = useRef<HTMLInputElement>(null);
    const galleryRef = useRef<HTMLInputElement>(null);
    const videoRef = useRef<HTMLVideoElement>(null);
    const streamRef = useRef<MediaStream | null>(null);
    const [live, setLive] = useState(false);
    const ar = ui === 'ar';
    const stopCam = () => { if (streamRef.current) { streamRef.current.getTracks().forEach((x) => x.stop()); streamRef.current = null; } setLive(false); };
    useEffect(() => () => { if (streamRef.current) streamRef.current.getTracks().forEach((x) => x.stop()); }, []);
    const openCam = async () => {
        setError('');
        const md = navigator.mediaDevices;
        if (!md || !md.getUserMedia) { try { inputRef.current && inputRef.current.click(); } catch { /* noop */ } return; }
        try {
            let st: MediaStream;
            try { st = await md.getUserMedia({ video: { facingMode: { ideal: 'environment' } }, audio: false }); }
            catch (e: any) { if (String(e && e.name) === 'NotAllowedError' || String(e && e.name) === 'SecurityError') throw e; st = await md.getUserMedia({ video: true, audio: false }); }
            streamRef.current = st;
            setLive(true);
            setTimeout(() => { const v = videoRef.current; if (v) { v.srcObject = st; void v.play().catch(() => {}); } }, 30);
        } catch (e: any) {
            const n = String(e && e.name);
            if (n === 'NotAllowedError' || n === 'SecurityError') setError(ar ? 'الكاميرا مش مسموحة. اسمح للتطبيق بالكاميرا من إعدادات التليفون (الأذونات)، أو اختار صورة من المعرض.' : 'Camera permission is blocked. Allow the camera for this app in phone settings, or pick a photo from the gallery.');
            else if (n === 'NotFoundError' || n === 'OverconstrainedError') setError(ar ? 'مفيش كاميرا متاحة على الجهاز. اختار صورة من المعرض.' : 'No camera found. Pick a photo from the gallery.');
            else { try { inputRef.current && inputRef.current.click(); } catch { /* noop */ } }
        }
    };
    const snap = () => {
        const v = videoRef.current;
        if (!v || !v.videoWidth) return;
        const c = document.createElement('canvas');
        c.width = v.videoWidth; c.height = v.videoHeight;
        const ctx = c.getContext('2d');
        if (!ctx) return;
        ctx.drawImage(v, 0, 0);
        c.toBlob((b) => { stopCam(); if (b) void onImage(new File([b], 'capture.jpg', { type: 'image/jpeg' })); }, 'image/jpeg', 0.92);
    };

    const onImage = async (file: File | undefined | null) => {
        setError('');
        setResult('');
        setText('');
        if (!file) return;
        if (file.size > 15 * 1024 * 1024) { setError(t.docsSizeError); return; }
        try { setImgUrl(URL.createObjectURL(file)); } catch { /* preview optional */ }
        setProgress(0);
        try {
            const Tesseract = await loadTesseract();
            const out = await Tesseract.recognize(file, 'ara+eng+deu', {
                logger: (m: any) => { if (m && m.status === 'recognizing text' && typeof m.progress === 'number') setProgress(m.progress); },
            });
            const extracted = (out && out.data && out.data.text ? String(out.data.text) : '').trim();
            setProgress(null);
            if (!extracted) { setError(t.camNone); return; }
            setText(extracted);
        } catch {
            setProgress(null);
            setError(t.errorNet);
        }
    };

    const run = async () => {
        if (!text.trim() || busy) return;
        setBusy(true);
        setError('');
        try { setResult(await translateText(text, 'auto', dst, 'standard')); }
        catch { setError(t.errorNet); }
        finally { setBusy(false); }
    };

    return <div className="tr-camera">
        <p className="tr-hint">{t.camHint}</p>
        <input ref={inputRef} type="file" accept="image/*" capture="environment" className="tr-hidden" onChange={(e) => { void onImage(e.target.files && e.target.files[0]); e.target.value = ''; }} />
        <input ref={galleryRef} type="file" accept="image/*" className="tr-hidden" onChange={(e) => { void onImage(e.target.files && e.target.files[0]); e.target.value = ''; }} />
        {live ? <div className="tr-live">
            <video ref={videoRef} className="tr-livevid" playsInline muted autoPlay />
            <div className="tr-liveact">
                <FileButton variant="primary" onClick={snap}><Icon name="camera" size={18} /> {ar ? 'التقط' : 'Capture'}</FileButton>
                <FileButton variant="secondary" onClick={stopCam}>{ar ? 'إلغاء' : 'Cancel'}</FileButton>
            </div>
        </div> : <div className="tr-liveact">
            <FileButton variant="primary" onClick={() => { void openCam(); }}><Icon name="camera" size={18} /> {ar ? 'افتح الكاميرا' : 'Open camera'}</FileButton>
            <FileButton variant="secondary" onClick={() => { try { galleryRef.current && galleryRef.current.click(); } catch { /* noop */ } }}>{ar ? 'اختيار من المعرض' : 'Choose from gallery'}</FileButton>
        </div>}
        {progress !== null && <div className="tr-progress"><div className="tr-progress-bar" style={{ width: Math.round(progress * 100) + '%' }} /><span className="tr-progress-label">{t.camReading} {Math.round(progress * 100)}%</span></div>}
        {error && <Callout tone="warning" title={t.tabCamera}>{error}</Callout>}
        {imgUrl && <img className="tr-camimg" src={imgUrl} alt="capture" />}
        {!!text && <div className="tr-docinfo">
            <span className="tr-assist-title">{t.camExtracted}</span>
            <textarea className="tr-textarea tr-camtext" dir="auto" value={text} rows={4} onChange={(e) => setText(e.target.value)} />
            <LangSelect value={dst} onChange={setDst} label={t.to} />
            <FileButton variant="primary" disabled={busy || !text.trim()} onClick={() => { void run(); }}>{busy ? t.translating : t.camTranslate}</FileButton>
        </div>}
        {!!result && <div className="tr-result">
            <span className="tr-result-title">{t.result}</span>
            <p className="tr-result-text" dir="auto">{result}</p>
            <div className="tr-actions"><CopyButton text={result} label={t.copy} compact />
                {'speechSynthesis' in window ? <button type="button" className="tr-mini" onClick={() => speak(result, dst, ttsRate)}><Icon name="speaker" size={18} /><span className="tr-mini-label">{t.listen}</span></button> : null}</div>
        </div>}
        <Caption>{t.camFirst}</Caption>
    </div>;
}
