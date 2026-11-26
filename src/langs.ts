export interface Lang { code: string; en: string; ar: string; }

export const LANGUAGES: Lang[] = [
    { code: 'ar', en: 'Arabic', ar: 'العربية' },
    { code: 'en', en: 'English', ar: 'الإنجليزية' },
    { code: 'de', en: 'German', ar: 'الألمانية' },
    { code: 'fr', en: 'French', ar: 'الفرنسية' },
    { code: 'es', en: 'Spanish', ar: 'الإسبانية' },
    { code: 'it', en: 'Italian', ar: 'الإيطالية' },
    { code: 'tr', en: 'Turkish', ar: 'التركية' },
    { code: 'ru', en: 'Russian', ar: 'الروسية' },
    { code: 'pt', en: 'Portuguese', ar: 'البرتغالية' },
    { code: 'nl', en: 'Dutch', ar: 'الهولندية' },
    { code: 'pl', en: 'Polish', ar: 'البولندية' },
    { code: 'uk', en: 'Ukrainian', ar: 'الأوكرانية' },
    { code: 'sv', en: 'Swedish', ar: 'السويدية' },
    { code: 'no', en: 'Norwegian', ar: 'النرويجية' },
    { code: 'da', en: 'Danish', ar: 'الدنماركية' },
    { code: 'fi', en: 'Finnish', ar: 'الفنلندية' },
    { code: 'cs', en: 'Czech', ar: 'التشيكية' },
    { code: 'sk', en: 'Slovak', ar: 'السلوفاكية' },
    { code: 'sl', en: 'Slovenian', ar: 'السلوفينية' },
    { code: 'hr', en: 'Croatian', ar: 'الكرواتية' },
    { code: 'sr', en: 'Serbian', ar: 'الصربية' },
    { code: 'bs', en: 'Bosnian', ar: 'البوسنية' },
    { code: 'sq', en: 'Albanian', ar: 'الألبانية' },
    { code: 'el', en: 'Greek', ar: 'اليونانية' },
    { code: 'bg', en: 'Bulgarian', ar: 'البلغارية' },
    { code: 'ro', en: 'Romanian', ar: 'الرومانية' },
    { code: 'hu', en: 'Hungarian', ar: 'المجرية' },
    { code: 'he', en: 'Hebrew', ar: 'العبرية' },
    { code: 'fa', en: 'Persian', ar: 'الفارسية' },
    { code: 'ur', en: 'Urdu', ar: 'الأردية' },
    { code: 'hi', en: 'Hindi', ar: 'الهندية' },
    { code: 'bn', en: 'Bengali', ar: 'البنغالية' },
    { code: 'ta', en: 'Tamil', ar: 'التاميلية' },
    { code: 'te', en: 'Telugu', ar: 'التيلوغوية' },
    { code: 'mr', en: 'Marathi', ar: 'الماراثية' },
    { code: 'pa', en: 'Punjabi', ar: 'البنجابية' },
    { code: 'gu', en: 'Gujarati', ar: 'الغوجاراتية' },
    { code: 'kn', en: 'Kannada', ar: 'الكانادية' },
    { code: 'ml', en: 'Malayalam', ar: 'المالايالامية' },
    { code: 'ne', en: 'Nepali', ar: 'النيبالية' },
    { code: 'si', en: 'Sinhala', ar: 'السنهالية' },
    { code: 'zh-CN', en: 'Chinese (Simplified)', ar: 'الصينية (المبسطة)' },
    { code: 'zh-TW', en: 'Chinese (Traditional)', ar: 'الصينية (التقليدية)' },
    { code: 'ja', en: 'Japanese', ar: 'اليابانية' },
    { code: 'ko', en: 'Korean', ar: 'الكورية' },
    { code: 'th', en: 'Thai', ar: 'التايلاندية' },
    { code: 'vi', en: 'Vietnamese', ar: 'الفيتنامية' },
    { code: 'id', en: 'Indonesian', ar: 'الإندونيسية' },
    { code: 'ms', en: 'Malay', ar: 'الماليزية' },
    { code: 'tl', en: 'Filipino', ar: 'الفلبينية' },
    { code: 'sw', en: 'Swahili', ar: 'السواحيلية' },
    { code: 'am', en: 'Amharic', ar: 'الأمهرية' },
    { code: 'ha', en: 'Hausa', ar: 'الهوسا' },
    { code: 'yo', en: 'Yoruba', ar: 'اليوروبا' },
    { code: 'ig', en: 'Igbo', ar: 'الإيغبو' },
    { code: 'zu', en: 'Zulu', ar: 'الزولو' },
    { code: 'xh', en: 'Xhosa', ar: 'الخوسا' },
    { code: 'af', en: 'Afrikaans', ar: 'الأفريقانية' },
    { code: 'so', en: 'Somali', ar: 'الصومالية' },
    { code: 'ku', en: 'Kurdish', ar: 'الكردية' },
    { code: 'ps', en: 'Pashto', ar: 'البشتوية' },
    { code: 'az', en: 'Azerbaijani', ar: 'الأذربيجانية' },
    { code: 'kk', en: 'Kazakh', ar: 'الكازاخية' },
    { code: 'uz', en: 'Uzbek', ar: 'الأوزبكية' },
    { code: 'tk', en: 'Turkmen', ar: 'التركمانية' },
    { code: 'ky', en: 'Kyrgyz', ar: 'القيرغيزية' },
    { code: 'tg', en: 'Tajik', ar: 'الطاجيكية' },
    { code: 'hy', en: 'Armenian', ar: 'الأرمينية' },
    { code: 'ka', en: 'Georgian', ar: 'الجورجية' },
    { code: 'et', en: 'Estonian', ar: 'الإستونية' },
    { code: 'lv', en: 'Latvian', ar: 'اللاتفية' },
    { code: 'lt', en: 'Lithuanian', ar: 'الليتوانية' },
    { code: 'mt', en: 'Maltese', ar: 'المالطية' },
    { code: 'is', en: 'Icelandic', ar: 'الآيسلندية' },
    { code: 'ga', en: 'Irish', ar: 'الأيرلندية' },
    { code: 'cy', en: 'Welsh', ar: 'الويلزية' },
    { code: 'eu', en: 'Basque', ar: 'الباسكية' },
    { code: 'ca', en: 'Catalan', ar: 'الكتالانية' },
    { code: 'gl', en: 'Galician', ar: 'الجاليكية' },
    { code: 'mk', en: 'Macedonian', ar: 'المقدونية' },
    { code: 'be', en: 'Belarusian', ar: 'البيلاروسية' },
    { code: 'mn', en: 'Mongolian', ar: 'المنغولية' },
    { code: 'my', en: 'Burmese', ar: 'البورمية' },
    { code: 'km', en: 'Khmer', ar: 'الخميرية' },
    { code: 'lo', en: 'Lao', ar: 'اللاوية' },
    { code: 'jv', en: 'Javanese', ar: 'الجاوية' },
    { code: 'su', en: 'Sundanese', ar: 'السوندانية' },
    { code: 'ny', en: 'Chichewa', ar: 'الشيشيوا' },
    { code: 'mg', en: 'Malagasy', ar: 'الملغاشية' },
    { code: 'rw', en: 'Kinyarwanda', ar: 'الكينيارواندية' },
    { code: 'la', en: 'Latin', ar: 'اللاتينية' },
    { code: 'eo', en: 'Esperanto', ar: 'الإسبرانتو' },
    { code: 'haw', en: 'Hawaiian', ar: 'الهاوايية' },
    { code: 'sm', en: 'Samoan', ar: 'الساموية' },
    { code: 'hmn', en: 'Hmong', ar: 'الهمونغ' },
    { code: 'yi', en: 'Yiddish', ar: 'اليديشية' },
    { code: 'ceb', en: 'Cebuano', ar: 'السيبيوانية' },
    { code: 'co', en: 'Corsican', ar: 'الكورسيكية' },
    { code: 'fy', en: 'Frisian', ar: 'الفريزية' },
    { code: 'gd', en: 'Scots Gaelic', ar: 'الغيلية الاسكتلندية' },
];

export function langName(code: string, ui: 'ar' | 'en'): string {
    if (code === 'auto') return ui === 'ar' ? 'اكتشاف تلقائي' : 'Auto-detect';
    const found = LANGUAGES.find((l) => l.code === code);
    return found ? (ui === 'ar' ? found.ar : found.en) : code;
}

const ARABIC_RE = /[؀-ۿݐ-ݿࢠ-ࣿ]/;
const GERMAN_HINT = /[äöüßÄÖÜ]|\b(der|die|das|und|ich|nicht|ist|ein|eine|mit|auf|für|von|zu|den|dem|sich|auch|werden|haben|sein|wird|wie|wir|sie|bei|oder|nach|aber|wenn|noch|nur|schon|mehr|kann|über|sehr|dann|dies|diese|dieser|alles|wieder|immer|kein|keine|geht|kommt|danke|bitte|guten|morgen)\b/i;

export function detectLang(text: string): string {
    const sample = text.slice(0, 400);
    let arabic = 0;
    let letters = 0;
    for (const ch of sample) {
        if (/\p{L}/u.test(ch)) letters++;
        if (ARABIC_RE.test(ch)) arabic++;
    }
    if (letters > 0 && arabic / letters > 0.25) return 'ar';
    if (GERMAN_HINT.test(sample)) return 'de';
    return 'en';
}
