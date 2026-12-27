import test from 'node:test'; import assert from 'node:assert/strict'; import { checkBill, compare, useCost, verdict } from '../public/bill-logic.js'; import { readPrices } from '../worker/feeds.mjs';
test('the bill adds up', () => {
  const b = checkBill([{ name: 'A', group: 'chat', price: '20', use: 'daily' }, { name: 'B', group: 'chat', price: '19,50', use: 'weekly' }, { name: 'C', group: 'images', price: 10, use: 'rare' }, { name: 'D', group: 'office', price: 8, use: 'never' }, { name: 'E', group: 'code', price: '', use: 'daily' }, { name: 'F', group: 'code', price: -5, use: 'daily' }]);
  assert.deepEqual(b.list.map(i => i.do), ['keep', 'double', 'pause', 'cancel']); assert.equal(b.month, 57.5); assert.equal(b.year, 690); assert.equal(b.sure, 216); assert.equal(b.maybe, 234); assert.match(b.list[1].why, /same job as A/);
});
test('same job, same use: the cheaper one stays; unknown tools are never doubles', () => { assert.deepEqual(checkBill([{ name: 'A', group: 'code', price: 40, use: 'daily' }, { name: 'B', group: 'code', price: 20, use: 'daily' }]).list.map(i => i.do), ['double', 'keep']); assert.equal(checkBill([{ name: 'A', group: 'other', price: 4, use: 'daily' }, { name: 'B', group: 'other', price: 2, use: 'daily' }]).maybe, 0); });
test('a verdict for every bill', () => { for (const u of ['daily', 'weekly', 'rare', 'never']) assert.ok(verdict(checkBill([{ name: 'A', group: 'chat', price: 5, use: u }]))); assert.equal(verdict(checkBill([])), ''); });
test('pay for use', () => {
  const m = { in: 2, out: 10, cache: .1 }; assert.ok(Math.abs(useCost(m, { ask: 1 }) - 21 * (8000 * 2 + 1000 * 10) / 1e6) < 1e-9);
  assert.ok(Math.abs(useCost(m, { change: 1 }) - 21 * (60000 * 2 + 240000 * .1 + 6000 * 10) / 1e6) < 1e-9); assert.ok(useCost({ ...m, cache: 0 }, { change: 1 }) > useCost(m, { change: 1 })); assert.equal(useCost(m, { ask: -3, job: 'x' }), 0);
  const r = compare([{ ...m, name: 'dear' }, { in: .1, out: .2, cache: 0, name: 'cheap' }], { change: 8 }, 20); assert.equal(r.rows[0].name, 'cheap'); assert.equal(r.cheaper, 1);
});
test('the price list keeps the newest two of each maker', () => {
  const m = (id, created, o = {}) => ({ id, name: 'Maker: ' + id, created, supported_parameters: ['tools'], pricing: { prompt: '0.000002', completion: '0.00001', input_cache_read: '0.0000001' }, ...o });
  const l = readPrices(JSON.stringify({ data: [m('openai/a', 1), m('openai/b', 2), m('openai/c', 3), m('openai/c:batch', 4), m('unknown/x', 5), m('google/free-one', 6), m('google/y', 7, { supported_parameters: [] }), m('qwen/z', 8, { pricing: { prompt: '-1', completion: '-1' } })] }));
  assert.deepEqual(l.map(x => x.id), ['openai/c', 'openai/b']); assert.deepEqual(l[0], { id: 'openai/c', name: 'openai/c', in: 2, out: 10, cache: .1 });
});
