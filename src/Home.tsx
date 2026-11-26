import React from 'react';
import { FileButton } from './kit-shim';
import { LANGUAGES } from './langs';
import { useApp } from './ctx';
import { Icon } from './icons';

export function Home({ go }: { go: (tab: string) => void }) {
    const { t } = useApp();
    const feats = [
        { tab: 'translate', icon: 'translate', title: t.featTranslate, d: t.featTranslateD },
        { tab: 'translate', icon: 'spark', title: t.featModes, d: t.featModesD },
        { tab: 'voice', icon: 'mic', title: t.featVoice, d: t.featVoiceD },
        { tab: 'docs', icon: 'doc', title: t.featDocs, d: t.featDocsD },
        { tab: 'dict', icon: 'book', title: t.featDict, d: t.featDictD },
        { tab: 'favs', icon: 'star', title: t.featSaved, d: t.featSavedD },
    ];
    return <div className="tr-home">
        <div className="tr-hero">
            <span className="tr-hero-badge"><Icon name="globe" size={16} /> {t.tagline}</span>
            <h2 className="tr-hero-title">{t.homeHeroTitle}</h2>
            <p className="tr-hero-sub">{t.homeHeroSub}</p>
            <FileButton variant="primary" onClick={() => go('translate')}>{t.startNow}</FileButton>
        </div>
        <div className="tr-stats">
            <div className="tr-stat"><span className="tr-statnum">{LANGUAGES.length}+</span><span className="tr-statlabel">{t.statLangs}</span></div>
            <div className="tr-stat"><span className="tr-statnum">100%</span><span className="tr-statlabel">{t.statFree}</span></div>
            <div className="tr-stat"><span className="tr-statnum">10</span><span className="tr-statlabel">{t.statModes}</span></div>
        </div>
        <div className="tr-feats">
            {feats.map((f, i) => <button type="button" key={i} className="tr-feat" onClick={() => go(f.tab)}>
                <span className="tr-featicon"><Icon name={f.icon} size={22} /></span>
                <span className="tr-feattitle">{f.title}</span>
                <span className="tr-featd">{f.d}</span>
            </button>)}
        </div>
    </div>;
}
