import React, { useState } from 'react';
import { Caption, CopyButton, FileButton } from './kit-shim';
import { SavedItem, useApp } from './ctx';
import { langName } from './langs';
import { modeLabel } from './Translate';
import { Icon } from './icons';

function ItemRow({ item, onUse, onRemove }: { item: SavedItem; onUse: (item: SavedItem) => void; onRemove?: (id: string) => void }) {
    const { t, ui } = useApp();
    return <div className="tr-listrow">
        <div className="tr-listmain">
            <span className="tr-listmeta">{langName(item.src, ui)} ← {langName(item.dst, ui)} · {modeLabel(t, item.mode)}</span>
            <span className="tr-listin" dir="auto">{item.input.length > 90 ? item.input.slice(0, 90) + '…' : item.input}</span>
            <span className="tr-listout" dir="auto">{item.output.length > 90 ? item.output.slice(0, 90) + '…' : item.output}</span>
        </div>
        <div className="tr-listactions">
            <button type="button" className="tr-mini" onClick={() => onUse(item)} aria-label={t.use}><Icon name="translate" size={16} /><span className="tr-mini-label">{t.use}</span></button>
            <CopyButton text={item.output} label={t.copy} compact />
            {onRemove && <button type="button" className="tr-mini" onClick={() => onRemove(item.id)} aria-label={t.remove}><Icon name="trash" size={16} /></button>}
        </div>
    </div>;
}

export function Favorites({ onUse }: { onUse: (item: SavedItem) => void }) {
    const { t, favs, removeFav } = useApp();
    if (!favs.length) return <Caption>{t.favEmpty}</Caption>;
    return <div className="tr-list">{favs.map((f) => <ItemRow key={f.id} item={f} onUse={onUse} onRemove={removeFav} />)}</div>;
}

export function History({ onUse }: { onUse: (item: SavedItem) => void }) {
    const { t, history, clearHistory } = useApp();
    const [confirming, setConfirming] = useState(false);
    if (!history.length) return <Caption>{t.histEmpty}</Caption>;
    return <div className="tr-list">
        <div className="tr-listhead">
            {confirming ? <>
                <FileButton variant="secondary" compact onClick={() => { clearHistory(); setConfirming(false); }}>{t.confirmClear}</FileButton>
                <FileButton variant="ghost" compact onClick={() => setConfirming(false)}>{t.cancel}</FileButton>
            </> : <FileButton variant="ghost" compact onClick={() => setConfirming(true)}>{t.clearAll}</FileButton>}
        </div>
        {history.map((h) => <ItemRow key={h.id} item={h} onUse={onUse} />)}
    </div>;
}
