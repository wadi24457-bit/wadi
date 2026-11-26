import React, { useEffect, useState } from 'react';
import { Closing, FileCard } from './kit-shim';
import { AppCtx, SavedItem, useAppState } from './ctx';
import { Icon } from './icons';
import { Home } from './Home';
import { Translate } from './Translate';
import { Voice } from './Voice';
import { Camera } from './Camera';
import { Docs } from './Docs';
import { Dict } from './Dict';
import { Favorites, History } from './Lists';
import { Settings } from './Settings';
import { Account, LoginGate, AuthForm } from './Account';
import { Admin } from './Admin';
import { InstallButton } from './Install';

const TABS = [
    { id: 'home', icon: 'home' },
    { id: 'translate', icon: 'translate' },
    { id: 'voice', icon: 'mic' },
    { id: 'camera', icon: 'camera' },
    { id: 'docs', icon: 'doc' },
    { id: 'dict', icon: 'book' },
    { id: 'favs', icon: 'star' },
    { id: 'history', icon: 'clock' },
    { id: 'settings', icon: 'gear' },
    { id: 'account', icon: 'user' },
    { id: 'admin', icon: 'gear' },
] as const;

type TabId = typeof TABS[number]['id'];

function Shell() {
    const app = useAppState();
    const { t, ui, theme, setTheme } = app;
    const [tab, setTab] = useState<TabId>('home');
    const [restore, setRestore] = useState<{ item: SavedItem; n: number } | null>(null);

    app.setGoAccount(() => setTab('account'));
    const useItem = (item: SavedItem) => {
        setRestore({ item, n: Date.now() });
        setTab('translate');
    };

    const tabLabel: Record<TabId, string> = {
        admin: ui === 'ar' ? 'الإدارة' : 'Admin',
        home: t.tabHome, translate: t.tabTranslate, voice: t.tabVoice, camera: t.tabCamera, docs: t.tabDocs,
        dict: t.tabDict, favs: t.tabFavs, history: t.tabHistory, settings: t.tabSettings, account: ui === 'ar' ? (app.user ? 'حسابي' : 'دخول') : (app.user ? 'Account' : 'Sign in'),
    };

    if (!app.user) {
        return <FileCard lang={ui} dir={ui === 'ar' ? 'rtl' : 'ltr'}>
            <AppCtx.Provider value={app}>
                <div className="tr-app tr-gate" data-theme={theme}>
                    <div className="tr-gate-brand">
                        <span className="tr-brandmark tr-gate-mark">w</span>
                        <h1 className="tr-gate-title">Wadi Translate</h1>
                        <p className="tr-gate-sub">{ui === 'ar' ? 'وادي ترانسليت - ترجمة ذكية فورية. سجّل دخول عشان تبدأ.' : 'Smart instant translation. Sign in to start.'}</p>
                    </div>
                    <AuthForm />
                    <div className="tr-gate-install"><InstallButton /></div>
                </div>
            </AppCtx.Provider>
        </FileCard>;
    }
    return <FileCard lang={ui} dir={ui === 'ar' ? 'rtl' : 'ltr'}>
        <AppCtx.Provider value={app}>
            <div className="tr-app" data-theme={theme}>
                <div className="tr-dateline">
                    <span className="tr-wadi">wadi</span>
                    <span className="tr-date">{new Date().toLocaleDateString(ui === 'ar' ? 'ar-EG-u-nu-latn' : 'en-GB', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' })}</span>
                </div>
                <header className="tr-topbar">
                    <span className="tr-brand"><span className="tr-brandmark">w</span> {t.appName}</span>
                    <span className="tr-spacer" />
                    <InstallButton />
                    <button type="button" className="tr-mini" onClick={() => setTheme(theme === 'dark' ? 'light' : 'dark')} aria-label={t.settingsTheme}>
                        <Icon name={theme === 'dark' ? 'sun' : 'moon'} size={18} />
                    </button>
                </header>
                <nav className="tr-tabs" aria-label="Sections">
                    {TABS.filter((tb) => tb.id !== 'admin' || app.isAdmin).map((tb) => <button type="button" key={tb.id}
                        className={'tr-tab' + (tab === tb.id ? ' is-on' : '')}
                        onClick={() => setTab(tb.id)}>
                        <Icon name={tb.icon} size={17} />
                        <span>{tabLabel[tb.id]}</span>
                    </button>)}
                </nav>
                <main className="tr-main">
                    <section hidden={tab !== 'home'}><Home go={(id) => setTab(id as TabId)} /></section>
                    <section hidden={tab !== 'translate'}><Translate restore={restore} /></section>
                    <section hidden={tab !== 'voice'}><Voice /></section>
                    <section hidden={tab !== 'camera'}><Camera /></section>
                    <section hidden={tab !== 'docs'}><Docs /></section>
                    <section hidden={tab !== 'dict'}><Dict /></section>
                    <section hidden={tab !== 'favs'}><LoginGate><Favorites onUse={useItem} /></LoginGate></section>
                    <section hidden={tab !== 'history'}><LoginGate><History onUse={useItem} /></LoginGate></section>
                    <section hidden={tab !== 'settings'}><Settings /></section>
                    <section hidden={tab !== 'account'}><Account /></section>
                    {app.isAdmin && <section hidden={tab !== 'admin'}><Admin /></section>}
                </main>
            </div>
        </AppCtx.Provider>
        <Closing>{ui === 'ar' ? 'الترجمة بواسطة MyMemory وPollinations AI. المفضلة والسجل يُحفظان على حسابك.' : 'Translation by MyMemory and Pollinations AI. Favorites and history are saved to your account.'}</Closing>
    </FileCard>;
}

export function App() {
    return <Shell />;
}
