// node --test    Checks the model block of index.html. The figures are made up.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const html = readFileSync(new URL('index.html', import.meta.url), 'utf8');
const src = html.slice(html.indexOf('// ── model'), html.indexOf('// ── end of model'));
const m = new Function(src + `
  return { blankCard, openCard, isCard, buildQuote, splitPayment, quoteText, localDate };`)();

const sum = (xs) => Math.round(xs.reduce((a, b) => a + b, 0) * 100) / 100;
const card = () => {
  const c = m.blankCard();
  Object.assign(c.tiers.qc, { rate: 100, floor: 80, prep: 60 });
  Object.assign(c.tiers.ca, { rate: 900, floor: 700 });
  Object.assign(c.tiers.us, { rate: 1000, floor: 800 });
  return c;
};
const scope = (o) => ({ market: 'qc', tax: 'qc', rate: 100, rush: 1, prep: 0, grade: 0, rev: 0, out: 0,
  vfxSimple: 0, vfxComplex: 0, vfxSplit: 0, vfxDays: 0, room: 0, hard: 0, ...o });
const info = { today: '2026-12-23', type: 'MV', cam: 'x', deliv: '1', res: 'UHD', dtype: 'Timeline export', date: '2027-01-10', terms: 'Net 30' };

test('quotes Quebec by the hour, with GST and QST', () => {
  const q = m.buildQuote(scope({ grade: 10 }), card());
  assert.equal(q.lines[0].q, '10 hours');
  assert.equal(q.subtotal, 1000);
  assert.deepEqual(q.taxes.map((x) => x.v), [50, 99.75]);
  assert.equal(q.total, 1149.75);
});

test('charges HST in Ontario and nothing on an export', () => {
  const on = m.buildQuote(scope({ market: 'ca', tax: 'hst', rate: 900, grade: 1 }), card());
  assert.deepEqual(on.taxes, [{ k: 'HST 13%', v: 117 }]);
  const us = m.buildQuote(scope({ market: 'us', tax: 'none', rate: 1000, grade: 1 }), card());
  assert.equal(us.total, 1000);
  assert.equal(us.cur, 'USD');
});

test('the total is the sum of the printed lines', () => {
  for (let i = 1; i < 400; i++) {
    const q = m.buildQuote(scope({ rate: 33.33, grade: i / 4, prep: 0.5, room: i * 1.11 }), card());
    assert.equal(q.subtotal, sum(q.lines.map((l) => l.v)));
    assert.equal(q.total, sum([q.subtotal, ...q.taxes.map((x) => x.v)]));
  }
});

test('reports work that has no rate instead of dropping it', () => {
  const q = m.buildQuote(scope({ grade: 1, vfxSimple: 4, vfxDays: 1 }), card());
  assert.deepEqual(q.missing, ['cleanup simple', 'VFX day']);
  const c = card(); c.tiers.qc.prep = null;
  assert.deepEqual(m.buildQuote(scope({ prep: 1, prepAtConform: true }), c).missing, ['prep / conform']);
});

test('flags a rate under the floor, rush included', () => {
  assert.equal(m.buildQuote(scope({ rate: 79, grade: 1 }), card()).belowFloor, true);
  assert.equal(m.buildQuote(scope({ rate: 60, rush: 1.5, grade: 1 }), card()).belowFloor, false);
});

test('prints the current terms and none of the retired ones', () => {
  const text = m.quoteText(m.buildQuote(scope({ grade: 1 }), card()), info, card());
  assert.match(text, /3 revision rounds included, additional rounds at the hourly rate/);
  assert.match(text, /cancelled less than 24h before or during work, a 50% fee/);
  assert.match(text, /Payment terms : Net 30, from the invoice date/);
  assert.doesNotMatch(text, /1\.5%|late payment/i);
  const day = m.quoteText(m.buildQuote(scope({ market: 'ca', tax: 'hst', rate: 900, grade: 1 }), card()), info, card());
  assert.match(day, /at the day rate/);
});

test('splits a payment into parts that add back up', () => {
  for (const tax of ['qc', 'hst', 'gst', 'none']) {
    for (let a = 1; a < 3000; a += 7.13) {
      const amount = Math.round(a * 100) / 100;
      const p = m.splitPayment({ amount, mode: 'gross', tax, reserve: 40 }, card());
      assert.equal(sum([p.fee, ...p.taxes.map((x) => x.v)]), amount);
      assert.equal(sum([p.reserve, p.spendable]), p.fee);
    }
  }
  assert.equal(m.splitPayment({ amount: 1130, mode: 'gross', tax: 'hst', reserve: 40 }, card()).fee, 1000);
});

test('opens an old day-rate card at the same prices', () => {
  const old = { tiers: {
    qc: { label: 'QC / local', currency: 'CAD', day: 800, floor: 640, prep: 480, taxable: true },
    ca: { label: 'x', currency: 'CAD', day: 900, floor: 700, prep: null, taxable: true },
    us: { label: 'x', currency: 'USD', day: 1000, floor: 800, prep: null, taxable: false } },
    vfx: { simple: 10 }, gst: 5, qst: 9.975, reserve: 37, revIncl: 2, verified: '2026-08-25' };
  const c = m.openCard(old);
  assert.equal(c.outdated, true);
  assert.deepEqual([c.tiers.qc.rate, c.tiers.qc.floor, c.tiers.qc.prep, c.tiers.qc.unit], [100, 80, 60, 'hour']);
  assert.deepEqual([c.tiers.ca.rate, c.tiers.ca.unit, c.tiers.ca.tax], [900, 'day', 'hst']);
  assert.equal(c.tiers.us.tax, 'none');
  assert.equal(c.vfx.simple, 10);
});

test('an unchecked old card stays outdated through export and import', () => {
  const c = m.openCard({ tiers: { qc: { day: 800, floor: 640 } } });
  const again = m.openCard(JSON.parse(JSON.stringify(c)));
  assert.equal(again.outdated, true);
  assert.equal(again.tiers.qc.rate, 100);
});

test('reopens a current card unchanged', () => {
  const c = card();
  assert.deepEqual(m.openCard(JSON.parse(JSON.stringify(c))), c);
});

test('refuses a file that is not a rate card', () => {
  for (const bad of [null, 5, {}, [], { tiers: {} }, { tiers: 'x' }, { sessions: [] }]) assert.equal(m.isCard(bad), false);
});

test('dates a quote by the local calendar', () => {
  assert.equal(m.localDate(new Date(2026, 11, 23, 22, 30)), '2026-12-23');
});
