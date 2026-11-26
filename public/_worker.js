const SB = 'https://ynplzijtjspzuspvsedu.supabase.co';
const ANON = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InlucGx6aWp0anNwenVzcHZzZWR1Iiwicm9sZSI6ImFub24iLCJpYXQiOjE3OTU2MzEwMjIsImV4cCI6MjExMTIwNzAyMn0.fx01TbP9e0GvEUPOyCYcW5doBEC_7DI9i9oG5j8Y9zU';
function b64(buf) {
  const u = new Uint8Array(buf); let s = ''; const n = 0x8000;
  for (let i = 0; i < u.length; i += n) s += String.fromCharCode.apply(null, u.subarray(i, i + n));
  return btoa(s);
}
const J = (o, st) => new Response(JSON.stringify(o), { status: st || 200, headers: { 'Content-Type': 'application/json', 'Cache-Control': 'no-store' } });
export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    if (url.pathname === '/api/stt') {
      if (request.method !== 'POST') return J({ error: 'method' }, 405);
      const tok = (request.headers.get('Authorization') || '').replace(/^Bearer\s+/i, '');
      if (!tok) return J({ error: 'auth' }, 401);
      const u = await fetch(SB + '/auth/v1/user', { headers: { apikey: ANON, Authorization: 'Bearer ' + tok } });
      if (!u.ok) return J({ error: 'auth' }, 401);
      if (!env.AI) return J({ error: 'no_ai' }, 503);
      const body = await request.arrayBuffer();
      if (body.byteLength < 500 || body.byteLength > 4000000) return J({ error: 'size' }, 413);
      const lang = (url.searchParams.get('lang') || '').slice(0, 5);
      try {
        const input = { audio: b64(body) };
        if (lang) input.language = lang;
        const r = await env.AI.run('@cf/openai/whisper-large-v3-turbo', input);
        return J({ text: (r && r.text) || '' });
      } catch (e) { return J({ error: 'stt', detail: String(e && e.message || e).slice(0, 200) }, 500); }
    }
    return env.ASSETS.fetch(request);
  },
};
