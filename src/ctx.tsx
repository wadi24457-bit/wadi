import React, { createContext, useContext, useEffect, useRef, useState } from 'react';
import * as auth from './auth';
import { useLocalState } from './kit-shim';
import { strings, Strings, UiLang } from './i18n';
import { Mode } from './api';

export interface SavedItem { id: string; src: string; dst: string; mode: Mode; input: string; output: string; ts: number; }
export interface SavedWord { id: string; word: string; entry: string; ts: number; }

export interface AppState {
    ui: UiLang;
    setUi: (v: UiLang) => void;
    theme: 'light' | 'dark';
    setTheme: (v: 'light' | 'dark') => void;
    t: Strings;
    history: SavedItem[];
    addHistory: (item: Omit<SavedItem, 'id' | 'ts'>) => void;
    clearHistory: () => void;
    favs: SavedItem[];
    isFav: (item: Omit<SavedItem, 'id' | 'ts'>) => boolean;
    toggleFav: (item: Omit<SavedItem, 'id' | 'ts'>) => void;
    removeFav: (id: string) => void;
    vocab: SavedWord[];
    addWord: (word: string, entry: string) => void;
    removeWord: (id: string) => void;
    ttsRate: number;
    setTtsRate: (v: number) => void;
    ready: boolean;
    user: { id: string; email: string } | null;
    syncState: 'idle' | 'syncing' | 'saved' | 'error';
    login: (email: string, password: string, mode: 'in' | 'up') => Promise<void>;
    logout: () => Promise<void>;
    isAdmin: boolean;
    blockedMsg: boolean;
    goAccount: () => void;
    setGoAccount: (f: () => void) => void;
}

export const AppCtx = createContext<AppState>(null as unknown as AppState);
export const useApp = () => useContext(AppCtx);

function uid(): string { return Date.now().toString(36) + Math.random().toString(36).slice(2, 7); }

export function useAppState(): AppState {
    const [ui, setUi, uiSaved] = useLocalState<UiLang>('tr.ui.v1', 'ar');
    const [theme, setTheme, themeSaved] = useLocalState<'light' | 'dark'>('tr.theme.v1', 'light');
    const [ttsRate, setTtsRate, rateSaved] = useLocalState<number>('tr.ttsrate.v1', 1);
    const [history, setHistory] = useState<SavedItem[]>([]);
    const [favs, setFavs] = useState<SavedItem[]>([]);
    const [vocab, setVocab] = useState<SavedWord[]>([]);
    const [session, setSession] = useState<auth.Session | null>(() => auth.loadSession());
    const [loaded, setLoaded] = useState(false);
    const [syncState, setSyncState] = useState<'idle' | 'syncing' | 'saved' | 'error'>('idle');
    const sessRef = useRef(session); sessRef.current = session;
    const goRef = useRef<() => void>(() => {});
    const user = session ? session.user : null;
    const [isAdmin, setIsAdmin] = useState(false);
    const [blockedMsg, setBlockedMsg] = useState(false);
    useEffect(() => {
        if (!session) { setIsAdmin(false); return; }
        let dead = false;
        const check = async () => {
            const cur = sessRef.current; if (!cur) return;
            const s = await auth.fresh(cur);
            if (!s) { if (!dead) setSession(null); return; }
            try {
                const r = await auth.touchMe(s);
                if (dead) return;
                if (r.blocked) { setBlockedMsg(true); setSession(null); void auth.signOut(s); return; }
                setIsAdmin(r.admin);
            } catch (e: any) {
                if (!dead && String(e && e.message) === 'auth') { setBlockedMsg(true); setSession(null); void auth.signOut(cur); }
            }
        };
        void check();
        const iv = setInterval(check, 60000);
        const vis = () => { if (document.visibilityState === 'visible') void check(); };
        document.addEventListener('visibilitychange', vis);
        return () => { dead = true; clearInterval(iv); document.removeEventListener('visibilitychange', vis); };
    }, [user ? user.id : '']);
    const histSaved = { ready: true }, favSaved = { ready: true }, vocabSaved = { ready: true };
    const ready = uiSaved.ready && themeSaved.ready && rateSaved.ready && (!user || loaded);

    // load this account's data whenever the signed-in user changes
    useEffect(() => {
        let dead = false;
        setLoaded(false);
        if (!session) { setHistory([]); setFavs([]); setVocab([]); setSyncState('idle'); return; }
        setSyncState('syncing');
        (async () => {
            const s = await auth.fresh(session);
            if (dead) return;
            if (!s) { setSession(null); return; }
            try {
                const d = await auth.pull(s);
                if (dead) return;
                setHistory(d ? d.history : []); setFavs(d ? d.favs : []); setVocab(d ? d.vocab : []);
                setLoaded(true); setSyncState('saved');
            } catch { if (!dead) setSyncState('error'); }
        })();
        return () => { dead = true; };
    }, [user ? user.id : '']);

    // save changes (debounced)
    const first = useRef(true);
    useEffect(() => {
        if (!session || !loaded) return;
        if (first.current) { first.current = false; }
        const h = setTimeout(async () => {
            const s = sessRef.current && await auth.fresh(sessRef.current);
            if (!s) return;
            setSyncState('syncing');
            try { await auth.push(s, { history, favs, vocab }); setSyncState('saved'); } catch { setSyncState('error'); }
        }, 700);
        return () => clearTimeout(h);
    }, [history, favs, vocab]);

    const login = async (email: string, password: string, mode: 'in' | 'up') => {
        let s: auth.Session;
        try { s = mode === 'up' ? await auth.signUp(email, password) : await auth.signIn(email, password); }
        catch (e: any) { if (String(e && e.message) === 'user_banned') setBlockedMsg(true); throw e; }
        setBlockedMsg(false);
        setSession(s);
    };
    const logout = async () => { const s = session; setSession(null); await auth.signOut(s); };

    const addHistory = (item: Omit<SavedItem, 'id' | 'ts'>) => {
        if (!ready || !user) return;
        const next = [{ ...item, id: uid(), ts: Date.now() }, ...history.filter((h) => !(h.input === item.input && h.dst === item.dst))].slice(0, 60);
        setHistory(next);
    };
    const isFav = (item: Omit<SavedItem, 'id' | 'ts'>) => favs.some((f) => f.input === item.input && f.dst === item.dst && f.mode === item.mode);
    const toggleFav = (item: Omit<SavedItem, 'id' | 'ts'>) => {
        if (!user) { goRef.current(); return; }
        if (!ready) return;
        if (isFav(item)) setFavs(favs.filter((f) => !(f.input === item.input && f.dst === item.dst && f.mode === item.mode)));
        else setFavs([{ ...item, id: uid(), ts: Date.now() }, ...favs].slice(0, 100));
    };
    const addWord = (word: string, entry: string) => {
        if (!user) { goRef.current(); return; }
        if (!ready) return;
        if (vocab.some((w) => w.word.toLowerCase() === word.toLowerCase())) return;
        setVocab([{ id: uid(), word, entry, ts: Date.now() }, ...vocab].slice(0, 200));
    };

    return {
        ui, setUi: (v) => { if (uiSaved.ready) setUi(v); },
        theme, setTheme: (v) => { if (themeSaved.ready) setTheme(v); },
        t: strings(ui),
        history: history || [], addHistory, clearHistory: () => setHistory([]),
        favs: favs || [], isFav, toggleFav, removeFav: (id) => setFavs((favs || []).filter((f) => f.id !== id)),
        vocab: vocab || [], addWord, removeWord: (id) => setVocab((vocab || []).filter((w) => w.id !== id)),
        ttsRate: typeof ttsRate === 'number' ? ttsRate : 1, setTtsRate: (v) => { if (rateSaved.ready) setTtsRate(v); },
        ready, user, syncState, login, logout, isAdmin, blockedMsg,
        goAccount: () => goRef.current(), setGoAccount: (f) => { goRef.current = f; },
    };
}

export function speak(text: string, lang: string, rate: number): boolean {
    try {
        if (!('speechSynthesis' in window)) return false;
        window.speechSynthesis.cancel();
        const utter = new SpeechSynthesisUtterance(text.slice(0, 1200));
        const base = lang.split('-')[0];
        const voices = window.speechSynthesis.getVoices();
        const voice = voices.find((v) => v.lang && v.lang.toLowerCase().startsWith(base.toLowerCase()));
        if (voice) utter.voice = voice;
        utter.lang = lang;
        utter.rate = Math.min(2, Math.max(0.5, rate));
        window.speechSynthesis.speak(utter);
        return true;
    } catch { return false; }
}

export function stopSpeak(): void {
    try { if ('speechSynthesis' in window) window.speechSynthesis.cancel(); } catch { /* noop */ }
}

export function getRecognizer(): any {
    try {
        const w = window as any;
        return w.SpeechRecognition || w.webkitSpeechRecognition || null;
    } catch { return null; }
}
