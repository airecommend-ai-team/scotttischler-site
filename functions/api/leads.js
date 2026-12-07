// GET /api/leads — private. Requires header x-admin-key (env ADMIN_KEY).
export async function onRequestGet({ request, env }) {
  const key = request.headers.get('x-admin-key') || '';
  if (!env.ADMIN_KEY || key !== env.ADMIN_KEY) return new Response('unauthorized', { status: 401 });
  const leads = await env.LEADS_DB.prepare('SELECT id,created_at,source,name,email,company,phone,subject,message,page,referrer,country FROM leads ORDER BY id DESC LIMIT 500').all();
  const views = await env.LEADS_DB.prepare("SELECT page, COUNT(*) AS views FROM events WHERE type='pageview' AND created_at > datetime('now','-30 days') GROUP BY page ORDER BY views DESC LIMIT 25").all();
  const clicks = await env.LEADS_DB.prepare("SELECT page, COUNT(*) AS clicks FROM events WHERE type='cta_click' AND created_at > datetime('now','-30 days') GROUP BY page ORDER BY clicks DESC LIMIT 25").all();
  const bots = await env.LEADS_DB.prepare("SELECT ai_bot AS bot, COUNT(*) AS visits, MAX(created_at) AS last_seen FROM events WHERE type='bot_visit' AND created_at > datetime('now','-30 days') GROUP BY ai_bot ORDER BY visits DESC LIMIT 25").all();
  return new Response(JSON.stringify({ leads: leads.results, views: views.results, clicks: clicks.results, bots: bots.results }), {
    headers: { 'content-type': 'application/json', 'cache-control': 'no-store' },
  });
}
