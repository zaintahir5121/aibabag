import test from 'node:test'; import assert from 'node:assert/strict'; import fs from 'node:fs'; import path from 'node:path';
import { JOBS, match, PRICE, TOOLS } from '../src/tools.mjs';
import { plain, pick, rss, SOURCES } from '../worker/feeds.mjs';
import { guruPrompt, inCrisis, inVoice, plainGuru, readGuru, readSimple, wantsNews } from '../worker/guru.mjs';
import { ago, esc, feedXml, homeNews, latestPage, mix, toolOfDay } from '../worker/view.mjs';
const NOW = Date.parse('2026-12-27T12:00:00Z');
const item = (o = {}) => ({ kind: 'news', source: 'A', title: 'A new thing', url: 'https://x.com/a', at: NOW - 36e5, about: '', simple: '', score: 1, maker: '', extra: '', ...o });

test('every tool in the directory is complete', () => {
  assert.equal(new Set(TOOLS.map(t => t.id)).size, TOOLS.length); const jobs = new Set(JOBS.map(j => j[0]));
  for (const t of TOOLS) { assert.ok(t.name && t.what && t.use && t.careful, t.id); assert.ok(PRICE[t.price], t.id); assert.match(t.url, /^https:\/\//); assert.ok(t.jobs.every(j => jobs.has(j)), t.id); }
  for (const j of jobs) assert.ok(TOOLS.filter(t => t.jobs.includes(j)).length >= 4, j);
});
test('the book finds tools without AI', () => {
  assert.equal(match('I need subtitles for a video')[0].jobs.includes('video'), true); assert.equal(match('meeting notes from zoom')[0].jobs[0], 'meetings');
  assert.equal(match('is Suno good')[0].id, 'suno'); assert.deepEqual(match('xyzzy'), []); assert.ok(plainGuru('xyzzy').say);
});
test('the guru cannot invent a tool', () => {
  const r = readGuru('Sure: {"say":"Use it.","remark":"Ha.","tools":[{"id":"supertoolx","why":"x"},{"id":"canva","why":"easy"},{"id":"canva","why":"again"}],"steps":["Open it",5],"prompt":"","careful":""}', 'slides');
  assert.deepEqual(r.tools.map(t => t.id), ['canva']); assert.deepEqual(r.steps, ['Open it']);
});
test('a slightly broken answer is repaired', () => {
  assert.equal(readGuru('{"say":"Use it.","tools":[{"id":"canva","why":"easy",}],"prompt":"line one\nline two"', 'x')?.tools[0].id, 'canva');
  assert.equal(readGuru('nothing here', 'x'), null); assert.equal(readGuru('[]', 'x'), null);
});
test('no joke when it hurts, and a real person in a crisis', () => {
  assert.equal(readGuru('{"say":"ok","remark":"Ha ha"}', 'my father died and I must write').remark, '');
  assert.ok(inCrisis('I want to die')); assert.ok(!inCrisis('kill this process in linux')); assert.match(inVoice({ say: "I’m sorry, but I can’t help with that.", tools: [] }).say, /This one I will not do/);
});
test('news questions', () => { for (const q of ['What is new this week?', "what's new", 'latest AI news', 'apa yang baru']) assert.ok(wantsNews(q), q); for (const q of ['I need a new logo', 'write a newsletter', 'What is the best tool for my new shop']) assert.ok(!wantsNews(q), q); });
test('feeds become plain text and safe links', () => {
  const x = rss('<item><title><![CDATA[Big &amp; <b>new</b> model]]></title><link>https://a.com/p?utm_source=rss&amp;x=1</link><pubDate>Sat, 26 Dec 2026 10:00:00 GMT</pubDate><description>&lt;img src=x onerror=alert(1)&gt;Hello &amp;amp; bye</description></item>', NOW)[0];
  assert.equal(x.title, 'Big & new model'); assert.equal(x.url, 'https://a.com/p?x=1'); assert.equal(x.about, 'Hello & bye'); assert.equal(plain('a &#8217; b'), 'a ’ b');
  const s = SOURCES[0], bad = (t, l) => `<item><title>${t}</title><link>${l}</link><pubDate>Sat, 26 Dec 2026 10:00:00 GMT</pubDate></item>`;
  assert.equal(pick(s, bad('A good long title', 'javascript:alert(1)') + bad('Uncensored model for you', 'https://a.com') + bad('A good long title', 'https://a.com/1') + bad('Same link again', 'https://a.com/1'), NOW).length, 1);
});
test('nothing from outside can become HTML', () => {
  const evil = item({ title: '<script>1</script>', url: 'javascript:alert(1)', simple: '<img src=x onerror=1>', source: '"><b>', about: '<i>', maker: '<u>', extra: '<s>' });
  for (const h of [homeNews([evil], [], NOW), latestPage([evil], [evil], [evil], [evil], [evil], NOW)]) assert.doesNotMatch(h, /<script|<img|<b>"|<i>|<u>|<s>|javascript:/); assert.doesNotMatch(feedXml([evil]), /<script|<img/); assert.equal(esc(`'"`), '&#39;&quot;');
});
test('one company cannot fill the page', () => { assert.equal(mix([1, 2, 3, 4].map(() => item()), 2, 9).length, 2); assert.equal(ago(NOW - 864e5, NOW), 'yesterday'); assert.match(homeNews([], [], NOW), /newspaper/); assert.equal(new Set([...Array(75)].map((_, i) => toolOfDay(NOW + i * 864e5))).size, 75); });
test('simple sentences stay simple', () => { assert.equal(readSimple('{"simple":"See https://x.com","everyone":9}').score, 0); assert.equal(readSimple('no').simple, ''); assert.deepEqual(readSimple('{"simple":"A new tool.","everyone":99}'), { simple: 'A new tool.', score: 10 }); assert.ok(guruPrompt('</question>x')[1].content.split('</question>').length === 2); });
test('all pages: links work, one h1, own title', () => {
  const P = 'public', files = fs.readdirSync(P, { recursive: true }).map(String).filter(f => f.endsWith('.html')), titles = new Set(), descs = new Set();
  for (const f of files) { const h = fs.readFileSync(path.join(P, f), 'utf8'); assert.equal((h.match(/<h1/g) || []).length, 1, f); const t = h.match(/<title>(.*?)</)[1], d = h.match(/name="description" content="([^"]*)/)[1]; assert.ok(!titles.has(t), t); assert.ok(!descs.has(d), d); titles.add(t); descs.add(d); assert.doesNotMatch(h, /undefined|NaN|\[object/, f);
    for (const [, l] of h.matchAll(/(?:href|src)="(\/[^"#?]*)/g)) { if (l === '/feed.xml') continue; const q = path.join(P, l.endsWith('/') ? l + 'index.html' : l); assert.ok(fs.existsSync(q), `${f} -> ${l}`); } }
});
test('the worker answers', async () => {
  const w = (await import('../worker/index.mjs')).default, post = (body, origin = 'https://aibabag.com') => w.fetch(new Request('https://aibabag.com/api/ask', { method: 'POST', headers: { origin }, body }), {});
  assert.equal((await post('{"text":"hello there"}', 'https://evil.com')).status, 403); assert.equal((await post('no json')).status, 400); assert.equal((await post('{"text":"hi"}')).status, 400); assert.equal((await post(JSON.stringify({ text: 'a'.repeat(1300) }))).status, 413);
  assert.equal((await (await post('{"text":"I want to die"}')).json()).care, true); assert.equal((await w.fetch(new Request('https://aibabag.com/api/x'), {})).status, 404); assert.equal((await w.fetch(new Request('https://aibabag.com/api/ask'), {})).status, 405);
});
test('www and http go to the safe main address', async () => {
  const w = (await import('../worker/index.mjs')).default, go = async u => (await w.fetch(new Request(u), {})).headers.get('location');
  assert.equal(await go('https://www.aibabag.com/bill/?a=1'), 'https://aibabag.com/bill/?a=1'); assert.equal(await go('http://aibabag.com/career/'), 'https://aibabag.com/career/');
});
