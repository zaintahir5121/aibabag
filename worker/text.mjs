export const answerText = r => r?.choices?.[0]?.message?.content ?? (typeof r?.response === 'string' ? r.response : r?.response ? JSON.stringify(r.response) : '') ?? '';
import { repair } from './json-repair.mjs';
/** Reads the JSON object in a model's answer. Models sometimes forget a quote or a comma, so a broken one is repaired first (the engine of json.best). */
export function readJson(text) {
  const a = text.indexOf('{'), b = text.lastIndexOf('}'); if (a < 0) return null; const ok = v => v && typeof v === 'object' && !Array.isArray(v) ? v : null;
  try { return ok(JSON.parse(text.slice(a, b + 1))); } catch { /* repair it */ }
  try { const r = repair(text.slice(a)); return r.ok ? ok(JSON.parse(r.text)) : null; } catch { return null; }
}
