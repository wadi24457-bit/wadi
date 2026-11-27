import React, { useState } from 'react';
import { Caption, FileButton, MdLines, cleanMd } from './kit-shim';
import { dictionaryLookup, DictEntry } from './api';
import { useApp, speak } from './ctx';
import { Icon } from './icons';

export function Dict() {
    const { t, ui, addWord, vocab, removeWord, ttsRate } = useApp();
    const [word, setWord] = useState('');
    const [busy, setBusy] = useState(false);
    const [error, setError] = useState('');
    const [entry, setEntry] = useState<DictEntry | null>(null);

    const search = async () => {
        const w = word.trim();
        if (!w || busy) return;
        setBusy(true);
        setError('');
        try { setEntry(await dictionaryLookup(w, ui)); }
        catch { setError(t.errorNet); setEntry(null); }
        finally { setBusy(false); }
    };

    const summary = (e: DictEntry): string => {
        if (e.source === 'ai') return cleanMd((e.aiText || '').split('\n').find((l) => l.trim()) || '').replace(/\*+/g, '').slice(0, 120);
        const first = e.meanings[0] && e.meanings[0].defs[0];
        return first ? first.def.slice(0, 120) : '';
    };

    return <div className="tr-dict">
        <p className="tr-hint">{t.dictHint}</p>
        <div className="tr-dictbar">
            <input className="tr-field" dir="auto" value={word} placeholder={t.dictHint}
                onChange={(e) => setWord(e.target.value)}
                onKeyDown={(e) => { if (e.key === 'Enter') { e.preventDefault(); void search(); } }} />
            <FileButton variant="primary" disabled={busy || !word.trim()} onClick={() => { void search(); }}>{busy ? t.working : t.dictSearch}</FileButton>
        </div>
        {error && <Caption>{error}</Caption>}
        {!entry && !error && <Caption>{t.dictEmpty}</Caption>}
        {entry && <div className="tr-result">
            <div className="tr-dicthead">
                <span className="tr-dictword" dir="auto">{entry.word}</span>
                {entry.phonetic && <span className="tr-phonetic" dir="ltr">{entry.phonetic}</span>}
                {'speechSynthesis' in window && /^[A-Za-z' -]+$/.test(entry.word) ?
                    <button type="button" className="tr-mini" onClick={() => speak(entry.word, 'en', ttsRate)} aria-label={t.listen}><Icon name="speaker" size={18} /></button> : null}
            </div>
            {entry.source === 'api' ? entry.meanings.map((m, i) => <div key={i} className="tr-meaning">
                <span className="tr-pos">{m.pos}</span>
                {m.defs.map((d, j) => <div key={j} className="tr-def">
                    <p dir="auto">{d.def}</p>
                    {d.example && <p className="tr-example" dir="auto">“{d.example}”</p>}
                </div>)}
                {m.synonyms.length > 0 && <p className="tr-syn"><strong>{t.toolSynonyms}:</strong> {m.synonyms.join('، ')}</p>}
                {m.antonyms.length > 0 && <p className="tr-syn"><strong>{ui === 'ar' ? 'الأضداد' : 'Antonyms'}:</strong> {m.antonyms.join('، ')}</p>}
            </div>) : <div className="tr-assist-out" dir="auto"><MdLines text={entry.aiText || ''} /></div>}
            <div className="tr-actions">
                <FileButton variant="secondary" compact onClick={() => addWord(entry.word, summary(entry))}>{t.dictSaveWord}</FileButton>
            </div>
        </div>}
        {vocab.length > 0 && <div className="tr-vocab">
            <span className="tr-assist-title">{t.dictSavedWords}</span>
            {vocab.map((w) => <div key={w.id} className="tr-vocabrow">
                <div className="tr-vocabmain">
                    <span className="tr-vocabword" dir="auto">{w.word}</span>
                    <span className="tr-vocabentry" dir="auto">{w.entry}</span>
                </div>
                <button type="button" className="tr-mini" onClick={() => removeWord(w.id)} aria-label={t.remove}><Icon name="trash" size={16} /></button>
            </div>)}
        </div>}
    </div>;
}
