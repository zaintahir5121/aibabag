import test from 'node:test';
import assert from 'node:assert/strict';
import { hide, show } from '../public/hide.js';
import { KINDS, readWork, workPrompt } from '../worker/work.mjs';
test('private details stay in the browser and come back', () => {
  const t = 'Call Ali on +60 12-345 6789 or ali@acme.com, card 4111 1111 1111 1111, order 4512, on 14 March 2027. Again: ali@acme.com', h = hide(t);
  assert.ok(!/ali@|345 6789|4111/.test(h.text)); assert.match(h.text, /order 4512, on 14 March 2027/); assert.equal(show(h.text, h.map), t); assert.equal(h.map.length, 3);
  assert.deepEqual(show({ a: ['[EMAIL_1]'], n: 3 }, h.map), { a: ['ali@acme.com'], n: 3 });
});
test('answers are cleaned', () => {
  assert.equal(readWork('email', '{"reply":"Hi","anger":44}').anger, 10); assert.equal(readWork('email', '{"reply":""}'), null); assert.equal(readWork('no', 'sorry'), null);
  assert.deepEqual(readWork('notes', '{"tasks":[{"what":"Call","who":null},{"what":""}]}').tasks, [{ what: 'Call', who: '', when: '' }]);
  assert.equal(readWork('explain', '{"plain":"x","todo":"no"}').todo.length, 0);
  for (const k of KINDS) assert.match(workPrompt(k, 'abc', {})[0].content, /JSON/);
});
test('no jokes about pain, even if the model makes one', () => {
  const r = readWork('email', '{"serious":false,"remark":"haha","reply":"Hi","anger":8}', 'my father died last night'); assert.equal(r.remark, ''); assert.equal(r.serious, true); assert.equal(r.anger, undefined);
  assert.equal(readWork('email', '{"serious":true,"remark":"haha","reply":"Hi"}', 'x').remark, ''); assert.equal(readWork('email', '{"remark":"ok","reply":"Hi"}', 'send the report').remark, 'ok');
});
test('an angry email is never "0"', () => { assert.ok(readWork('email', '{"reply":"Hi","anger":0}', 'This is the THIRD time!! I will go to your manager').anger >= 6); assert.equal(readWork('email', '{"reply":"Hi","anger":0}', 'Please send the PDF by Friday').anger, 0); });
