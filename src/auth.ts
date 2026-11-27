const URL_BASE = 'https://ynplzijtjspzuspvsedu.supabase.co';
const ANON = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InlucGx6aWp0anNwenVzcHZzZWR1Iiwicm9sZSI6ImFub24iLCJpYXQiOjE3OTU2MzEwMjIsImV4cCI6MjExMTIwNzAyMn0.fx01TbP9e0GvEUPOyCYcW5doBEC_7DI9i9oG5j8Y9zU';
const KEY = 'tr.auth.v1';

export interface Session { access_token: string; refresh_token: string; expires_at: number; user: { id: string; email: string }; }

function fromHash(): Session | null {
    try {
        const h = location.hash || '';
        if (h.indexOf('access_token=') < 0) return null;
        const q: Record<string, string> = {};
        h.replace(/^#/, '').split('&').forEach((kv) => { const i = kv.indexOf('='); if (i > 0) q[kv.slice(0, i)] = decodeURIComponent(kv.slice(i + 1)); });
        if (!q.access_token || !q.refresh_token) return null;
        const b = q.access_token.split('.')[1].replace(/-/g, '+').replace(/_/g, '/');
        const p = JSON.parse(decodeURIComponent(escape(atob(b + '==='.slice((b.length + 3) % 4)))));
        const s: Session = {
            access_token: q.access_token, refresh_token: q.refresh_token,
            expires_at: Number(q.expires_at) || Math.floor(Date.now() / 1000) + (Number(q.expires_in) || 3600),
            user: { id: p.sub, email: p.email || '' },
        };
        save(s);
        history.replaceState(null, '', location.pathname + location.search);
        return s;
    } catch { return null; }
}
export function googleSignIn(): void {
    location.href = URL_BASE + '/auth/v1/authorize?provider=google&redirect_to=' + encodeURIComponent(location.origin + '/');
}
export function loadSession(): Session | null {
    const oauth = fromHash(); if (oauth) return oauth;
    try { const r = localStorage.getItem(KEY); return r ? JSON.parse(r) as Session : null; } catch { return null; }
}
function save(s: Session | null) {
    try { if (s) localStorage.setItem(KEY, JSON.stringify(s)); else localStorage.removeItem(KEY); } catch { /* blocked */ }
}
function toSession(j: any): Session {
    return {
        access_token: j.access_token, refresh_token: j.refresh_token,
        expires_at: j.expires_at || Math.floor(Date.now() / 1000) + (j.expires_in || 3600),
        user: { id: j.user.id, email: j.user.email },
    };
}
async function call(path: string, body: any, token?: string): Promise<any> {
    const res = await fetch(URL_BASE + path, {
        method: 'POST',
        headers: { apikey: ANON, 'Content-Type': 'application/json', Authorization: 'Bearer ' + (token || ANON) },
        body: JSON.stringify(body),
    });
    let j: any = {};
    try { j = await res.json(); } catch { /* empty */ }
    if (!res.ok) {
        const msg = String(j.msg || j.error_description || j.message || j.error || 'error');
        const code = String(j.error_code || '');
        throw new Error(code || msg);
    }
    return j;
}

export async function signUp(email: string, password: string): Promise<Session> {
    const j = await call('/auth/v1/signup', { email, password });
    if (!j.access_token) {
        // email confirmation required or user already exists (obfuscated)
        return signIn(email, password);
    }
    const s = toSession(j); save(s); return s;
}
export async function signIn(email: string, password: string): Promise<Session> {
    const j = await call('/auth/v1/token?grant_type=password', { email, password });
    const s = toSession(j); save(s); return s;
}
export async function signOut(s: Session | null): Promise<void> {
    save(null);
    if (!s) return;
    try { await fetch(URL_BASE + '/auth/v1/logout', { method: 'POST', headers: { apikey: ANON, Authorization: 'Bearer ' + s.access_token } }); } catch { /* offline */ }
}
export async function fresh(s: Session): Promise<Session | null> {
    if (s.expires_at - 60 > Date.now() / 1000) return s;
    try {
        const j = await call('/auth/v1/token?grant_type=refresh_token', { refresh_token: s.refresh_token });
        const n = toSession(j); save(n); return n;
    } catch { save(null); return null; }
}

export interface CloudData { history: any[]; favs: any[]; vocab: any[]; }

export async function pull(s: Session): Promise<CloudData | null> {
    const res = await fetch(URL_BASE + '/rest/v1/user_data?select=data&user_id=eq.' + s.user.id, {
        headers: { apikey: ANON, Authorization: 'Bearer ' + s.access_token },
    });
    if (!res.ok) throw new Error('pull');
    const rows = await res.json();
    if (!rows.length) return null;
    const d = rows[0].data || {};
    return { history: d.history || [], favs: d.favs || [], vocab: d.vocab || [] };
}
export async function push(s: Session, data: CloudData): Promise<void> {
    const res = await fetch(URL_BASE + '/rest/v1/user_data?on_conflict=user_id', {
        method: 'POST',
        headers: { apikey: ANON, Authorization: 'Bearer ' + s.access_token, 'Content-Type': 'application/json', Prefer: 'resolution=merge-duplicates,return=minimal' },
        body: JSON.stringify({ user_id: s.user.id, data, updated_at: new Date().toISOString() }),
    });
    if (!res.ok) throw new Error('push');
}

async function rpc(name: string, args: any, s: Session): Promise<any> {
    const res = await fetch(URL_BASE + '/rest/v1/rpc/' + name, {
        method: 'POST',
        headers: { apikey: ANON, Authorization: 'Bearer ' + s.access_token, 'Content-Type': 'application/json' },
        body: JSON.stringify(args),
    });
    if (!res.ok) throw new Error(res.status === 401 || res.status === 403 ? 'auth' : 'rpc');
    const t = await res.text();
    return t ? JSON.parse(t) : null;
}
export async function touchMe(s: Session): Promise<{ blocked: boolean; admin: boolean }> {
    const j = await rpc('touch_me', {}, s);
    return { blocked: !!(j && j.blocked), admin: !!(j && j.admin) };
}
export interface Profile { id: string; email: string; created_at: string; last_seen: string | null; blocked: boolean; is_admin: boolean; }
export async function listUsers(s: Session): Promise<Profile[]> {
    const res = await fetch(URL_BASE + '/rest/v1/profiles?select=id,email,created_at,last_seen,blocked,is_admin&order=created_at.desc', {
        headers: { apikey: ANON, Authorization: 'Bearer ' + s.access_token },
    });
    if (!res.ok) throw new Error('list');
    return res.json();
}
export async function setBlocked(s: Session, id: string, b: boolean): Promise<void> {
    await rpc('set_blocked', { target: id, b }, s);
}
