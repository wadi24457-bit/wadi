import React, { useEffect, useRef, useState } from 'react';
import { Callout, Caption, CopyButton, FileButton } from './kit-shim';
import { listen, sttSupported, sttMessage } from './stt';
import { LANGUAGES, langName, detectLang } from './langs';
import { Mode, MODES, translateText, fastTranslate, runAssist, AssistTool, QuotaError } from './api';
import { useApp, speak, stopSpeak, getRecognizer } from './ctx';
import { Icon } from './icons';

const MAX_LEN = 5000;

export function modeLabel(t: any, mode: Mode): string {
    const key = 'mode' + mode.charAt(0).toUpperCase() + mode.slice(1);
    return t[key] || mode;
}

export function LangSelect({ value, onChange, allowAuto, label }: { value: string; onChange: (v: string) => void; allowAuto?: boolean; label: string }) {
    const { ui, t } = useApp();
    return <label className="tr-langsel">
        <span className="tr-langsel-label">{label}</span>
        <select value={value} onChange={(e) => onChange(e.target.value)} aria-label={label}>
            {allowAuto && <option value="auto">{langName('auto', ui)}</option>}
            {LANGUAGES.map((l) => <option key={l.code} value={l.code}>{ui === 'ar' ? l.ar : l.en}</option>)}
        </select>
    </label>;
}

export function useSpeechInput(onText: (text: string) => void, lang: string) {
    const { ui } = useApp();
    const [listening, setListening] = useState(false);
    const [err, setErr] = useState('');
    const ctl = useRef<{ stop: () => void } | null>(null);
    const supported = sttSupported();
    const start = () => {
        if (listening) return;
        setErr(''); setListening(true);
        ctl.current = listen({
            lang, interim: true,
            onPartial: onText, onFinal: onText,
            onEnd: () => setListening(false),
            onError: (e) => setErr(sttMessage(e, ui === 'ar')),
        });
    };
    const stop = () => { try { ctl.current && ctl.current.stop(); } catch { /* noop */ } };
    return { supported, listening, start, stop, err };
}

export function Translate({ embedded, restore }: { embedded?: boolean; restore?: { item: any; n: number } | null }) {
    const { t, ui, addHistory, isFav, toggleFav, ttsRate, ready } = useApp();
    const [input, setInput] = useState('');
    const [src, setSrc] = useState('auto');
    const [dst, setDst] = useState('en');
    const [mode, setMode] = useState<Mode>('standard');
    const [output, setOutput] = useState('');
    const [usedSrc, setUsedSrc] = useState('');
    const [busy, setBusy] = useState(false);
    const [error, setError] = useState('');
    const [assistOut, setAssistOut] = useState<{ tool: string; text: string } | null>(null);
    const [assistBusy, setAssistBusy] = useState(false);
    const [speaking, setSpeaking] = useState(false);
    const reqRef = useRef(0);
    const mic = useSpeechInput((text) => setInput(text), src);
    const [sugg, setSugg] = useState<string[]>([]);
    const sgCache = useRef<Record<string, string[]>>({});
    const sgId = useRef(0);
    useEffect(() => {
        const m = input.match(/([\p{L}\p{M}'’-]{2,})$/u);
        if (!m) { setSugg([]); return; }
        const w = m[1];
        const lang = src === 'auto' ? detectLang(input) : src;
        const key = lang + '|' + w.toLowerCase();
        if (sgCache.current[key]) { setSugg(sgCache.current[key]); return; }
        const id = ++sgId.current;
        const tm = setTimeout(async () => {
            try {
                const base = lang.split('-')[0];
                const r = await fetch('https://' + base + '.wiktionary.org/w/api.php?action=opensearch&format=json&limit=12&namespace=0&origin=*&search=' + encodeURIComponent(w.toLowerCase()));
                const j = await r.json();
                const lw = w.toLowerCase();
                const out: string[] = [];
                for (const x of (j[1] || []) as string[]) {
                    if (/\s/.test(x) || x.toLowerCase() === lw || !x.toLowerCase().startsWith(lw)) continue;
                    if (!out.includes(x)) out.push(x);
                    if (out.length >= 6) break;
                }
                sgCache.current[key] = out;
                if (id === sgId.current) setSugg(out);
            } catch { if (id === sgId.current) setSugg([]); }
        }, 120);
        return () => clearTimeout(tm);
    }, [input, src]);
    const pick = (w: string) => { setInput((v) => v.replace(/([\p{L}\p{M}'’-]{2,})$/u, w) + ' '); setSugg([]); };

    const run = async (text: string, s: string, d: string, m: Mode, instant: boolean) => {
        const trimmed = text.trim();
        if (!trimmed) { setOutput(''); setError(''); return; }
        if (trimmed.length > MAX_LEN) { setError(t.errorLong); return; }
        const id = ++reqRef.current;
        setBusy(true);
        setError('');
        let quickShown = false;
        try {
            const rs = s === 'auto' ? detectLang(trimmed) : s;
            if (m !== 'standard' && rs !== d) {
                // show the fast translation immediately, then replace it with the styled one
                try {
                    const quick = await fastTranslate(trimmed, rs, d);
                    if (id !== reqRef.current) return;
                    setOutput(quick); setUsedSrc(rs); quickShown = true;
                } catch { /* styled result below */ }
            }
            const result = await translateText(trimmed, s, d, m);
            if (id !== reqRef.current) return;
            setOutput(result);
            setUsedSrc(s === 'auto' ? detectLang(trimmed) : s);
            if (!instant) addHistory({ src: s === 'auto' ? detectLang(trimmed) : s, dst: d, mode: m, input: trimmed, output: result });
        } catch (e) {
            if (id !== reqRef.current) return;
            if (!quickShown) setError(e instanceof QuotaError ? t.errorQuota : t.errorNet);
        } finally {
            if (id === reqRef.current) setBusy(false);
        }
    };

    useEffect(() => {
        if (!restore || !restore.item) return;
        const it = restore.item;
        setInput(it.input);
        setOutput(it.output);
        setSrc(it.src);
        setDst(it.dst);
        setMode(it.mode);
        setUsedSrc(it.src);
        setAssistOut(null);
        setError('');
    }, [restore && restore.n]);

    useEffect(() => {
        if (mode !== 'standard') return;
        const trimmed = input.trim();
        if (!trimmed || trimmed.length > 1200) return;
        const timer = setTimeout(() => { void run(input, src, dst, mode, true); }, 400);
        return () => clearTimeout(timer);
    }, [input, src, dst, mode]);

    const doSwap = () => {
        const effectiveSrc = usedSrc || (src === 'auto' ? detectLang(input) : src);
        setSrc(dst);
        setDst(effectiveSrc);
        if (output) { setInput(output); setOutput(''); }
        setAssistOut(null);
    };

    const doAssist = async (tool: AssistTool) => {
        if (!output.trim() || assistBusy) return;
        setAssistBusy(true);
        try {
            const text = await runAssist(tool, output, input, usedSrc || src, dst, ui);
            setAssistOut({ tool, text });
        } catch { setAssistOut({ tool, text: t.errorNet }); }
        finally { setAssistBusy(false); }
    };

    const doSpeak = () => {
        if (speaking) { stopSpeak(); setSpeaking(false); return; }
        if (speak(output, dst, ttsRate)) { setSpeaking(true); setTimeout(() => setSpeaking(false), Math.min(20000, output.length * 90)); }
    };

    const doShare = async () => {
        try {
            const nav = navigator as any;
            if (nav.share) await nav.share({ title: t.appName, text: output });
        } catch { /* cancelled or unsupported */ }
    };

    const item = { src: usedSrc || (src === 'auto' ? (input ? detectLang(input) : 'en') : src), dst, mode, input: input.trim(), output };
    const starred = !!output && isFav(item);
    const assistTools: { id: AssistTool; label: string }[] = [
        { id: 'grammar', label: t.toolGrammar },
        { id: 'spelling', label: t.toolSpelling },
        { id: 'rewrite', label: t.toolRewrite },
        { id: 'simplify', label: t.toolSimplify },
        { id: 'professional', label: t.toolProfessional },
        { id: 'explain', label: t.toolExplain },
        { id: 'synonyms', label: t.toolSynonyms },
        { id: 'idioms', label: t.toolIdioms },
        { id: 'alternatives', label: t.toolAlternatives },
        { id: 'why', label: t.toolWhy },
    ];

    return <div className="tr-translate">
        {!embedded && <div className="tr-modes" role="group" aria-label={t.mode}>
            {MODES.map((m) => <button type="button" key={m} className={'tr-chip' + (mode === m ? ' is-on' : '')} onClick={() => setMode(m)}>{modeLabel(t, m)}</button>)}
        </div>}
        {mode === 'legal' && <Callout tone="neutral" title={modeLabel(t, 'legal')}>{t.legalNote}</Callout>}
        {mode === 'medical' && <Callout tone="neutral" title={modeLabel(t, 'medical')}>{t.medicalNote}</Callout>}
        <div className="tr-langbar">
            <LangSelect value={src} onChange={(v) => { setSrc(v); setUsedSrc(''); }} allowAuto label={t.from} />
            <button type="button" className="tr-swap" onClick={doSwap} aria-label={t.swap} title={t.swap}><Icon name="swap" /></button>
            <LangSelect value={dst} onChange={setDst} label={t.to} />
        </div>
        <div className="tr-inputwrap">
            <textarea className="tr-textarea" dir="auto" value={input} maxLength={MAX_LEN} placeholder={t.placeholder}
                onChange={(e) => setInput(e.target.value)} rows={5} aria-label={t.placeholder} />
            {sugg.length > 0 && <div className="tr-sugg" dir="auto">{sugg.map((w) => <button key={w} type="button" className="tr-chip" onMouseDown={(e) => e.preventDefault()} onClick={() => pick(w)}>{w}</button>)}</div>}
            <div className="tr-inputbar">
                <span className="tr-count">{input.length.toLocaleString('en')} / {MAX_LEN.toLocaleString('en')} {t.chars}</span>
                <span className="tr-spacer" />
                {mic.supported && <button type="button" className={'tr-mini' + (mic.listening ? ' is-live' : '')} onClick={() => mic.listening ? mic.stop() : mic.start()} aria-label={t.speakA}><Icon name="mic" size={18} />{mic.listening ? <span className="tr-mini-label">{t.listening}</span> : null}</button>}
                {input && <button type="button" className="tr-mini" onClick={() => { setInput(''); setOutput(''); setAssistOut(null); setError(''); }} aria-label={t.clear}><Icon name="x" size={18} /></button>}
            </div>
        </div>
        {mic.err && <Callout tone="warning" title={ui === 'ar' ? 'الميكروفون' : 'Microphone'}>{mic.err}</Callout>}
        {error && <Callout tone="warning" title={ui === 'ar' ? 'تعذرت الترجمة' : 'Translation failed'}>{error}</Callout>}
        <FileButton variant="primary" disabled={busy || !input.trim() || !ready} onClick={() => { void run(input, src, dst, mode, false); }}>
            {busy ? t.translating : t.translate}
        </FileButton>
        {mode === 'standard' && <Caption>{t.quotaNote}</Caption>}
        {!!output && <div className="tr-result">
            <div className="tr-result-head">
                <span className="tr-result-title">{t.result}{usedSrc ? <span className="tr-detected"> · {src === 'auto' ? t.detected + ': ' : ''}{langName(usedSrc, ui)} ← {langName(dst, ui)}</span> : null}</span>
            </div>
            <p className="tr-result-text" dir="auto">{output}</p>
            <div className="tr-actions">
                <CopyButton text={output} label={t.copy} compact />
                {(navigator as any).share ? <button type="button" className="tr-mini" onClick={() => { void doShare(); }}><Icon name="share" size={18} /><span className="tr-mini-label">{t.share}</span></button> : null}
                {'speechSynthesis' in window ? <button type="button" className="tr-mini" onClick={doSpeak}><Icon name={speaking ? 'pause' : 'speaker'} size={18} /><span className="tr-mini-label">{speaking ? t.stop : t.listen}</span></button> : null}
                <button type="button" className={'tr-mini' + (starred ? ' is-starred' : '')} onClick={() => toggleFav(item)}><Icon name="star" size={18} filled={starred} /><span className="tr-mini-label">{starred ? t.savedFav : t.saveFav}</span></button>
            </div>
            <div className="tr-assist">
                <span className="tr-assist-title">{t.assistant}</span>
                <div className="tr-chips">
                    {assistTools.map((tool) => <button type="button" key={tool.id} disabled={assistBusy} className={'tr-chip' + (assistOut && assistOut.tool === tool.id ? ' is-on' : '')} onClick={() => { void doAssist(tool.id); }}>{tool.label}</button>)}
                </div>
                {assistBusy && <Caption>{t.working}</Caption>}
                {assistOut && <div className="tr-assist-out" dir="auto">
                    {assistOut.text.split('\n').filter((l) => l.trim()).map((line, i) => <p key={i}>{line}</p>)}
                </div>}
            </div>
        </div>}
    </div>;
}
