import React, { useEffect, useState } from 'react';
import { useApp } from './ctx';
import * as auth from './auth';

export function Admin() {
    const { ui, user } = useApp();
    const ar = ui === 'ar';
    const [rows, setRows] = useState<auth.Profile[] | null>(null);
    const [err, setErr] = useState('');
    const [busyId, setBusyId] = useState('');
    const [q, setQ] = useState('');

    const load = async () => {
        const cur = auth.loadSession();
        const s = cur && await auth.fresh(cur);
        if (!s) return;
        try { setRows(await auth.listUsers(s)); setErr(''); } catch { setErr(ar ? 'تعذّر تحميل المستخدمين' : 'Could not load users'); }
    };
    useEffect(() => { void load(); const iv = setInterval(load, 30000); return () => clearInterval(iv); }, []);

    const toggle = async (p: auth.Profile) => {
        const ok = window.confirm(p.blocked
            ? (ar ? 'فك الحظر عن ' + p.email + '؟' : 'Unblock ' + p.email + '?')
            : (ar ? 'حظر ' + p.email + '؟ مش هيقدر يدخل التطبيق.' : 'Block ' + p.email + '? They will not be able to use the app.'));
        if (!ok) return;
        const cur = auth.loadSession();
        const s = cur && await auth.fresh(cur);
        if (!s) return;
        setBusyId(p.id);
        try { await auth.setBlocked(s, p.id, !p.blocked); await load(); } catch { setErr(ar ? 'فشلت العملية' : 'Action failed'); }
        setBusyId('');
    };

    const fmt = (d: string | null) => d ? new Date(d).toLocaleString(ar ? 'ar-EG-u-nu-latn' : 'en-GB', { dateStyle: 'medium', timeStyle: 'short' }) : (ar ? 'لسه' : 'never');
    const list = (rows || []).filter((r) => r.email.toLowerCase().includes(q.trim().toLowerCase()));
    const total = rows ? rows.length : 0;
    const blocked = rows ? rows.filter((r) => r.blocked).length : 0;
    const active = rows ? rows.filter((r) => r.last_seen && Date.now() - new Date(r.last_seen).getTime() < 24 * 3600 * 1000).length : 0;

    return <div className="tr-admin">
        <div className="tr-admin-stats">
            <div><b>{total}</b><span>{ar ? 'مستخدم' : 'users'}</span></div>
            <div><b>{active}</b><span>{ar ? 'نشط آخر 24 ساعة' : 'active 24h'}</span></div>
            <div><b>{blocked}</b><span>{ar ? 'محظور' : 'blocked'}</span></div>
        </div>
        <input className="tr-auth-input" dir="ltr" placeholder={ar ? 'بحث بالإيميل' : 'Search email'} value={q} onChange={(e) => setQ(e.target.value)} />
        {err && <p className="tr-auth-err" role="alert">{err}</p>}
        {!rows && !err && <p className="tr-about">…</p>}
        <ul className="tr-admin-list">
            {list.map((p) => <li key={p.id} className={'tr-admin-row' + (p.blocked ? ' is-blocked' : '')}>
                <div className="tr-admin-info">
                    <strong dir="ltr">{p.email}{p.is_admin ? <em className="tr-admin-badge">admin</em> : null}{p.blocked ? <em className="tr-admin-badge tr-bad">{ar ? 'محظور' : 'blocked'}</em> : null}</strong>
                    <span>{ar ? 'سجّل: ' : 'Joined: '}{fmt(p.created_at)}</span>
                    <span>{ar ? 'آخر دخول: ' : 'Last seen: '}{fmt(p.last_seen)}</span>
                </div>
                {!p.is_admin && p.id !== (user && user.id) && <button type="button" className="file-button" data-variant={p.blocked ? 'primary' : 'secondary'} disabled={busyId === p.id} onClick={() => { void toggle(p); }}>
                    {p.blocked ? (ar ? 'فك الحظر' : 'Unblock') : (ar ? 'حظر' : 'Block')}
                </button>}
            </li>)}
        </ul>
    </div>;
}
