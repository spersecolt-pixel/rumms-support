// Zählt Aufrufe der Daily Challenge und Tipper auf „Im App Store laden“ als Tagessumme je Land.
// Gespeichert werden nur Tag, Art, Land und Anzahl: keine IP-Adresse, keine Kennung, kein Cookie, keine Uhrzeit.
// Bewusst nicht gezählt: Herkunft über Link-Zusätze und Spielereignisse (dafür bräuchte es wohl eine Einwilligung).
const WAS = { '/daily-challenge': 'daily', '/app-store': 'store' };
const BOT = /bot|crawl|spider|slurp|preview|facebookexternalhit|facebookcatalog|whatsapp|embedly|headless|lighthouse|curl|wget|python|monitor/i;
const tag = new Intl.DateTimeFormat('sv-SE', { timeZone: 'Europe/Berlin' });

/** Nur Seiten, die ein Mensch im Browser öffnet, nicht Link-Vorschauen, Suchmaschinen oder Vorab-Laden */
export const zaehlt = (req) => req.method === 'GET' && req.headers.get('sec-fetch-dest') === 'document'
  && !/prefetch|prerender/.test(req.headers.get('sec-purpose') || req.headers.get('purpose') || '') && !BOT.test(req.headers.get('user-agent') || 'bot');

async function zaehle(env, was, land) {
  try {
    await env.ZAHLEN.prepare('INSERT INTO aufrufe (tag, was, land, n) VALUES (?1, ?2, ?3, 1) ON CONFLICT (tag, was, land) DO UPDATE SET n = n + 1')
      .bind(tag.format(Date.now()), was, land).run();
  } catch (e) { console.error('Nicht gezählt:', e.message); } // die Seite kommt trotzdem
}

export default {
  async fetch(req, env, ctx) {
    const was = WAS[new URL(req.url).pathname];
    if (was && zaehlt(req)) ctx.waitUntil(zaehle(env, was, /^[A-Z]{2}$/.test(req.cf?.country) ? req.cf.country : 'XX'));
    const r = await env.ASSETS.fetch(req); // Seite und Ziel des App-Store-Links stehen in _redirects
    if (was !== 'store') return r;
    const n = new Response(r.body, r); n.headers.set('Cache-Control', 'no-store'); return n;
  },
};
