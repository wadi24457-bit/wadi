import React from 'react';
import { Callout, ChoiceRow, Group, Slider, TextLink } from './kit-shim';
import { useApp } from './ctx';

export function Settings() {
    const { t, ui, setUi, theme, setTheme, ttsRate, setTtsRate } = useApp();
    return <div className="tr-settings">
        <ChoiceRow label={t.settingsTheme} value={theme} onChange={(v) => setTheme(v as 'light' | 'dark')}
            options={[{ value: 'light', label: t.themeLight }, { value: 'dark', label: t.themeDark }]} />
        <ChoiceRow label={t.settingsUi} value={ui} onChange={(v) => setUi(v as 'ar' | 'en')}
            options={[{ value: 'ar', label: 'العربية' }, { value: 'en', label: 'English' }]} />
        <Slider label={t.ttsRate} min={0.5} max={1.5} value={ttsRate} onChange={setTtsRate}
            describe={(v) => v <= 0.75 ? t.ttsSlow : v >= 1.25 ? t.ttsFast : '1×'} />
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
