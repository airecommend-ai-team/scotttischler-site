// POST /api/lead — saves a lead to D1 (binding: LEADS_DB).
const clip = (v, n) => (typeof v === 'string' ? v.trim().slice(0, n) : '');
const json = (obj, status = 200) =>
  new Response(JSON.stringify(obj), { status, headers: { 'content-type': 'application/json', 'cache-control': 'no-store' } });

export async function onRequestPost({ request, env }) {
  let data = {};
  const ct = request.headers.get('content-type') || '';
  try {
    if (ct.includes('application/json')) data = await request.json();
    else data = Object.fromEntries(await request.formData());
  } catch (e) { return json({ ok: false, error: 'bad request' }, 400); }

  if (data['bot-field']) return json({ ok: true }); // honeypot: pretend success

  const email = clip(data.email, 200).toLowerCase();
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email)) return json({ ok: false, error: 'valid email required' }, 400);

  const lead = {
    source: clip(data.source, 80) || 'website',
    name: clip(data.name, 120),
    email,
    company: clip(data.company, 160),
    phone: clip(data.phone, 40),
    subject: clip(data.subject, 200),
    message: clip(data.message, 4000),
    page: clip(data.page, 300),
    referrer: clip(data.referrer, 300),
    country: (request.cf && request.cf.country) || '',
    user_agent: clip(request.headers.get('user-agent') || '', 300),
  };

  // Light abuse guard: at most 5 submissions per email per hour.
  const recent = await env.LEADS_DB.prepare(
    "SELECT COUNT(*) AS c FROM leads WHERE email = ? AND created_at > datetime('now','-1 hour')"
  ).bind(email).first();
  if (recent && recent.c >= 5) return json({ ok: false, error: 'too many submissions' }, 429);

  await env.LEADS_DB.prepare(
    'INSERT INTO leads (source,name,email,company,phone,subject,message,page,referrer,country,user_agent) VALUES (?,?,?,?,?,?,?,?,?,?,?)'
  ).bind(lead.source, lead.name, lead.email, lead.company, lead.phone, lead.subject, lead.message, lead.page, lead.referrer, lead.country, lead.user_agent).run();

  return json({ ok: true });
}
