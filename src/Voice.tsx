import React, { useState } from 'react';
import { Callout, CopyButton, FileButton } from './kit-shim';
import { langName } from './langs';
import { translateText } from './api';
import { useApp, speak } from './ctx';
import { listen, sttSupported, sttMessage } from './stt';
import { Icon } from './icons';
import { LangSelect } from './Translate';

interface Turn { said: string; saidLang: string; translated: string; toLang: string; }

export function Voice() {
    const { t, ui, addHistory, ttsRate } = useApp();
    const [langA, setLangA] = useState('ar');
    const [langB, setLangB] = useState('en');
    const [listening, setListening] = useState<'' | 'a' | 'b'>('');
    const [turns, setTurns] = useState<Turn[]>([]);
    const [busy, setBusy] = useState(false);
    const [error, setError] = useState('');
    const supported = sttSupported();

    const converse = (from: string, to: string, side: 'a' | 'b') => {
        if (listening || busy) return;
        setError('');
        setListening(side);
        let said = '';
        listen({
            lang: from, interim: false,
            onFinal: (txt) => { said = txt.trim(); },
            onEnd: () => {
                setListening('');
                if (!said) return;
                setBusy(true);
                void translateText(said, from.split('-')[0], to.split('-')[0], 'standard')
                    .then((translated) => {
                        setTurns((prev) => [...prev.slice(-6), { said, saidLang: from, translated, toLang: to }]);
                        addHistory({ src: from.split('-')[0], dst: to.split('-')[0], mode: 'standard', input: said, output: translated });
                        speak(translated, to, ttsRate);
                    })
                    .catch(() => setError(t.errorNet))
                    .finally(() => setBusy(false));
            },
            onError: (e) => setError(sttMessage(e, ui === 'ar')),
        });
    };

    return <div className="tr-voice">
        <p className="tr-hint">{t.voiceHint}</p>
        {!supported && <Callout tone="warning" title={t.tabVoice}>{t.voiceUnsupported}</Callout>}
        {error && supported && <Callout tone="warning" title={t.tabVoice}>{error}</Callout>}
        <div className="tr-voice-langs">
            <LangSelect value={langA} onChange={setLangA} label={langName(langA, ui)} />
            <Icon name="swap" />
            <LangSelect value={langB} onChange={setLangB} label={langName(langB, ui)} />
        </div>
        <div className="tr-voice-mics">
            <button type="button" disabled={!supported || busy} className={'tr-bigmic' + (listening === 'a' ? ' is-live' : '')} onClick={() => converse(langA === 'ar' ? 'ar-EG' : langA, langB, 'a')}>
                <Icon name="mic" size={30} />
                <span>{t.speakA} {langName(langA, ui)}</span>
            </button>
            <button type="button" disabled={!supported || busy} className={'tr-bigmic' + (listening === 'b' ? ' is-live' : '')} onClick={() => converse(langB, langA, 'b')}>
                <Icon name="mic" size={30} />
                <span>{t.speakA} {langName(langB, ui)}</span>
            </button>
        </div>
        {listening && <p className="tr-live" role="status">{t.listening}</p>}
        {busy && <p className="tr-live" role="status">{t.translating}</p>}
        {turns.map((turn, i) => <div key={i} className="tr-turn">
            <p className="tr-turn-said" dir="auto"><span className="tr-turn-label">{t.voiceYouSaid} ({langName(turn.saidLang.split('-')[0], ui)}):</span> {turn.said}</p>
            <p className="tr-turn-trans" dir="auto"><span className="tr-turn-label">{t.voiceTranslation} ({langName(turn.toLang.split('-')[0], ui)}):</span> {turn.translated}</p>
            <div className="tr-actions"><CopyButton text={turn.translated} label={t.copy} compact />
                <FileButton variant="ghost" compact onClick={() => speak(turn.translated, turn.toLang, ttsRate)}>{t.listen}</FileButton></div>
        </div>)}
    </div>;
}
