// POST /api/event — consent-gated, anonymous pageview counter (no cookies, no IP stored).
export async function onRequestPost({ request, env }) {
  try {
    const d = await request.json();
    const page = String(d.page || '').slice(0, 300);
    const referrer = String(d.referrer || '').slice(0, 300);
    const type = d.type === 'cta_click' ? 'cta_click' : 'pageview';
    await env.LEADS_DB.prepare('INSERT INTO events (type,page,referrer,country) VALUES (?,?,?,?)')
      .bind(type, page, referrer, (request.cf && request.cf.country) || '').run();
  } catch (e) {}
  return new Response(null, { status: 204 });
}
