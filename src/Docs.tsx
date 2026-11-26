import React, { useRef, useState } from 'react';
import { Callout, Caption, CopyButton, FileButton } from './kit-shim';
import { translateText } from './api';
import { loadPdfjs } from './loader';
import { useApp } from './ctx';
import { Icon } from './icons';
import { LangSelect } from './Translate';
import { langName } from './langs';

// @ts-ignore vendored UMD library
import mammothImport from './vendor/mammoth.browser.min.js';
const mammoth: any = (mammothImport && (mammothImport as any).extractRawText) ? mammothImport : ((mammothImport as any) && (mammothImport as any).default ? (mammothImport as any).default : null);

export function Docs() {
    const { t, ui } = useApp();
    const [fileName, setFileName] = useState('');
    const [text, setText] = useState('');
    const [error, setError] = useState('');
    const [dst, setDst] = useState('en');
    const [busy, setBusy] = useState(false);
    const [progress, setProgress] = useState<[number, number] | null>(null);
    const [result, setResult] = useState('');
    const inputRef = useRef<HTMLInputElement>(null);

    const pick = () => { try { inputRef.current && inputRef.current.click(); } catch { /* noop */ } };

    const onFile = async (file: File | undefined | null) => {
        setError('');
        setResult('');
        if (!file) return;
        if (file.size > 10 * 1024 * 1024) { setError(t.docsSizeError); return; }
        const name = file.name.toLowerCase();
        try {
            if (name.endsWith('.txt') || name.endsWith('.md')) {
                const content = await file.text();
                setText(content.slice(0, 20000));
                setFileName(file.name);
            } else if (name.endsWith('.pdf')) {
                const pdfjs = await loadPdfjs();
                const doc = await pdfjs.getDocument({ data: await file.arrayBuffer() }).promise;
                const maxPages = Math.min(doc.numPages || 1, 20);
                const pages: string[] = [];
                for (let i = 1; i <= maxPages; i++) {
                    const page = await doc.getPage(i);
                    const content = await page.getTextContent();
                    const pageText = ((content && content.items) || []).map((it: any) => (it && it.str ? String(it.str) : '')).join(' ');
                    if (pageText.trim()) pages.push(pageText.trim());
                    if (pages.join('\n\n').length > 20000) break;
                }
                if (!pages.length) { setError(t.docsTypeError); return; }
                setText(pages.join('\n\n').slice(0, 20000));
                setFileName(file.name);
            } else if (name.endsWith('.docx') && mammoth) {
                const buf = await file.arrayBuffer();
                const out = await mammoth.extractRawText({ arrayBuffer: buf });
                const value = (out && out.value ? String(out.value) : '').trim();
                if (!value) { setError(t.docsTypeError); return; }
                setText(value.slice(0, 20000));
                setFileName(file.name);
            } else {
                setError(t.docsTypeError);
            }
        } catch { setError(t.errorNet); }
    };

    const run = async () => {
        if (!text.trim() || busy) return;
        setBusy(true);
        setError('');
        setResult('');
        try {
            const total = Math.ceil(text.length / 2400) || 1;
            const out = await translateText(text, 'auto', dst, 'standard', (done) => setProgress([Math.min(done + 1, total), total]));
            setResult(out);
        } catch { setError(t.errorNet); }
        finally { setBusy(false); setProgress(null); }
    };

    return <div className="tr-docs">
        <p className="tr-hint">{t.docsHint}</p>
        <input ref={inputRef} type="file" accept=".txt,.md,.docx,.pdf" className="tr-hidden" onChange={(e) => { void onFile(e.target.files && e.target.files[0]); e.target.value = ''; }} />
        <FileButton variant="secondary" onClick={pick}><Icon name="doc" size={18} /> {t.docsPick}</FileButton>
        {error && <Callout tone="warning" title={t.docsTitle}>{error}</Callout>}
        {fileName && <div className="tr-docinfo">
            <p><strong>{t.docsPicked}:</strong> {fileName}</p>
            <p><strong>{t.docsChars}:</strong> {text.length.toLocaleString('en')}</p>
            <LangSelect value={dst} onChange={setDst} label={t.to} />
            <FileButton variant="primary" disabled={busy || !text.trim()} onClick={() => { void run(); }}>{busy ? t.translating : t.docsTranslate}</FileButton>
            {progress && <Caption>{t.docsProgress} {progress[0]} {t.docsOf} {progress[1]}</Caption>}
        </div>}
        {!!result && <div className="tr-result">
            <span className="tr-result-title">{t.docsResult} · {langName(dst, ui)}</span>
            <p className="tr-result-text" dir="auto">{result}</p>
            <div className="tr-actions"><CopyButton text={result} label={t.copy} compact />
                <FileButton variant="secondary" compact onClick={() => {
                    try {
                        const blob = new Blob([result], { type: 'text/plain;charset=utf-8' });
                        const a = document.createElement('a');
                        a.href = URL.createObjectURL(blob);
                        a.download = 'tarjuman-' + fileName.replace(/\.[^.]+$/, '') + '.txt';
                        document.body.appendChild(a);
                        a.click();
                        a.remove();
                        setTimeout(() => { try { URL.revokeObjectURL(a.href); } catch { /* noop */ } }, 2000);
                    } catch { /* noop */ }
                }}>{t.docsDownload}</FileButton></div>
            <details className="tr-details"><summary>{t.docsOriginal}</summary><p dir="auto">{text}</p></details>
        </div>}
        <Caption>{t.docsPdfNote}</Caption>
    </div>;
}
