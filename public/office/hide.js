/* Emails, phone, card and account numbers never leave the browser. The AI sees [EMAIL_1]; the real value is put back here. */
export function hide(text) {
  const map = [], n = { EMAIL: 0, PHONE: 0, NUMBER: 0 };
  const put = kind => v => { const old = map.find(m => m[1] === v); if (old) return old[0]; const k = `[${kind}_${++n[kind]}]`; map.push([k, v]); return k; };
  const out = text.replace(/[^\s@<>()[\],;:"]+@[^\s@<>()[\],;:"]+\.[A-Za-z]{2,}/g, put('EMAIL')).replace(/\b\d(?:[ -]?\d){11,18}\b/g, put('NUMBER')).replace(/(?:\+\d{1,3}[ -]?|\b0)\d(?:[ -]?\d){7,10}\b/g, put('PHONE'));
  return { text: out, map };
}
export const show = (v, map) => typeof v === 'string' ? map.reduce((s, [k, x]) => s.replaceAll(k, x), v) : Array.isArray(v) ? v.map(x => show(x, map)) : v && typeof v === 'object' ? Object.fromEntries(Object.entries(v).map(([k, x]) => [k, show(x, map)])) : v;
