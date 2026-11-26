import React, { useEffect, useRef, useState } from 'react';

export function FileCard({ children, lang, dir }: any) {
    return <div className="sh-card" lang={lang} dir={dir}>{children}</div>;
}
export function Closing({ children }: any) { return <footer className="sh-closing">{children}</footer>; }
export function Group({ label, heading, children }: any) {
    return <div className="sh-group">{heading ? <h3 className="sh-group-heading">{typeof heading === 'string' ? heading : label}</h3> : <span className="sh-group-label">{label}</span>}{children}</div>;
}
export function Callout({ title, tone, children }: any) {
    return <div className={'sh-callout sh-callout-' + (tone || 'neutral')}>{title && <strong className="sh-callout-title">{title}</strong>}<div>{children}</div></div>;
}
export function Caption({ children }: any) { return <p className="sh-caption">{children}</p>; }
export function TextLink({ href, children }: any) { return <a href={href} target="_blank" rel="noopener noreferrer">{children}</a>; }

export function FileButton({ variant = 'primary', compact, disabled, onClick, children }: any) {
    return <button type="button" className="file-button" data-variant={variant} data-compact={compact ? 'true' : undefined} disabled={disabled} onClick={onClick}>{children}</button>;
}

export function CopyButton({ text, label = 'Copy', compact }: any) {
    const [state, setState] = useState<'idle' | 'ok' | 'fail'>('idle');
    const copy = async () => {
        try {
            await navigator.clipboard.writeText(text);
            setState('ok');
        } catch {
            try {
                const ta = document.createElement('textarea');
                ta.value = text;
                ta.style.position = 'fixed';
                ta.style.opacity = '0';
                document.body.appendChild(ta);
                ta.select();
                document.execCommand('copy');
                ta.remove();
                setState('ok');
            } catch { setState('fail'); }
        }
        setTimeout(() => setState('idle'), 2000);
    };
    return <button type="button" className="file-button" data-variant="secondary" data-compact={compact ? 'true' : undefined} onClick={() => { void copy(); }}>
        {state === 'ok' ? '✓ ' : ''}{state === 'fail' ? 'Copy blocked' : label}
    </button>;
}

export function ChoiceRow({ label, options, value, onChange }: any) {
    return <div className="sh-choice"><span className="sh-group-label">{label}</span>
        <div className="sh-choice-row">{options.map((o: any) => <button type="button" key={o.value} disabled={o.unavailable}
            className={'sh-choice-btn' + (value === o.value ? ' is-on' : '')} onClick={() => onChange(o.value)}>{o.label}</button>)}</div>
    </div>;
}

export function Slider({ label, min, max, value, onChange, describe }: any) {
    return <div className="sh-slider"><span className="sh-group-label">{label}</span>
        <div className="sh-slider-row"><input type="range" min={min} max={max} step={0.05} value={value} onChange={(e) => onChange(parseFloat(e.target.value))} />
        <span className="sh-slider-val">{describe ? describe(value) : value}</span></div>
    </div>;
}

export function useLocalState<T>(key: string, initial: T): [T, (v: T) => void, { ready: boolean; message: string }] {
    const [value, setValue] = useState<T>(() => {
        try {
            const raw = localStorage.getItem(key);
            return raw != null ? JSON.parse(raw) as T : initial;
        } catch { return initial; }
    });
    const set = (v: T) => {
        setValue(v);
        try { localStorage.setItem(key, JSON.stringify(v)); } catch { /* full or blocked */ }
    };
    return [value, set, { ready: true, message: '' }];
}

export function useFileContext() { return { isOwnerUser: false }; }
export function useWakeAgent() { return { busy: false, canRetry: false, retryAfterMs: 0, status: 'unavailable', message: '', wakeAgent: () => {}, retry: () => {} }; }
