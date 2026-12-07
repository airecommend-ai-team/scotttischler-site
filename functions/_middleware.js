// Logs visits from known AI crawlers (no IPs, no cookies) so the dashboard can show who is reading the site.
const BOTS = [
  ['GPTBot','GPTBot'],['OAI-SearchBot','OAI-SearchBot'],['ChatGPT-User','ChatGPT-User'],
  ['ClaudeBot','ClaudeBot'],['Claude-Web','Claude-Web'],['Claude-User','Claude-User'],['anthropic-ai','anthropic-ai'],
  ['PerplexityBot','PerplexityBot'],['Perplexity-User','Perplexity-User'],['Google-Extended','Google-Extended'],
  ['Googlebot','Googlebot'],['Bingbot','Bingbot'],['Applebot','Applebot'],['CCBot','CCBot'],
  ['Bytespider','Bytespider'],['Amazonbot','Amazonbot'],['meta-externalagent','Meta-AI'],['DuckAssistBot','DuckAssistBot'],['MistralAI-User','MistralAI']
];
export async function onRequest(context) {
  const { request, env, next, waitUntil } = context;
  const res = await next();
  try {
    const ua = request.headers.get('user-agent') || '';
    const hit = BOTS.find(([k]) => ua.includes(k));
    const url = new URL(request.url);
    if (hit && env.LEADS_DB && request.method === 'GET' && !url.pathname.startsWith('/api/') && /\.(html|txt|xml|pdf)$|\/$/.test(url.pathname)) {
      waitUntil(env.LEADS_DB.prepare("INSERT INTO events (type, page, referrer, country, ai_bot, vid) VALUES ('bot_visit', ?, '', ?, ?, '')")
        .bind(url.pathname.slice(0, 200), (request.cf && request.cf.country) || '', hit[1]).run().catch(() => {}));
    }
  } catch (e) {}
  return res;
}
