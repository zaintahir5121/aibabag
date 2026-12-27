/* Where new AI things come from. Each run reads one source. Only the title, a link and facts are kept, never the article. */
const DAY = 864e5;
const NAMED = { amp: '&', lt: '<', gt: '>', quot: '"', apos: "'", nbsp: ' ', rsquo: '’', lsquo: '‘', ldquo: '“', rdquo: '”', ndash: '–', mdash: ', ', hellip: '…' };
const decode = s => s.replace(/&(#x?[\da-f]+|\w+);/gi, (m, c) => { if (c[0] !== '#') return NAMED[c.toLowerCase()] ?? m; const n = c[1].toLowerCase() === 'x' ? parseInt(c.slice(2), 16) : +c.slice(1); return n > 31 && n < 0x110000 ? String.fromCodePoint(n) : ''; });
/** Feed text to plain text: decoded twice, because feeds often hide HTML inside HTML. */
export const plain = (s, max = 400) => { let t = String(s ?? '').slice(0, 6000).replace(/<!\[CDATA\[|\]\]>/g, ''); for (let i = 0; i < 2; i++) t = decode(t.replace(/<[^>]*>/g, ' ')); t = t.replace(/<[^>]*>?/g, ' ').replace(/\s+/g, ' ').trim(); return t.length > max ? t.slice(0, max - 1).replace(/\s\S*$/, '') + '…' : t; };
const link = u => { try { const x = new URL(plain(u, 900)); if (x.protocol !== 'https:') return ''; for (const k of [...x.searchParams.keys()]) if (/^utm_/.test(k)) x.searchParams.delete(k); return x.href; } catch { return ''; } };
const time = (d, now) => { const t = Date.parse(d); return Number.isFinite(t) ? Math.min(t, now) : 0; };
/* not for a family site, and not for people who want to stay out of trouble */
const NO = /uncensored|nsfw|\bporn|undress|nudif|deepfake|crack(ed|s)?\b|unlock|jailbreak|bypass|pirat|leaked|casino|adapted from a|reverse[- ]api|free[- ]api|betting|airdrop|suicid|murder|\bkill|massacre|\brape/i;
const latin = s => (s.match(/[^\u0000-\u024f\u2000-\u206f\u20a0-\u20cf\u2100-\u21ff]/g) || []).length < 3;
const good = i => i.title.length > 7 && i.url && i.at && !NO.test(i.title + ' ' + i.about) && latin(i.title);

export function rss(xml, now) {
  return (xml.match(/<(item|entry)[\s>][\s\S]*?<\/\1>/g) || []).slice(0, 12).map(x => {
    const tag = n => (x.match(new RegExp(`<${n}(?:\\s[^>]*)?>([\\s\\S]*?)</${n}>`)) || [])[1];
    const about = plain(tag('description') ?? tag('summary')).replace(/\s*The post .* appeared first on .*$/, '');
    return { kind: 'news', title: plain(tag('title'), 160), url: link(tag('link') || (x.match(/<link[^>]+href="([^"]+)/) || [])[1]), at: time(plain(tag('pubDate') || tag('published') || tag('updated')), now), about, score: 0 };
  });
}
const hn = (t, now) => JSON.parse(t).hits.filter(h => h.url && /\b(AI|A\.I\.|LLMs?|GPT|ChatGPT|Claude|Gemini|OpenAI|Anthropic|Mistral|DeepSeek|Qwen|agents?|machine learning)\b/.test(h.title)).map(h => ({ kind: 'talk', title: plain(h.title, 160), url: link(h.url), at: time(h.created_at, now), about: '', score: h.points | 0 }));
const github = (t, now) => JSON.parse(t).items.filter(r => r.description && latin(r.description)).map(r => ({ kind: 'project', title: plain(r.full_name.split('/')[1], 80), url: link(r.html_url), at: time(r.created_at, now), about: plain(r.description, 220), score: r.stargazers_count | 0, by: plain(r.full_name.split('/')[0], 60), extra: r.license?.spdx_id && r.license.spdx_id !== 'NOASSERTION' ? r.license.spdx_id : 'no clear licence' }));
const TASK = { 'text-generation': 'Writes and answers in text', 'image-text-to-text': 'Understands pictures and text', 'any-to-any': 'Works with text, pictures and sound', 'text-to-image': 'Makes images from words', 'image-to-image': 'Changes images', 'text-to-video': 'Makes video from words', 'image-to-video': 'Turns pictures into video', 'text-to-speech': 'Reads text aloud', 'automatic-speech-recognition': 'Turns speech into text', 'audio-text-to-text': 'Listens and answers', 'text-to-audio': 'Makes sound from words', 'image-to-3d': 'Makes 3D objects from pictures', 'video-text-to-text': 'Understands video' };
const COPY = /gguf|awq|gptq|mlx|-fp8|-bnb|lora|quant|4bit|8bit/i;
const models = (t, now) => JSON.parse(t).filter(m => TASK[m.pipeline_tag] && !COPY.test(m.id)).map(m => ({ kind: 'model', title: plain(m.id.split('/')[1], 80), url: link('https://huggingface.co/' + m.id), at: time(m.createdAt, now), about: TASK[m.pipeline_tag], score: m.likes | 0, by: plain(m.id.split('/')[0], 60), extra: String(m.downloads | 0) }));
const papers = (t, now) => JSON.parse(t).filter(p => p.paper?.upvotes >= 15).map(p => ({ kind: 'paper', title: plain(p.title, 180), url: link('https://huggingface.co/papers/' + p.paper.id), at: time(p.publishedAt, now), about: plain(p.paper.ai_summary || p.paper.summary, 600), score: p.paper.upvotes | 0 }));

const day = t => new Date(t).toISOString().slice(0, 10);
export const SOURCES = [
  { id: 'openai', name: 'OpenAI', url: 'https://openai.com/news/rss.xml', read: rss, days: 21, max: 6 },
  { id: 'hn', name: 'Hacker News readers', url: 'https://hn.algolia.com/api/v1/search_by_date?query=AI&tags=story&restrictSearchableAttributes=title&numericFilters=points%3E120&hitsPerPage=20', read: hn, days: 10, max: 8 },
  { id: 'models', name: 'Hugging Face', url: 'https://huggingface.co/api/models?sort=trendingScore&direction=-1&limit=30', read: models, days: 60, max: 12, live: true },
  { id: 'google', name: 'Google', url: 'https://blog.google/technology/ai/rss/', read: rss, days: 21, max: 6 },
  { id: 'github', name: 'GitHub', url: now => `https://api.github.com/search/repositories?q=topic:ai+created:%3E${day(now - 45 * DAY)}+stars:%3E500&sort=stars&order=desc&per_page=20`, read: github, days: 60, max: 12, live: true },
  { id: 'deepmind', name: 'Google DeepMind', url: 'https://deepmind.google/blog/rss.xml', read: rss, days: 30, max: 5 },
  { id: 'papers', name: 'Hugging Face papers', url: 'https://huggingface.co/api/daily_papers?limit=40', read: papers, days: 14, max: 6 },
  { id: 'hfblog', name: 'Hugging Face', url: 'https://huggingface.co/blog/feed.xml', read: rss, days: 21, max: 5 },
  { id: 'githubblog', name: 'GitHub', url: 'https://github.blog/ai-and-ml/feed/', read: rss, days: 21, max: 4 },
  { id: 'nvidia', name: 'NVIDIA', url: 'https://blogs.nvidia.com/feed/', read: rss, days: 21, max: 3 },
  { id: 'cloudflare', name: 'Cloudflare', url: 'https://blog.cloudflare.com/tag/ai/rss/', read: rss, days: 21, max: 3 },
  { id: 'aws', name: 'AWS', url: 'https://aws.amazon.com/blogs/machine-learning/feed/', read: rss, days: 14, max: 3 },
];
/* Live prices of models that can write code: the newest one or two of each maker, in US dollars for a million tokens. */
export const PRICES = { id: 'prices', name: 'OpenRouter prices', url: 'https://openrouter.ai/api/v1/models?category=programming' };
const MAKERS = ['anthropic', 'openai', 'google', 'deepseek', 'qwen', 'mistralai', 'x-ai', 'moonshotai', 'z-ai', 'minimax', 'meta-models'];
export function readPrices(text) {
  const all = JSON.parse(text).data.filter(m => /^[\w-]+\/[\w.-]+$/.test(m.id) && !/legal|banana|omni|image|audio|preview|free/i.test(m.id) && (m.supported_parameters || []).includes('tools') && +m.pricing?.prompt > 0 && +m.pricing?.completion > 0).sort((a, b) => b.created - a.created), n = {}, r = v => +(v * 1e6).toFixed(4);
  return all.filter(m => { const k = m.id.split('/')[0]; return MAKERS.includes(k) && (n[k] = (n[k] || 0) + 1) <= 2; }).map(m => ({ id: m.id, name: plain(m.name, 60).replace(/^[^:]{2,20}: /, ''), in: r(m.pricing.prompt), out: r(m.pricing.completion), cache: r(m.pricing.input_cache_read || 0) }));
}
export const pick = (s, text, now) => { const seen = new Set(); return s.read(text, now).filter(i => good(i) && now - i.at < s.days * DAY && !seen.has(i.url) && seen.add(i.url)).slice(0, s.max); };

/** Reads only the beginning of a feed. New things are always at the top, and some feeds are a megabyte long. */
export async function head(res, max) {
  const r = res.body.getReader(), d = new TextDecoder(); let t = '', n = 0;
  for (;;) { const { done, value } = await r.read(); if (done) return t + d.decode(); n += value.length; t += d.decode(value, { stream: true }); if (n >= max) { await r.cancel(); return t; } }
}
