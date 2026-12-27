/* The maths of the AI bill. No AI and no internet needed. */
export const USES = { daily: ['Every day', 21], weekly: ['Every week', 6], rare: ['Now and then', 1.5], never: ['I forgot about it', 0] };
const money = v => { const n = Number(String(v ?? '').replace(',', '.')); return Number.isFinite(n) && n > 0 ? Math.min(n, 100000) : 0; };
/** items: [{ name, group, price for a month, use }] */
export function checkBill(items) {
  const list = items.map(i => ({ name: i.name, group: i.group, price: money(i.price), use: USES[i.use] ? i.use : 'daily' })).filter(i => i.price > 0), rank = { daily: 0, weekly: 1, rare: 2, never: 3 };
  for (const i of list) {
    const n = USES[i.use][1]; i.each = n ? i.price / n : null;
    if (i.use === 'never') { i.do = 'cancel'; i.why = 'You pay for it and you do not open it.'; } else if (i.use === 'rare') { i.do = 'pause'; i.why = 'Cancel now. Pay for one single month when you really need it.'; } else { i.do = 'keep'; i.why = i.use === 'daily' ? 'You use it every day. It earns its place.' : 'You use it every week. Keep it, but look again next month.'; }
  }
  /* two tools for the same job: the one that is used more stays; if both are used the same, the cheaper one */
  for (const g of new Set(list.map(i => i.group).filter(g => g && g !== 'other'))) {
    const same = list.filter(i => i.group === g && i.do === 'keep').sort((a, b) => rank[a.use] - rank[b.use] || a.price - b.price);
    for (const i of same.slice(1)) { i.do = 'double'; i.why = `It does the same job as ${same[0].name}. Try one month without it.`; }
  }
  const sum = f => list.filter(f).reduce((a, i) => a + i.price, 0), month = sum(() => true), sure = sum(i => i.do === 'cancel' || i.do === 'pause'), maybe = sum(i => i.do === 'double');
  return { list, month, year: month * 12, sure: sure * 12, maybe: maybe * 12 };
}
export function verdict(b) {
  if (!b.list.length) return ''; const part = (b.sure + b.maybe) / b.year;
  if (part === 0) return b.list.length === 1 ? 'One tool, and you use it. I have nothing to teach you.' : 'Every tool works for its money. I am almost disappointed.';
  if (b.sure === 0) return 'Nothing is forgotten, but two of them do the same job.'; if (part > .6) return 'My child, you do not have subscriptions. You have charity.'; if (part > .3) return 'A good part of this money buys you nothing.'; return 'Not bad. One small leak, and then you are wise.';
}
/* Pay for use: what one piece of coding work reads and writes, in tokens. cached = the part that was read before and is cheaper. */
export const WORK = { ask: { in: 8000, out: 1000, cached: 0 }, change: { in: 300000, out: 6000, cached: .8 }, job: { in: 2000000, out: 30000, cached: .9 } };
export const DAYS = 21;
/** model: prices in US dollars for one million tokens. day: how many of each kind of work in one working day. */
export function useCost(model, day) {
  let c = 0; for (const [k, w] of Object.entries(WORK)) { const n = Math.min(500, Math.max(0, Number(day[k]) || 0)), old = model.cache > 0 ? Math.min(model.cache, model.in) : model.in; c += n * (w.in * (1 - w.cached) * model.in + w.in * w.cached * old + w.out * model.out) / 1e6; } return c * DAYS;
}
export function compare(models, day, pay) {
  const p = money(pay), rows = models.map(m => ({ ...m, month: useCost(m, day) })).sort((a, b) => a.month - b.month); return { rows, pay: p, cheaper: p ? rows.filter(r => r.month < p).length : 0 };
}
