import React, { useState } from 'react';
import { useApp } from './ctx';
import { Icon } from './icons';

const MSG: Record<string, [string, string]> = {
    invalid_credentials: ['الإيميل أو الباسورد غلط', 'Wrong email or password'],
    user_already_exists: ['الإيميل ده مسجل قبل كده، سجّل دخول', 'This email is already registered, sign in instead'],
    email_exists: ['الإيميل ده مسجل قبل كده، سجّل دخول', 'This email is already registered, sign in instead'],
    weak_password: ['الباسورد ضعيف، استخدم 6 حروف على الأقل', 'Password is too weak, use at least 6 characters'],
    validation_failed: ['اكتب إيميل صحيح', 'Enter a valid email'],
    email_address_invalid: ['اكتب إيميل صحيح', 'Enter a valid email'],
    user_banned: ['حسابك محظور من استخدام التطبيق. تواصل مع المسؤول.', 'Your account is blocked from using this app. Contact the admin.'],
    over_request_rate_limit: ['محاولات كتير، جرّب بعد شوية', 'Too many attempts, try again shortly'],
    over_email_send_rate_limit: ['محاولات كتير، جرّب بعد شوية', 'Too many attempts, try again shortly'],
};

export function AuthForm() {
    const { ui, login, blockedMsg } = useApp();
    const ar = ui === 'ar';
    const [mode, setMode] = useState<'in' | 'up'>('in');
    const [email, setEmail] = useState('');
    const [pw, setPw] = useState('');
    const [busy, setBusy] = useState(false);
    const [err, setErr] = useState('');

    const submit = async (e: React.FormEvent) => {
        e.preventDefault();
        setErr('');
        if (!email.includes('@')) { setErr(ar ? 'اكتب إيميل صحيح' : 'Enter a valid email'); return; }
        if (pw.length < 6) { setErr(ar ? 'الباسورد 6 حروف على الأقل' : 'Password must be at least 6 characters'); return; }
        setBusy(true);
        try { await login(email.trim(), pw, mode); }
        catch (x: any) {
            const m = MSG[String(x && x.message)];
            setErr(m ? m[ar ? 0 : 1] : (ar ? 'حصل خطأ، جرّب تاني' : 'Something went wrong, try again'));
        }
        setBusy(false);
    };

    return <form className="tr-auth" onSubmit={submit} noValidate>
        <h3 className="tr-auth-title">{mode === 'in' ? (ar ? 'تسجيل الدخول' : 'Sign in') : (ar ? 'إنشاء حساب' : 'Create account')}</h3>
        <label className="tr-auth-label">{ar ? 'الإيميل' : 'Email'}
            <input className="tr-auth-input" type="email" inputMode="email" autoComplete="email" dir="ltr" value={email} onChange={(e) => setEmail(e.target.value)} />
        </label>
        <label className="tr-auth-label">{ar ? 'الباسورد' : 'Password'}
            <input className="tr-auth-input" type="password" autoComplete={mode === 'in' ? 'current-password' : 'new-password'} dir="ltr" value={pw} onChange={(e) => setPw(e.target.value)} />
        </label>
        {blockedMsg && !err && <p className="tr-auth-err" role="alert">{ar ? 'تم حظر حسابك من استخدام التطبيق. تواصل مع المسؤول.' : 'Your account has been blocked from using this app. Contact the admin.'}</p>}
        {err && <p className="tr-auth-err" role="alert">{err}</p>}
        <button type="submit" className="file-button tr-auth-submit" data-variant="primary" disabled={busy}>
            {busy ? '…' : mode === 'in' ? (ar ? 'دخول' : 'Sign in') : (ar ? 'إنشاء الحساب' : 'Sign up')}
        </button>
        <button type="button" className="tr-auth-switch" onClick={() => { setMode(mode === 'in' ? 'up' : 'in'); setErr(''); }}>
            {mode === 'in' ? (ar ? 'معندكش حساب؟ سجّل حساب جديد' : 'No account? Create one') : (ar ? 'عندك حساب؟ سجّل دخول' : 'Have an account? Sign in')}
        </button>
    </form>;
}

export function Account() {
    const { ui, user, logout, syncState } = useApp();
    const ar = ui === 'ar';
    if (!user) return <div className="tr-account">
        <p className="tr-about" dir="auto">{ar ? 'سجّل دخول عشان المفضلة والسجل والكلمات المحفوظة تتحفظ على حسابك وتلاقيها على أي جهاز.' : 'Sign in to keep your favorites, history and saved words on your account, on any device.'}</p>
        <AuthForm />
    </div>;
    const st = syncState === 'syncing' ? (ar ? 'جارٍ المزامنة…' : 'Syncing…') : syncState === 'error' ? (ar ? 'تعذّرت المزامنة' : 'Sync failed') : (ar ? 'تمت المزامنة' : 'Synced');
    return <div className="tr-account">
        <div className="tr-auth-card">
            <span className="tr-brandmark"><Icon name="user" size={18} /></span>
            <div className="tr-auth-who">
                <span className="tr-auth-hint">{ar ? 'مسجّل دخول بـ' : 'Signed in as'}</span>
                <strong dir="ltr" className="tr-auth-email">{user.email}</strong>
                <span className="tr-auth-hint" data-testid="sync">{st}</span>
            </div>
        </div>
        <button type="button" className="file-button" data-variant="secondary" onClick={() => { void logout(); }}>{ar ? 'تسجيل الخروج' : 'Sign out'}</button>
    </div>;
}

export function LoginGate({ children }: { children: React.ReactNode }) {
    const { user, ready, ui } = useApp();
    if (!user) return <div className="tr-account">
        <p className="tr-about" dir="auto">{ar(ui) ? 'المفضلة والسجل خاصين بحسابك. سجّل دخول عشان تستخدمهم.' : 'Favorites and history belong to your account. Sign in to use them.'}</p>
        <AuthForm />
    </div>;
    if (!ready) return <p className="tr-about">…</p>;
    return <>{children}</>;
}
function ar(ui: string) { return ui === 'ar'; }
