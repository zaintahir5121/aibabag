/* HTML for the parts that change by themselves. Everything from outside goes through esc(). */
import { PRICE, TOOLS } from '../src/tools.mjs';
import { DARES, TIPS } from '../src/advice.mjs';
export const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
const a = (u, t, c = '') => /^https:\/\//.test(u) ? `<a${c ? ` class="${c}"` : ''} href="${esc(u)}" target="_blank" rel="noopener nofollow">${t}</a>` : t;
export function ago(t, now) { const m = Math.max(0, Math.round((now - t) / 6e4)); if (m < 60) return m < 2 ? 'just now' : `${m} minutes ago`; const h = Math.round(m / 60); if (h < 24) return h === 1 ? '1 hour ago' : `${h} hours ago`; const d = Math.round(h / 24); return d === 1 ? 'yesterday' : `${d} days ago`; }
export const sinceText = (t, now) => `Last updated ${ago(t, now)}`;
const num = n => Number(n).toLocaleString('en');
const row = (i, now) => `<li><h3>${a(i.url, esc(i.title))}</h3>${i.simple ? `<p>${esc(i.simple)}</p>` : ''}<p class="from">${esc(i.source)}, ${ago(i.at, now)}</p></li>`;
/** At most n from each source, so that one company does not fill the page. */
export function mix(list, n, total) { const c = {}; return list.filter(i => (c[i.source] = (c[i.source] || 0) + 1) <= n).slice(0, total); }
export function homeNews(news, talk, now) {
  const all = mix([...news, ...talk].sort((x, y) => y.at - x.at), 2, 7); if (!all.length) return '<p class="empty">Baba G is reading the newspaper. Come back in a few minutes.</p>';
  const fresh = all.filter(i => i.simple && now - i.at < 8 * 864e5), first = fresh.sort((x, y) => y.score - x.score || y.at - x.at)[0] || all[0];
  return `<article class="top"><h3>${a(first.url, esc(first.title))}</h3>${first.simple ? `<p class="big">${esc(first.simple)}</p>` : ''}<p class="from">${esc(first.source)}, ${ago(first.at, now)}</p></article><ul class="news">${all.filter(i => i !== first).map(i => row(i, now)).join('')}</ul>`;
}
const model = i => `<li><h3>${a(i.url, esc(i.title))}</h3><p>${esc(i.about)}. By ${esc(i.maker)}.</p><p class="from">${num(i.score)} likes, ${num(i.extra)} downloads</p></li>`;
const project = i => `<li><h3>${a(i.url, esc(i.title))}</h3><p>${esc(i.about)}</p><p class="from">${num(i.score)} stars, ${i.extra === 'no clear licence' ? 'no clear licence' : `licence ${esc(i.extra)}`}</p></li>`;
export const rising = (m, g) => `<div><h3 class="sub">Open models</h3><ul class="rise">${m.slice(0, 4).map(model).join('') || '<li>Coming soon.</li>'}</ul></div><div><h3 class="sub">Open-source projects</h3><ul class="rise">${g.slice(0, 4).map(project).join('') || '<li>Coming soon.</li>'}</ul></div>`;
export function latestPage(n, t, m, g, r, now) {
  const part = (id, title, text, html, c) => html ? `<section id="${id}"><h2>${title}</h2><p class="lead">${text}</p><ul class="${c}">${html}</ul></section>` : '';
  return part('news', 'News', 'From the companies that make AI. The simple sentence is written by an AI from the source’s own summary.', mix(n, 6, 24).map(i => row(i, now)).join(''), 'news two')
    + part('talk', 'What people talk about', 'AI stories that Hacker News readers voted up this week.', t.slice(0, 10).map(i => row(i, now)).join(''), 'news two')
    + part('models', 'Open models', 'The models that people like most on Hugging Face right now. You can run many of them yourself.', m.map(model).join(''), 'rise two')
    + part('projects', 'Open-source projects', 'New on GitHub and growing fast. I did not test them. Stars can be bought, so look before you install.', g.map(project).join(''), 'rise two')
    + part('research', 'Research', 'Papers that other researchers voted for.', r.map(i => row(i, now)).join(''), 'news two') || '<p class="empty">Baba G is reading the newspaper. Come back in a few minutes.</p>';
}
const dayNo = now => Math.floor((now + 8 * 36e5) / 864e5); // a new day starts at midnight in Kuala Lumpur
export const tipOfDay = now => esc(TIPS[dayNo(now) % TIPS.length]);
export const dareOfDay = now => esc(DARES[dayNo(now) % DARES.length]);
export function toolOfDay(now) { const t = TOOLS[dayNo(now) * 29 % TOOLS.length]; return `<p class="wise"><a href="/tools/${t.id}/">${esc(t.name)}</a></p><p>${esc(t.what)}</p><p><b>Use it when:</b> ${esc(t.use)}</p><p><b>${PRICE[t.price]}</b></p>`; }
export const feedXml = list => `<?xml version="1.0" encoding="UTF-8"?>\n<rss version="2.0"><channel><title>Baba G: the latest in AI</title><link>https://aibabag.com/latest/</link><description>New AI things, collected automatically.</description>${list.map(i => `<item><title>${esc(i.title)}</title><link>${esc(i.url)}</link><guid>${esc(i.url)}</guid><pubDate>${new Date(i.at).toUTCString()}</pubDate><description>${esc(i.simple || i.source)}</description></item>`).join('')}</channel></rss>`;
