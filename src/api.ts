import { detectLang } from './langs';

export class QuotaError extends Error {}
export class NetError extends Error {}

async function fetchJson(url: string, timeoutMs = 20000): Promise<any> {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), timeoutMs);
    try {
        const res = await fetch(url, { signal: controller.signal });
        if (!res.ok) throw new NetError('HTTP ' + res.status);
        return await res.json();
    } catch (e: any) {
        if (e instanceof NetError || e instanceof QuotaError) throw e;
        throw new NetError(e && e.message ? e.message : 'network');
    } finally {
        clearTimeout(timer);
    }
}

function chunkText(text: string, max: number): string[] {
    const parts: string[] = [];
    let rest = text;
    while (rest.length > max) {
        let cut = rest.lastIndexOf('. ', max);
        for (const sep of ['\n', '؟ ', '? ', '! ', '！', '。', '; ', ', ', ' ']) {
            const idx = rest.lastIndexOf(sep, max);
            if (idx > cut) cut = idx + (sep === ', ' || sep === ' ' ? 1 : sep.length);
        }
        if (cut < max * 0.3) cut = max;
        parts.push(rest.slice(0, cut));
        rest = rest.slice(cut).trimStart();
    }
    if (rest.trim()) parts.push(rest);
    return parts;
}

async function myMemoryChunk(text: string, src: string, dst: string): Promise<string> {
    const url = 'https://api.mymemory.translated.net/get?q=' + encodeURIComponent(text) + '&langpair=' + encodeURIComponent(src + '|' + dst);
    const data = await fetchJson(url);
    if (data && data.responseStatus === 200 && data.responseData && typeof data.responseData.translatedText === 'string') {
        const out = data.responseData.translatedText;
        if (/MYMEMORY WARNING|QUERY LENGTH LIMIT|INVALID EMAIL|QUOTA/i.test(out)) throw new QuotaError(out);
        return out;
    }
    if (data && (data.responseStatus === 429 || /quota/i.test(String(data.responseDetails)))) throw new QuotaError('quota');
    throw new NetError('mymemory ' + (data && data.responseStatus));
}

async function gtxChunk(text: string, src: string, dst: string): Promise<string> {
    const url = 'https://translate.googleapis.com/translate_a/single?client=gtx&dt=t&sl=' + encodeURIComponent(src) + '&tl=' + encodeURIComponent(dst) + '&q=' + encodeURIComponent(text);
    const data = await fetchJson(url, 8000);
    if (!Array.isArray(data) || !Array.isArray(data[0])) throw new NetError('gtx');
    const out = data[0].map((x: any) => (x && x[0]) || '').join('');
    if (!out.trim()) throw new NetError('gtx empty');
    return out;
}

async function fastChunk(text: string, src: string, dst: string): Promise<string> {
    try { return await gtxChunk(text, src, dst); } catch { /* fall back */ }
    try { return await myMemoryChunk(text, src, dst); }
    catch (e) {
        if (e instanceof QuotaError) return pollinate('You are a professional translation engine. Translate the user text from ' + src + ' to ' + dst + '. Return only the translation, no quotes, no commentary.', text);
        throw e;
    }
}

const CACHE = new Map<string, string>();
function cacheGet(k: string): string | undefined { return CACHE.get(k); }
function cacheSet(k: string, v: string) { if (CACHE.size > 200) CACHE.delete(CACHE.keys().next().value as string); CACHE.set(k, v); }

export async function fastTranslate(input: string, src: string, dst: string): Promise<string> {
    if (src === dst) return input;
    const key = 'f|' + src + '|' + dst + '|' + input;
    const hit = cacheGet(key);
    if (hit) return hit;
    const parts = chunkText(input, 1200);
    const res = await Promise.all(parts.map((p) => fastChunk(p, src, dst)));
    const out = res.join(' ').replace(/\s+\n/g, '\n');
    cacheSet(key, out);
    return out;
}

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

export async function pollinate(system: string, user: string, timeoutMs = 90000): Promise<string> {
    for (let attempt = 0; attempt < 2; attempt++) {
        const controller = new AbortController();
        const timer = setTimeout(() => controller.abort(), timeoutMs);
        try {
            const res = await fetch('https://text.pollinations.ai/', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ messages: [{ role: 'system', content: system }, { role: 'user', content: user }], private: true }),
                signal: controller.signal,
            });
            if (res.status === 402 || res.status === 429) {
                const body = await res.text();
                const waitMatch = /wait (\d+) seconds?/i.exec(body);
                if (attempt === 0) {
                    await sleep(Math.min(60000, (waitMatch ? parseInt(waitMatch[1], 10) : 45) * 1000 + 2000));
                    continue;
                }
                throw new QuotaError('rate limited');
            }
            if (!res.ok) throw new NetError('HTTP ' + res.status);
            const text = await res.text();
            if (!text || !text.trim()) throw new NetError('empty');
            return text.trim();
        } catch (e: any) {
            if (e instanceof NetError || e instanceof QuotaError) throw e;
            throw new NetError(e && e.message ? e.message : 'network');
        } finally {
            clearTimeout(timer);
        }
    }
    throw new QuotaError('rate limited');
}

export const MODES = ['standard', 'professional', 'business', 'legal', 'medical', 'academic', 'casual', 'native', 'formal', 'informal'] as const;
export type Mode = typeof MODES[number];

const MODE_STYLE: Record<Exclude<Mode, 'standard'>, string> = {
    professional: 'a polished, professional register',
    business: 'a business and corporate tone, with correct commercial terminology',
    legal: 'a precise legal register with exact legal terminology, preserving all obligations and conditions',
    medical: 'a precise medical register with correct clinical terminology',
    academic: 'an academic, scholarly style',
    casual: 'a casual, everyday conversational tone',
    native: 'the way a native speaker would naturally say it, idiomatic and fluent',
    formal: 'a formal, respectful register',
    informal: 'an informal, friendly register',
};

export function resolveSource(text: string, src: string): string {
    return src === 'auto' ? detectLang(text) : src;
}

export async function translateText(input: string, srcIn: string, dst: string, mode: Mode, onPart?: (done: number, total: number) => void): Promise<string> {
    const src = resolveSource(input, srcIn);
    if (src === dst) return input;
    if (mode === 'standard') return fastTranslate(input, src, dst);
    const style = MODE_STYLE[mode];
    const parts = chunkText(input, 2500);
    onPart?.(0, parts.length);
    const key = 'a|' + mode + '|' + src + '|' + dst + '|' + input;
    const hit = cacheGet(key);
    if (hit) return hit;
    const out = await Promise.all(parts.map((p) => pollinate(
        'You are an expert translator. Translate the user text from ' + src + ' to ' + dst + ' in ' + style + '. Preserve meaning, context, terminology and structure. Return only the translation, no quotes, no commentary.',
        p,
    )));
    const joined = out.join('\n');
    cacheSet(key, joined);
    return joined;
}

export type AssistTool = 'grammar' | 'spelling' | 'rewrite' | 'simplify' | 'professional' | 'explain' | 'synonyms' | 'idioms' | 'alternatives' | 'why';

export async function runAssist(tool: AssistTool, translated: string, original: string, srcLang: string, dstLang: string, uiLang: 'ar' | 'en'): Promise<string> {
    const inUi = uiLang === 'ar' ? 'Answer in Arabic.' : 'Answer in English.';
    const lang = dstLang;
    let prompt: string;
    switch (tool) {
        case 'grammar': return pollinate('Correct the grammar of this ' + lang + ' text. Return only the corrected text.', translated);
        case 'spelling': return pollinate('Correct the spelling of this ' + lang + ' text. Return only the corrected text.', translated);
        case 'rewrite': return pollinate('Rewrite this ' + lang + ' text naturally and fluently, as a native speaker would write it. Return only the rewritten text.', translated);
        case 'simplify': return pollinate('Simplify this ' + lang + ' text: shorter, clearer sentences, same meaning. Return only the simplified text.', translated);
        case 'professional': return pollinate('Make this ' + lang + ' text more professional and polished. Return only the improved text.', translated);
        case 'explain': prompt = 'Explain the difficult words in this ' + lang + ' text, one per line as "word: short explanation". ' + inUi; break;
        case 'synonyms': prompt = 'List useful synonyms for the key words in this ' + lang + ' text, one entry per line as "word: synonyms". ' + inUi; break;
        case 'idioms': prompt = 'Explain any idioms or expressions in this ' + lang + ' text. If there are none, say so. ' + inUi; break;
        case 'alternatives': prompt = 'Give 3 alternative translations of the ' + srcLang + ' source text into ' + lang + ', each on its own line, numbered 1-3. Source: ' + original; break;
        case 'why': prompt = 'Briefly explain the main translation choices made in this ' + lang + ' translation of the ' + srcLang + ' source (terminology, tone, structure). ' + inUi + ' Source: ' + original; break;
    }
    return pollinate('You are a helpful language assistant. ' + prompt, translated);
}

export interface DictEntry {
    word: string;
    phonetic?: string;
    meanings: { pos: string; defs: { def: string; example?: string }[]; synonyms: string[]; antonyms: string[] }[];
    source: 'api' | 'ai';
    aiText?: string;
}

export async function dictionaryLookup(word: string, uiLang: 'ar' | 'en'): Promise<DictEntry> {
    const isEnglish = /^[A-Za-z][A-Za-z' -]*$/.test(word.trim());
    if (isEnglish) {
        try {
            const data = await fetchJson('https://api.dictionaryapi.dev/api/v2/entries/en/' + encodeURIComponent(word.trim().toLowerCase()), 15000);
            if (Array.isArray(data) && data[0]) {
                const entry = data[0];
                return {
                    word: entry.word || word,
                    phonetic: entry.phonetic || (entry.phonetics || []).map((p: any) => p.text).find(Boolean),
                    meanings: (entry.meanings || []).slice(0, 4).map((m: any) => ({
                        pos: m.partOfSpeech || '',
                        defs: (m.definitions || []).slice(0, 3).map((d: any) => ({ def: d.definition, example: d.example })),
                        synonyms: (m.synonyms || []).slice(0, 6),
                        antonyms: (m.antonyms || []).slice(0, 6),
                    })),
                    source: 'api',
                };
            }
        } catch { /* fall through to AI */ }
    }
    const inUi = uiLang === 'ar' ? 'Write the entry in Arabic (keep the word itself as written).' : 'Write the entry in English (keep the word itself as written).';
    const text = await pollinate(
        'You are a dictionary. Give a compact dictionary entry for the user word: phonetic transcription if known, part of speech, up to 3 meanings each with a short example sentence, common synonyms and antonyms, and one common expression if relevant. ' + inUi,
        word.trim(),
    );
    return { word: word.trim(), meanings: [], source: 'ai', aiText: text };
}
