/* The JSON engine of json.best. Pure functions, no page access, so everything here is tested. */

/** Line and column (from 1) for a position in the text. */
export function where(text, pos) {
  const before = text.slice(0, pos), line = before.split('\n').length;
  return { line, column: pos - before.lastIndexOf('\n') };
}

const WS = /\s/, NUM = /-?(?:0|[1-9]\d*)(?:\.\d+)?(?:[eE][+-]?\d+)?/y;
class Bad extends Error { constructor(msg, pos) { super(msg); this.pos = pos; } }

/** Strict check that explains the first mistake in plain words. Returns {ok:true, value} or {ok:false, message, line, column, pos}. */
export function check(text) {
  let i = 0; const n = text.length;
  const skip = () => { while (i < n && WS.test(text[i]) && text[i] !== '\u00a0') i++; };
  const bad = (m, p = i) => { throw new Bad(m, Math.min(p, n)); };
  const str = () => {
    const start = i++;
    for (; i < n; i++) {
      const c = text[i];
      if (c === '"') { i++; return; }
      if (c === '\n') bad('This text is missing its closing quote (").', start);
      if (c < ' ') bad('A tab or control character inside text must be written as \\t or \\uXXXX.');
      if (c === '\\') { const e = text[++i]; if (e === 'u') { if (!/^[0-9a-fA-F]{4}$/.test(text.slice(i + 1, i + 5))) bad('\\u must be followed by four hex digits.', i - 1); i += 4; } else if (!e || !'"\\/bfnrt'.includes(e)) bad(`\\${e || ''} is not allowed. Write \\\\ for a backslash.`, i - 1); }
    }
    bad('This text is missing its closing quote (").', start);
  };
  const value = depth => {
    if (depth > 5000) bad('This JSON is nested too deeply.');
    skip(); if (i >= n) bad('The JSON ends too early. A value is missing.');
    const c = text[i];
    if (c === '"') return str();
    if (c === '{') {
      const open = i++; skip(); if (text[i] === '}') { i++; return; }
      for (;;) {
        skip(); if (i >= n) bad('This { is never closed. Add a } at the end.', open);
        if (text[i] === '}') bad('Remove the comma before }.', text.lastIndexOf(',', i));
        if (text[i] === "'") bad('Names need double quotes ("), not single quotes.');
        if (text[i] !== '"') bad(/[A-Za-z_$]/.test(text[i]) ? 'Put double quotes around this name.' : `Expected a name in double quotes, but found ${text[i]}`);
        str(); skip(); if (text[i] !== ':') bad('A colon (:) is missing after the name.');
        i++; value(depth + 1); skip();
        if (text[i] === ',') { i++; continue; }
        if (text[i] === '}') { i++; return; }
        if (i >= n) bad('This { is never closed. Add a } at the end.', open);
        bad(text[i] === ']' ? 'Found ] but this object needs }.' : 'A comma (,) is missing before this.');
      }
    }
    if (c === '[') {
      const open = i++; skip(); if (text[i] === ']') { i++; return; }
      for (;;) {
        skip(); if (text[i] === ']') bad('Remove the comma before ].', text.lastIndexOf(',', i));
        if (i >= n) bad('This [ is never closed. Add a ] at the end.', open);
        value(depth + 1); skip();
        if (text[i] === ',') { i++; continue; }
        if (text[i] === ']') { i++; return; }
        if (i >= n) bad('This [ is never closed. Add a ] at the end.', open);
        bad(text[i] === '}' ? 'Found } but this list needs ].' : 'A comma (,) is missing before this.');
      }
    }
    for (const w of ['true', 'false', 'null']) if (text.startsWith(w, i) && !/\w/.test(text[i + w.length] || '')) { i += w.length; return; }
    NUM.lastIndex = i; const m = NUM.exec(text);
    if (m && !/[\w.]/.test(text[i + m[0].length] || '')) { i += m[0].length; return; }
    if (c === "'") bad('Use double quotes ("), not single quotes.');
    if (c === '/' ) bad('Comments are not allowed in JSON.');
    if (c === ',') bad('There is a comma here with no value before it.');
    if (c === '+' || c === '.' || /[-\d]/.test(c)) bad('This number is not written correctly. Examples: 0.5, 12, -3e4');
    const word = /^[\w$]+/.exec(text.slice(i, i + 40));
    bad(word ? `${word[0]} is not a JSON value. ${{ True: 'Write true.', False: 'Write false.', None: 'Write null.', undefined: 'Write null.', NaN: 'Write null.' }[word[0]] || 'Put text in double quotes.'}` : `${c} is not expected here.`);
  };
  try {
    if (text.charCodeAt(0) === 0xfeff) i = 1;
    value(0); skip(); if (i < n) bad('There is extra text after the end of the JSON.');
    return { ok: true, value: JSON.parse(text.charCodeAt(0) === 0xfeff ? text.slice(1) : text) };
  } catch (e) { const pos = e.pos ?? 0; return { ok: false, message: e.message, pos, ...where(text, pos) }; }
}

/** Splits valid JSON into tokens, so that numbers and text are kept exactly as they were written. */
const TOKENS = /"(?:[^"\\]|\\.)*"|[{}[\],:]|[^\s{}[\],:"]+/g;
export function minify(text) { return (text.match(TOKENS) || []).join(''); }
export function format(text, indent = 2) {
  const t = text.match(TOKENS) || [], pad = indent === 'tab' ? '\t' : ' '.repeat(indent); let d = 0, out = '';
  for (let i = 0; i < t.length; i++) {
    const c = t[i], next = t[i + 1];
    if (c === '{' || c === '[') { if (next === '}' || next === ']') { out += c + next; i++; } else out += c + '\n' + pad.repeat(++d); }
    else if (c === '}' || c === ']') out += '\n' + pad.repeat(--d) + c;
    else if (c === ',') out += ',\n' + pad.repeat(d);
    else if (c === ':') out += ': ';
    else out += c;
  }
  return out;
}

/** Whole numbers that JavaScript, and many other programs, cannot hold exactly. */
export function bigNumbers(text) { return (text.match(TOKENS) || []).filter(t => /^-?\d{16,}$/.test(t) && !Number.isSafeInteger(Number(t))); }

/** Names that appear twice in the same object: the last one silently wins in most programs. */
export function duplicates(text) {
  const t = text.match(TOKENS) || [], stack = [], found = [];
  for (let i = 0; i < t.length; i++) {
    if (t[i] === '{') stack.push(new Set()); else if (t[i] === '[') stack.push(null); else if (t[i] === '}' || t[i] === ']') stack.pop();
    else if (t[i + 1] === ':' && t[i][0] === '"') { const s = stack[stack.length - 1]; if (s) { if (s.has(t[i])) found.push(JSON.parse(t[i])); s.add(t[i]); } }
  }
  return [...new Set(found)];
}

/** Repairs nearly-JSON: AI answers, Python and JavaScript objects, logs, cut-off files. Returns {ok, text, notes} */
export function repair(input) {
  const notes = new Set(); let s = input.replace(/^\ufeff/, '');
  const fence = /```(?:json[c5]?|js|javascript|python)?\s*\n([\s\S]*?)(?:```|$)/i.exec(s);
  if (fence) { s = fence[1]; notes.add('Took the JSON out of a code block'); }
  let i = 0; const n = () => s.length;
  const start = s.search(/[{[]/);
  if (start > 0 && !/^\s*(?:["'\d-]|true|false|null)/.test(s) && !/^\s*(?:\/\/|\/\*|#)/.test(s)) { i = start; notes.add('Removed text before the JSON'); }
  const skip = () => {
    for (;;) {
      while (i < n() && WS.test(s[i])) i++;
      if (s.startsWith('//', i) || s[i] === '#') { while (i < n() && s[i] !== '\n') i++; notes.add('Removed comments'); }
      else if (s.startsWith('/*', i)) { const e = s.indexOf('*/', i + 2); i = e < 0 ? n() : e + 2; notes.add('Removed comments'); }
      else return;
    }
  };
  const PAIR = { '"': '"', "'": "'", '`': '`', '\u201c': '\u201d', '\u2018': '\u2019', '\u201d': '\u201d', '\u2019': '\u2019' };
  const str = () => {
    const q = s[i], end = PAIR[q]; let out = ''; i++;
    if (q !== '"') notes.add('Changed quotes to double quotes');
    for (; i < n(); i++) {
      const c = s[i];
      if (c === '\\') { const e = s[++i]; if (e === 'u' && /^[0-9a-fA-F]{4}$/.test(s.slice(i + 1, i + 5))) { out += String.fromCharCode(parseInt(s.slice(i + 1, i + 5), 16)); i += 4; } else if (e === '\n') { /* line continuation */ } else if (e === undefined) break; else if ('bfnrt'.includes(e)) out += { b: '\b', f: '\f', n: '\n', r: '\r', t: '\t' }[e]; else if ('"\'\\/`'.includes(e)) out += e; else { out += '\\' + e; notes.add('Fixed a backslash'); } continue; }
      if (c === end || (q !== '"' && q !== "'" && q !== '`' && c === '"' && /^\s*[,:}\]]/.test(s.slice(i + 1)))) {
        /* a quote inside the text, such as "he said "hi" to me": it only ends the text if something structural follows */
        const rest = /^\s*(.?)/s.exec(s.slice(i + 1, i + 40))[1];
        if (rest === '' || ',:}]'.includes(rest) || s[i + 1] === '\n' || s[i + 1] === '\r' || rest === '/' || rest === '#') { i++; return out; }
        if (WS.test(s[i + 1]) && '"\'{['.includes(rest) && /^\s+["'][^"'\n]*["']\s*:/.test(s.slice(i + 1, i + 200))) { i++; return out; }
        out += c; notes.add('Escaped a quote inside text'); continue;
      }
      if (c === '\n') { const next = s.slice(i + 1); if (/^\s*(?:["'][^"'\n]*["']\s*:|[}\]])/.test(next)) { notes.add('Added a missing closing quote'); if (/,\s*$/.test(out)) { out = out.replace(/,\s*$/, ''); } return out; } out += '\n'; notes.add('Escaped a line break inside text'); continue; }
      if (c === '\t') notes.add('Escaped a tab inside text');
      out += c;
    }
    notes.add('Added a missing closing quote'); return out;
  };
  const isQuote = c => c !== undefined && c in PAIR;
  const lit = o => JSON.stringify(o);
  const bare = stop => { let e = i; while (e < n() && !stop.includes(s[e]) && s[e] !== '\n') e++; const w = s.slice(i, e).trim(); i = e; return w; };
  const value = d => {
    if (d > 2000) throw new Error('deep'); skip();
    if (i >= n()) { notes.add('Added null where a value was missing'); return 'null'; }
    const c = s[i];
    if (c === '{') {
      i++; const parts = [];
      for (;;) {
        skip();
        if (i >= n()) { notes.add('Closed what was left open'); break; }
        if (s[i] === '}') { i++; break; }
        if (s[i] === ']') { notes.add('Closed what was left open'); break; }
        if (s[i] === ',') { i++; continue; }
        if (s.startsWith('...', i)) { i += 3; notes.add('Removed "..."'); continue; }
        let key; if (isQuote(s[i])) key = str(); else { key = bare(':,{}[]'); notes.add('Added quotes around names'); if (!key) { i++; continue; } }
        skip(); if (s[i] === ':' || s[i] === '=') { i += s.startsWith('=>', i) ? 2 : 1; } else if (i >= n() || ',}'.includes(s[i])) { notes.add('Added null where a value was missing'); parts.push(lit(key) + ':null'); continue; } else notes.add('Added a missing colon');
        skip(); if (s[i] === ',' || s[i] === '}') { notes.add('Added null where a value was missing'); parts.push(lit(key) + ':null'); continue; }
        parts.push(lit(key) + ':' + value(d + 1)); skip();
        if (s[i] === ',') { i++; skip(); if (s[i] === '}') notes.add('Removed extra commas'); } else if (i < n() && s[i] !== '}' && s[i] !== ']') notes.add('Added missing commas');
      }
      return '{' + parts.join(',') + '}';
    }
    if (c === '[' || c === '(') {
      const close = c === '[' ? ']' : ')'; i++; const parts = []; if (c === '(') notes.add('Changed a Python tuple to a list');
      for (;;) {
        skip();
        if (i >= n()) { notes.add('Closed what was left open'); break; }
        if (s[i] === close) { i++; break; }
        if (s[i] === '}') { notes.add('Closed what was left open'); break; }
        if (s[i] === ',') { i++; notes.add('Removed extra commas'); continue; }
        if (s.startsWith('...', i)) { i += 3; notes.add('Removed "..."'); continue; }
        const at = i; parts.push(value(d + 1)); if (i === at) { i++; parts.pop(); continue; } skip();
        if (s[i] === ',') { i++; skip(); if (s[i] === close) notes.add('Removed extra commas'); } else if (i < n() && s[i] !== close && s[i] !== '}') notes.add('Added missing commas');
      }
      return '[' + parts.join(',') + ']';
    }
    if (isQuote(c)) return lit(str());
    /* 1 "b": 2 : a complete value followed by the next name, with the comma missing */
    const ahead = /^(-?\d+(?:\.\d+)?|true|false|null|True|False|None)(?=\s+["'][^"'\n]*["']\s*:|\s+-?\d)/.exec(s.slice(i, i + 200));
    const w = ahead ? (i += ahead[0].length, ahead[1]) : bare(',}])');
    const named = { true: 'true', false: 'false', null: 'null', True: 'true', False: 'false', None: 'null', TRUE: 'true', FALSE: 'false', NULL: 'null', undefined: 'null', NaN: 'null', Infinity: 'null', '-Infinity': 'null' };
    const clean = w.replace(/\s*(?:\/\/|#).*$/, '').replace(/;$/, '').trim();
    if (Object.hasOwn(named, clean)) { if (named[clean] !== clean) notes.add('Changed True, None, NaN and similar words'); return named[clean]; }
    NUM.lastIndex = 0; const m = NUM.exec(clean); if (m && m[0] === clean) return clean;
    const loose = clean.replace(/^\+/, '').replace(/^(-?)\./, '$10.').replace(/\.$/, '').replace(/^(-?)0+(?=\d)/, '$1').replace(/(\d)_(?=\d)/g, '$1');
    NUM.lastIndex = 0; const m2 = NUM.exec(loose); if (loose && m2 && m2[0] === loose && !/^0\d/.test(clean)) { notes.add('Fixed the way a number is written'); return loose; }
    if (/^0x[0-9a-f]+$/i.test(clean)) { notes.add('Fixed the way a number is written'); return String(parseInt(clean, 16)); }
    if (!clean) return 'null';
    notes.add('Added quotes around text'); return lit(clean);
  };
  try {
    const first = value(0), more = [];
    for (;;) { skip(); while (s[i] === ',' || s[i] === ';') { i++; skip(); } if (i < n() && (s[i] === '{' || s[i] === '[') && /^\s*[{[]/.test(first)) more.push(value(0)); else break; }
    if (i < n()) notes.add('Removed text after the JSON');
    let text = first; if (more.length) { text = '[' + [first, ...more].join(',') + ']'; notes.add(`Joined ${more.length + 1} separate JSON values into one list`); }
    JSON.parse(text); return { ok: true, text, notes: [...notes] };
  } catch { return { ok: false, text: input, notes: [] }; }
}

/** Finds the list of rows in the data: the data itself, or the first list of objects inside it. */
export function findRows(data) {
  const isRows = v => Array.isArray(v) && v.length > 0 && v.some(x => x && typeof x === 'object' && !Array.isArray(x));
  if (isRows(data)) return { rows: data, path: '' };
  if (Array.isArray(data)) return { rows: data.map(value => ({ value })), path: '' };
  if (data && typeof data === 'object') {
    const queue = Object.entries(data).map(([k, v]) => [k, v]);
    for (let q = 0; q < queue.length && q < 5000; q++) { const [p, v] = queue[q]; if (isRows(v)) return { rows: v, path: p }; if (v && typeof v === 'object' && !Array.isArray(v)) for (const [k, x] of Object.entries(v)) queue.push([p + '.' + k, x]); }
    return { rows: [data], path: '' };
  }
  return { rows: [{ value: data }], path: '' };
}

/** One flat row: {a:{b:1}} becomes {"a.b":1}. Lists of plain values are joined, other lists stay as JSON text. */
export function flat(row) {
  const out = {};
  const walk = (v, p) => {
    if (Array.isArray(v)) out[p || 'value'] = v.every(x => x === null || typeof x !== 'object') ? v.map(x => x ?? '').join('; ') : JSON.stringify(v);
    else if (v && typeof v === 'object') { const k = Object.keys(v); if (!k.length && p) out[p] = ''; for (const key of k) walk(v[key], p ? p + '.' + key : key); }
    else out[p || 'value'] = v;
  };
  walk(row, ''); return out;
}
export function table(data) {
  const { rows, path } = findRows(data), flats = rows.map(flat), cols = []; const seen = new Set();
  for (const r of flats) for (const k in r) if (!seen.has(k)) { seen.add(k); cols.push(k); }
  return { cols, rows: flats, path };
}

/** CSV by RFC 4180. Text that a spreadsheet would run as a formula gets a leading apostrophe. */
export function csv(data, sep = ',') {
  const t = table(data);
  const cell = v => { if (v === null || v === undefined) return ''; let s = String(v); if (typeof v === 'string' && /^[=+\-@\t\r]/.test(s) && !/^[+-]?[\d.,]+$/.test(s)) s = "'" + s; return s.includes(sep) || /["\n\r]/.test(s) ? '"' + s.replace(/"/g, '""') + '"' : s; };
  return [t.cols.map(cell).join(sep), ...t.rows.map(r => t.cols.map(c => cell(r[c])).join(sep))].join('\r\n') + '\r\n';
}

/** All differences between two values: [{type:'added'|'removed'|'changed', path, before, after}] */
export function diff(a, b, path = '$', out = []) {
  const kind = v => v === null ? 'null' : Array.isArray(v) ? 'list' : typeof v, step = (p, k) => typeof k === 'number' ? `${p}[${k}]` : /^[A-Za-z_$][\w$]*$/.test(k) ? `${p}.${k}` : `${p}[${JSON.stringify(k)}]`;
  if (kind(a) !== kind(b) || (kind(a) !== 'object' && kind(a) !== 'list')) { if (!Object.is(a, b)) out.push({ type: 'changed', path, before: a, after: b }); return out; }
  const keys = Array.isArray(a) ? Array.from({ length: Math.max(a.length, b.length) }, (_, i) => i) : [...new Set([...Object.keys(a), ...Object.keys(b)])];
  for (const k of keys) { const inA = Object.hasOwn(a, k), inB = Object.hasOwn(b, k), p = step(path, k); if (!inB) out.push({ type: 'removed', path: p, before: a[k] }); else if (!inA) out.push({ type: 'added', path: p, after: b[k] }); else diff(a[k], b[k], p, out); }
  return out;
}

export function stats(data, text) {
  const s = { objects: 0, lists: 0, texts: 0, numbers: 0, booleans: 0, nulls: 0, names: new Set(), depth: 0 }; const stack = [[data, 1]];
  while (stack.length) {
    const [v, d] = stack.pop(); if (d > s.depth) s.depth = d;
    if (v === null) s.nulls++; else if (Array.isArray(v)) { s.lists++; for (const x of v) stack.push([x, d + 1]); } else if (typeof v === 'object') { s.objects++; for (const k in v) { s.names.add(k); stack.push([v[k], d + 1]); } } else if (typeof v === 'string') s.texts++; else if (typeof v === 'number') s.numbers++; else s.booleans++;
  }
  return { ...s, names: s.names.size, bytes: new TextEncoder().encode(text).length, small: new TextEncoder().encode(minify(text)).length };
}

/** Labels and number columns for a chart, or null. */
export function series(data) {
  const { cols, rows } = table(data);
  if (rows.length === 1) { const e = Object.entries(rows[0]).filter(([, v]) => typeof v === 'number'); return e.length ? { labels: e.map(x => x[0]), sets: [{ name: 'Value', values: e.map(x => x[1]) }] } : null; }
  const nums = cols.filter(c => rows.some(r => typeof r[c] === 'number') && rows.every(r => r[c] === undefined || r[c] === null || typeof r[c] === 'number'));
  const label = cols.find(c => rows.some(r => typeof r[c] === 'string')) ?? null, useful = nums.filter(c => !/(^|[._])(id|lat|lng|lon|latitude|longitude)$/i.test(c)), pick = (useful.length ? useful : nums).slice(0, 6);
  return pick.length ? { labels: rows.map((r, i) => label ? String(r[label] ?? '') : String(i + 1)), sets: pick.map(c => ({ name: c, values: rows.map(r => r[c] ?? null) })) } : null;
}

/** Every object with coordinates, also at latitude or longitude 0. */
export function places(data) {
  const out = [], num = v => typeof v === 'number' ? v : typeof v === 'string' && v.trim() !== '' && Number.isFinite(+v) ? +v : null, get = (o, names) => { for (const k of Object.keys(o)) if (names.includes(k.toLowerCase())) { const v = num(o[k]); if (v !== null) return v; } return null; };
  const stack = [data];
  while (stack.length && out.length < 2000) {
    const o = stack.pop(); if (!o || typeof o !== 'object') continue;
    if (!Array.isArray(o)) {
      if (o.type === 'Point' && Array.isArray(o.coordinates) && o.coordinates.length >= 2) { out.push({ lat: +o.coordinates[1], lng: +o.coordinates[0], name: 'Point' }); continue; }
      if (o.type === 'Feature' && o.geometry?.type === 'Point') { out.push({ lat: +o.geometry.coordinates[1], lng: +o.geometry.coordinates[0], name: String(o.properties?.name ?? 'Point') }); continue; }
      const lat = get(o, ['lat', 'latitude']), lng = get(o, ['lng', 'lon', 'long', 'longitude']);
      if (lat !== null && lng !== null && Math.abs(lat) <= 90 && Math.abs(lng) <= 180) out.push({ lat, lng, name: String(o.name ?? o.title ?? o.city ?? `${lat}, ${lng}`) });
    }
    for (const v of Object.values(o).reverse()) stack.push(v);
  }
  return out.filter(p => Number.isFinite(p.lat) && Number.isFinite(p.lng));
}

/* ---------- a small Excel file writer: one sheet, stored zip, no library ---------- */
const CRC = (() => { const t = new Uint32Array(256); for (let i = 0; i < 256; i++) { let c = i; for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1; t[i] = c >>> 0; } return t; })();
const crc = b => { let c = ~0; for (let i = 0; i < b.length; i++) c = CRC[(c ^ b[i]) & 255] ^ (c >>> 8); return ~c >>> 0; };
export function xlsx(data) {
  const t = table(data), enc = new TextEncoder(), x = v => String(v).replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f\ufffe\uffff]/g, '').replace(/[\ud800-\udbff](?![\udc00-\udfff])|(?<![\ud800-\udbff])[\udc00-\udfff]/g, '\ufffd').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
  const col = i => { let s = ''; for (i++; i; i = Math.floor((i - 1) / 26)) s = String.fromCharCode(65 + (i - 1) % 26) + s; return s; };
  const cell = (v, r, c, st) => v === null || v === undefined || v === '' ? '' : typeof v === 'number' && Number.isFinite(v) ? `<c r="${col(c)}${r}"><v>${v}</v></c>` : typeof v === 'boolean' ? `<c r="${col(c)}${r}" t="b"><v>${+v}</v></c>` : `<c r="${col(c)}${r}" t="inlineStr"${st ? ' s="1"' : ''}><is><t xml:space="preserve">${x(String(v).slice(0, 32767))}</t></is></c>`;
  const cols = t.cols.slice(0, 16384), rows = t.rows.slice(0, 1048575);
  const widths = cols.map((c, i) => `<col min="${i + 1}" max="${i + 1}" width="${Math.min(50, Math.max(9, c.length + 2, ...rows.slice(0, 50).map(r => String(r[c] ?? '').length + 1)))}" customWidth="1"/>`).join('');
  const X = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n', M = 'http://schemas.openxmlformats.org/spreadsheetml/2006/main', R = 'http://schemas.openxmlformats.org/officeDocument/2006/relationships', P = 'http://schemas.openxmlformats.org/package/2006';
  const files = {
    '[Content_Types].xml': `${X}<Types xmlns="${P}/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/><Override PartName="/xl/worksheets/sheet1.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/><Override PartName="/xl/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.styles+xml"/></Types>`,
    '_rels/.rels': `${X}<Relationships xmlns="${P}/relationships"><Relationship Id="rId1" Type="${R}/officeDocument" Target="xl/workbook.xml"/></Relationships>`,
    'xl/workbook.xml': `${X}<workbook xmlns="${M}" xmlns:r="${R}"><sheets><sheet name="Data" sheetId="1" r:id="rId1"/></sheets></workbook>`,
    'xl/_rels/workbook.xml.rels': `${X}<Relationships xmlns="${P}/relationships"><Relationship Id="rId1" Type="${R}/worksheet" Target="worksheets/sheet1.xml"/><Relationship Id="rId2" Type="${R}/styles" Target="styles.xml"/></Relationships>`,
    'xl/styles.xml': `${X}<styleSheet xmlns="${M}"><fonts count="2"><font><sz val="11"/><name val="Calibri"/></font><font><b/><sz val="11"/><name val="Calibri"/></font></fonts><fills count="2"><fill><patternFill patternType="none"/></fill><fill><patternFill patternType="gray125"/></fill></fills><borders count="1"><border><left/><right/><top/><bottom/><diagonal/></border></borders><cellStyleXfs count="1"><xf numFmtId="0" fontId="0" fillId="0" borderId="0"/></cellStyleXfs><cellXfs count="2"><xf numFmtId="0" fontId="0" fillId="0" borderId="0" xfId="0"/><xf numFmtId="0" fontId="1" fillId="0" borderId="0" xfId="0" applyFont="1"/></cellXfs><cellStyles count="1"><cellStyle name="Normal" xfId="0" builtinId="0"/></cellStyles></styleSheet>`,
    'xl/worksheets/sheet1.xml': `${X}<worksheet xmlns="${M}"><sheetViews><sheetView workbookViewId="0"><pane ySplit="1" topLeftCell="A2" activePane="bottomLeft" state="frozen"/></sheetView></sheetViews><cols>${widths}</cols><sheetData><row r="1">${cols.map((c, i) => cell(c, 1, i, true)).join('')}</row>${rows.map((r, n) => `<row r="${n + 2}">${cols.map((c, i) => cell(r[c], n + 2, i)).join('')}</row>`).join('')}</sheetData></worksheet>`,
  };
  const parts = [], central = []; let at = 0; const u = (n, s) => { const b = new Uint8Array(s); for (let i = 0; i < s; i++) b[i] = n >>> (8 * i) & 255; return b; };
  const join = a => { const o = new Uint8Array(a.reduce((n, b) => n + b.length, 0)); let p = 0; for (const b of a) { o.set(b, p); p += b.length; } return o; };
  for (const [name, body] of Object.entries(files)) {
    const nb = enc.encode(name), bb = enc.encode(body), c = u(crc(bb), 4), L = u(bb.length, 4), head = [u(20, 2), u(0x800, 2), u(0, 2), u(0, 2), u(0x5c21, 2), c, L, L, u(nb.length, 2), u(0, 2)];
    const local = join([u(0x04034b50, 4), ...head, nb, bb]); central.push(join([u(0x02014b50, 4), u(20, 2), ...head, u(0, 2), u(0, 2), u(0, 2), u(0, 4), u(at, 4), nb])); parts.push(local); at += local.length;
  }
  const cd = join(central); return join([...parts, cd, u(0x06054b50, 4), u(0, 2), u(0, 2), u(central.length, 2), u(central.length, 2), u(cd.length, 4), u(at, 4), u(0, 2)]);
}
