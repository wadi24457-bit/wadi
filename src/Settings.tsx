import React from 'react';
import { Callout, ChoiceRow, Group, Slider, TextLink } from './kit-shim';
import { useApp, speak, guessGender, voicesFor } from './ctx';
import type { VoicePref } from './ctx';

const VLANGS: Array<[string, string, string, string]> = [['ar', 'العربية', 'Arabic', 'مرحبا، أنا وادي ترانسليت'], ['en', 'الإنجليزي', 'English', 'Hello, this is Wadi Translate'], ['de', 'الألماني', 'German', 'Hallo, das ist Wadi Translate']];
function VoicePicker() {
    const { ui, voicePrefs, setVoicePref, ttsRate } = useApp();
    const ar = ui === 'ar';
    const [, bump] = React.useState(0);
    React.useEffect(() => {
        try { const s = window.speechSynthesis; const f = () => bump((n) => n + 1); s.addEventListener('voiceschanged', f); return () => s.removeEventListener('voiceschanged', f); } catch { return undefined; }
    }, []);
    if (!('speechSynthesis' in window)) return null;
    return <div className="tr-voicepick">
        <span className="sh-group-label">{ar ? 'صوت القراءة' : 'Reading voice'}</span>
        {VLANGS.map(([code, nameAr, nameEn, sample]) => {
            const pref: VoicePref = voicePrefs[code] || {};
            const list = voicesFor(code);
            const upd = (p: VoicePref) => setVoicePref(code, { ...pref, ...p });
            return <div className="tr-voice-card" key={code}>
                <strong>{ar ? nameAr : nameEn}</strong>
                <div className="tr-voice-label">{ar ? 'النوع' : 'Type'}</div>
                <ChoiceRow label="" value={pref.gender || ''} onChange={(v: string) => upd({ gender: v as any, voice: '' })}
                    options={[{ value: '', label: ar ? 'تلقائي' : 'Auto' }, { value: 'f', label: ar ? 'أنثى' : 'Female' }, { value: 'm', label: ar ? 'ذكر' : 'Male' }]} />
                <div className="tr-voice-label">{ar ? 'النبرة' : 'Tone'}</div>
                <ChoiceRow label="" value={pref.tone || 'normal'} onChange={(v: string) => upd({ tone: v as any })}
                    options={[{ value: 'soft', label: ar ? 'ناعم' : 'Soft' }, { value: 'normal', label: ar ? 'عادي' : 'Normal' }, { value: 'deep', label: ar ? 'غليظ' : 'Deep' }]} />
                {list.length > 1 ? <select className="tr-voice-select" value={pref.voice || ''} onChange={(e) => upd({ voice: e.target.value })} aria-label={ar ? 'اختيار صوت محدد' : 'Pick a specific voice'}>
                    <option value="">{ar ? 'صوت تلقائي' : 'Automatic voice'}</option>
                    {list.map((v) => { const g = guessGender(v.name); return <option key={v.name} value={v.name}>{v.name}{g ? (g === 'f' ? (ar ? ' (أنثى)' : ' (female)') : (ar ? ' (ذكر)' : ' (male)')) : ''}</option>; })}
                </select> : <p className="tr-about">{list.length === 0 ? (ar ? 'مفيش أصوات للغة دي على جهازك، هيتم استخدام الصوت الافتراضي.' : 'No voices for this language on this device, the default will be used.') : (ar ? 'فيه صوت واحد بس على جهازك، النبرة بتتغير بس.' : 'Only one voice on this device; tone still changes.')}</p>}
                <button type="button" className="file-button" data-variant="secondary" data-compact="true" onClick={() => speak(sample, code, ttsRate)}>{ar ? 'جرّب الصوت' : 'Test voice'}</button>
            </div>;
        })}
    </div>;
}

export function Settings() {
    const { t, ui, setUi, theme, setTheme, ttsRate, setTtsRate } = useApp();
    return <div className="tr-settings">
        <ChoiceRow label={t.settingsTheme} value={theme} onChange={(v) => setTheme(v as 'light' | 'dark')}
            options={[{ value: 'light', label: t.themeLight }, { value: 'dark', label: t.themeDark }]} />
        <ChoiceRow label={t.settingsUi} value={ui} onChange={(v) => setUi(v as 'ar' | 'en')}
            options={[{ value: 'ar', label: 'العربية' }, { value: 'en', label: 'English' }]} />
        <Slider label={t.ttsRate} min={0.5} max={1.5} value={ttsRate} onChange={setTtsRate}
            describe={(v) => v <= 0.75 ? t.ttsSlow : v >= 1.25 ? t.ttsFast : '1×'} />
        <VoicePicker />
        <Group label={t.settingsAbout} heading>
            <p className="tr-about" dir="auto">{t.aboutText}</p>
            <p className="tr-about"><strong>{t.poweredBy}:</strong> <TextLink href="https://mymemory.translated.net/">MyMemory</TextLink> · <TextLink href="https://pollinations.ai/">Pollinations AI</TextLink></p>
        </Group>
        <Group label={t.settingsPrivacy}>
            <p className="tr-about" dir="auto">{t.privacyText}</p>
        </Group>
        <Group label={t.settingsLimits}>
            <Callout tone="neutral" title={t.settingsLimits}>{t.limitsText}</Callout>
        </Group>
        <Group label={t.settingsRoadmap}>
            <p className="tr-about" dir="auto">{t.roadmapText}</p>
        </Group>
    </div>;
}
