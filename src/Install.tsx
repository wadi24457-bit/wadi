import React, { useEffect, useState } from 'react';
import { useApp } from './ctx';

function isStandalone(): boolean {
    try {
        return window.matchMedia('(display-mode: standalone)').matches || (navigator as any).standalone === true || document.referrer.startsWith('android-app://');
    } catch { return false; }
}

export function InstallButton() {
    const { ui } = useApp();
    const ar = ui === 'ar';
    const [ready, setReady] = useState(!!(window as any).__bip);
    const [done, setDone] = useState(isStandalone());
    const [help, setHelp] = useState(false);
    useEffect(() => {
        const a = () => setReady(true);
        const b = () => setDone(true);
        window.addEventListener('bipready', a);
        window.addEventListener('appinstalled', b);
        return () => { window.removeEventListener('bipready', a); window.removeEventListener('appinstalled', b); };
    }, []);
    if (done) return null;
    const ios = /iphone|ipad|ipod/i.test(navigator.userAgent);
    const click = async () => {
        const e = (window as any).__bip;
        if (e) {
            e.prompt();
            try { const r = await e.userChoice; if (r && r.outcome === 'accepted') setDone(true); } catch { /* ignore */ }
            (window as any).__bip = null; setReady(false);
        } else setHelp(true);
    };
    return <>
        <button type="button" className="tr-install" onClick={() => { void click(); }}>
            <span aria-hidden="true">＋</span> {ar ? 'ثبّت على الشاشة الرئيسية' : 'Add to home screen'}
        </button>
        {help && <div className="tr-install-help" role="dialog" onClick={() => setHelp(false)}>
            <div className="tr-install-card" onClick={(e) => e.stopPropagation()}>
                <strong>{ar ? 'ثبّت wadi على موبايلك' : 'Install wadi'}</strong>
                <p dir="auto">{ios
                    ? (ar ? 'دوس زر المشاركة في سفاري، وبعدين "إضافة إلى الشاشة الرئيسية".' : 'Tap the Share button in Safari, then "Add to Home Screen".')
                    : (ar ? 'افتح قايمة المتصفح (⋮) وبعدين "تثبيت التطبيق" أو "إضافة إلى الشاشة الرئيسية".' : 'Open the browser menu (⋮), then "Install app" or "Add to Home screen".')}</p>
                <button type="button" className="file-button" data-variant="primary" onClick={() => setHelp(false)}>{ar ? 'تمام' : 'OK'}</button>
            </div>
        </div>}
    </>;
}
