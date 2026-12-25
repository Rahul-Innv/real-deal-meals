import test from 'node:test';
import assert from 'node:assert/strict';
import '../../src/engine.js';
import '../../src/meals.js';
const { RD, HOME_MEALS } = globalThis;
const near = (a, b, m) => assert.ok(Math.abs(a - b) < 0.011, `${m || ''} got ${a}, want ${b}`);
const order = x => ({ ...RD.blank(), items: [
  { id: 'a', name: 'Pad thai', qty: 2, app: 17.95, store: 13.5 },
  { id: 'b', name: 'Spring rolls', qty: 1, app: 8.95, store: 6.5 }], ...x,
  fees: { servicePct: 15, delivery: 1.99, small: '', other: '', ...(x?.fees || {}) } });

test('30% off with fees is worked out by hand', () => {
  const r = RD.calc(order({ promos: [{ type: 'percent', value: 30, cap: 12 }], tax: 8, tip: 5 }));
  near(r.app.list, 44.85); near(r.app.off, 12); near(r.app.service, 6.73); near(r.app.tax, 2.63);
  near(r.app.total, 32.85 + 6.7275 + 1.99 + 2.628 + 5);
  near(r.store.total, 33.5 * 1.08); assert.equal(r.verdict, 'fake');
});
test('pickup drops the delivery fee and tip, and keeps every other fee', () => {
  const fees = { servicePct: '' }, r = RD.calc(order({ mode: 'pickup', promos: [{ type: 'percent', value: 30, cap: 12 }], tax: 8, tip: 5, fees }));
  near(r.app.total, 32.85 * 1.08); assert.equal(r.verdict, 'even'); // 70 cents on $36 is not a deal
  const f = RD.calc(order({ mode: 'pickup', promos: [{ type: 'percent', value: 30, cap: 12 }], tax: 8, tip: 5, fees: { servicePct: 10, small: 2, other: 1 } }));
  near(f.app.total, 32.85 * 1.08 + 4.485 + 2 + 1); assert.equal(f.verdict, 'fake');
  const d = RD.calc(order({ mode: 'pickup', promos: [{ type: 'percent', value: 30, cap: 15 }], tax: 8, tip: 5, fees }));
  near(d.app.total, 44.85 * 0.7 * 1.08); assert.equal(d.verdict, 'deal');
});
test('extra discount really brings a bad order to break-even', () => {
  const o = order({ tax: 8, tip: 5 }), r = RD.calc(o);
  const r2 = RD.calc({ ...o, promos: [{ type: 'amount', value: r.extraOff }] });
  assert.ok(Math.abs(r2.diff) < 0.02, String(r2.diff)); assert.equal(r2.verdict, 'even');
});
test('percent cap, minimum not met, and exact minimum met', () => {
  near(RD.calc(order({ promos: [{ type: 'percent', value: 50, cap: '' }] })).app.off, 22.43);
  const u = RD.calc(order({ promos: [{ type: 'amount', value: 10, min: 50 }] }));
  assert.equal(u.app.off, 0); near(u.unmet[0].need, 5.15);
  near(RD.calc(order({ promos: [{ type: 'amount', value: 10, min: 44.85 }] })).app.off, 10);
});
test('a flat code can never push food below zero', () => {
  const r = RD.calc(order({ promos: [{ type: 'amount', value: 500 }], fees: { servicePct: 0, delivery: 0 } }));
  assert.equal(r.app.total, 0);
});
test('buy one get one: free unit, odd quantity, single item', () => {
  const o = order({ promos: [{ type: 'bogo', item: 'a' }] });
  near(RD.calc(o).app.off, 17.95);
  o.items[0].qty = 3; near(RD.calc(o).app.off, 17.95);
  o.items[0].qty = 1; assert.equal(RD.calc(o).app.off, 0); assert.equal(RD.calc(o).unmet[0].why, 'second');
});
test('item offer is taken before a percent code whatever order they were typed in', () => {
  const p = [{ type: 'percent', value: 10 }, { type: 'bogo', item: 'a' }];
  near(RD.calc(order({ promos: p })).app.off, RD.calc(order({ promos: [...p].reverse() })).app.off);
  near(RD.calc(order({ promos: p })).app.off, 17.95 + 2.69);
});
test('typed checkout total wins, and the gap is shown', () => {
  const r = RD.calc(order({ total: 60, tax: 8 }));
  near(r.app.total, 60); near(r.app.gap, 60 - (44.85 + 6.7275 + 1.99 + 3.588));
  near(RD.calc(order({ total: 60, giftPct: 20 })).app.total, 48);
});
test('missing in-store price gives a break-even, never a verdict', () => {
  const o = order({ tax: 8, tip: 5 }); o.items[1].store = '';
  const r = RD.calc(o); assert.equal(r.verdict, 'needStore');
  o.items[1].store = r.needStore; assert.equal(RD.calc(o).verdict, 'even');
  const m = order({}); m.items[0].app = ''; assert.equal(RD.calc(m).verdict, 'needApp');
  assert.equal(RD.calc(RD.blank()).verdict, 'empty');
});
test('value of skipping the trip is separate from being a deal', () => {
  const r = RD.calc(order({ tax: 8, tip: 5 })), gap = -r.diff;
  assert.equal(RD.calc(order({ tax: 8, tip: 5, trip: gap + 1 })).verdict, 'trip');
  assert.equal(RD.calc(order({ tax: 8, tip: 5, trip: gap - 1 })).verdict, 'over');
});
test('tweaks: pickup fix is found and its numbers match a fresh calculation', () => {
  const o = order({ promos: [{ type: 'percent', value: 30, cap: 12 }, { type: 'amount', value: 8, min: 50 }], tax: 8, tip: 5 });
  const t = RD.tweaks(o);
  assert.ok(t.find(x => x.kind === 'pickup')); assert.ok(t.find(x => x.kind === 'min'));
  for (const x of t) near(RD.calc(x.order).diff, x.diff);
  for (let i = 1; i < t.length; i++) assert.ok(t[i - 1].diff >= t[i].diff);
});
test('tweaks never suggest cutting the tip', () => {
  const t = RD.tweaks(order({ tax: 8, tip: 5 }));
  assert.ok(t.every(x => String(x.order.tip) === '5'));
});
test('best order equals brute force on a small menu', () => {
  const items = [[12, 9], [8, 8], [15, 11], [6, 6.5], [20, 17]].map(([app, store], i) => ({ id: 'm' + i, name: 'm' + i, qty: 0, app, store }));
  const o = { ...RD.blank(), mode: 'pickup', items, promos: [{ type: 'amount', value: 10, min: 25 }] };
  let best = -1e9;
  const q = [0, 0, 0, 0, 0];
  const go = i => { if (i === 5) { const used = q.filter(Boolean).length; if (!used || used > 3) return;
      const r = RD.calc({ ...o, items: items.map((x, j) => ({ ...x, qty: q[j] })) }); if (r.app.total <= 40 && r.diff > best) best = r.diff; return; }
    for (q[i] = 0; q[i] <= 3; q[i]++) go(i + 1); q[i] = 0; };
  go(0);
  const b = RD.bestCart(o, 40);
  assert.ok(b.found && b.result.app.total <= 40);
  // third dish is limited to one portion, so allow that one restriction
  assert.ok(best - b.result.diff < 1.01, `${best} vs ${b.result.diff}`); assert.ok(b.result.diff > 0);
});
test('best order on a 60-dish menu is quick', () => {
  const items = Array.from({ length: 60 }, (_, i) => ({ id: 'i' + i, name: 'd' + i, qty: 0, app: 8 + i % 13, store: 7 + i % 11 }));
  const t = performance.now(); RD.bestCart({ ...RD.blank(), items }, 60); const ms = performance.now() - t;
  assert.ok(ms < 3000, ms + ' ms');
});
test('discount needed rises with markup and is lower for pickup', () => {
  const o = order({ tax: 8, tip: 4 });
  const a = RD.discountNeeded(o, 30, 0, 'delivery'), b = RD.discountNeeded(o, 30, 0.2, 'delivery');
  assert.ok(b > a && a > 0); assert.equal(RD.discountNeeded(o, 30, 0, 'pickup'), 0); near(RD.discountNeeded(o, 30, 0.2, 'pickup'), 6);
});
test('health score ranks lentil soup over a salty low-fiber dish', () => {
  assert.ok(RD.health({ kcal: 540, protein: 27, fiber: 16, sodium: 650 }) > RD.health({ kcal: 1000, protein: 25, fiber: 3, sodium: 2600 }) + 30);
  assert.equal(RD.health({}), null);
});

const deal = { id: 'order-1', kind: 'order', name: 'Bowl', cost: 7, servings: 2, kcal: 700, protein: 35, fiber: 6, sodium: 1200, slots: ['lunch', 'dinner'], diet: 'any' };
const prefs = { days: 7, slots: ['breakfast', 'lunch', 'dinner'], people: 1, kcal: 1700, protein: 90, budget: 90, orders: 4, lean: 'balanced', diet: 'any', avoid: '' };
test('plan fills every slot, hits the restaurant count, budget and calories', () => {
  const p = RD.plan([...HOME_MEALS, deal], prefs);
  assert.equal(p.stats.meals, 21); assert.equal(p.stats.orderMeals, 4); assert.equal(p.stats.spare, 0);
  assert.ok(p.stats.total <= 90, String(p.stats.total));
  p.stats.days.forEach(d => assert.ok(Math.abs(d.kcal - 1700 * 0.94) / (1700 * 0.94) < 0.15, String(d.kcal)));
});
test('plan respects vegan and avoid words', () => {
  const p = RD.plan([...HOME_MEALS, deal], { ...prefs, diet: 'vegan', avoid: 'peanuts, coconut', slots: ['lunch', 'dinner'] });
  const by = new Map(HOME_MEALS.map(m => [m.id, m]));
  for (const row of p.grid) for (const k in row) { const m = by.get(row[k].id); assert.equal(m.diet, 'vegan'); assert.ok(!m.contains.includes('coconut') && !m.contains.includes('peanut')); }
});
test('kept meals stay put; healthy beats cheap on fiber or cost swaps', () => {
  const lock = { '2-dinner': { id: 'home-11', x: 1 } };
  assert.equal(RD.plan(HOME_MEALS, { ...prefs, orders: 0 }, { lock }).grid[2].dinner.id, 'home-11');
  const c = RD.plan(HOME_MEALS, { ...prefs, orders: 0, budget: '', lean: 'cheap' }), h = RD.plan(HOME_MEALS, { ...prefs, orders: 0, budget: '', lean: 'healthy' });
  assert.ok(c.stats.total <= h.stats.total, `${c.stats.total} ${h.stats.total}`);
});
test('swap changes only the chosen meal and skips ones already seen', () => {
  const pool = [...HOME_MEALS, deal], p = RD.plan(pool, prefs), was = p.grid[1].lunch.id;
  const c = RD.swap(p.grid, pool, prefs, 1, 'lunch', [was]);
  assert.notEqual(c.id, was); const c2 = RD.swap(p.grid, pool, prefs, 1, 'lunch', [was, c.id]); assert.ok(c2.id !== was && c2.id !== c.id);
  assert.equal(RD.swap(p.grid, [pool[0]], prefs, 1, 'lunch', []), null);
});
test('unused servings are paid for, and two people double the food', () => {
  const g = [{ dinner: { id: 'order-1', x: 1 } }];
  assert.equal(RD.stats(g, [deal], { people: 1 }).total, 14); assert.equal(RD.stats(g, [deal], { people: 1 }).spare, 1);
  assert.equal(RD.stats(g, [deal], { people: 2 }).spare, 0);
  const l = RD.groceries([{ lunch: { id: 'home-6', x: 1.5 } }], HOME_MEALS, 2).find(x => x.name === 'Rice');
  assert.equal(l.qty, 225);
});

test('changing an order after typing the checkout total keeps the hidden fee or discount', () => {
  for (const total of [70, 45]) { const o = order({ total, tax: 8 }), n = RD.loosen(o); assert.equal(n.total, ''); near(RD.calc(n).app.total, total); }
});

test('the lines on every receipt add up to its total, to the cent', () => {
  let a = 7; const r = () => (a = (a * 16807) % 2147483647) / 2147483647, m = x => Math.round(r() * x * 100) / 100;
  for (let i = 0; i < 3000; i++) {
    const items = Array.from({ length: 1 + Math.floor(r() * 4) }, (_, j) => ({ id: 'i' + j, name: 'x', qty: 1 + Math.floor(r() * 4), app: m(25), store: m(25) }));
    const c = RD.calc({ ...RD.blank(), items, mode: r() < 0.3 ? 'pickup' : 'delivery', promos: [{ type: 'percent', value: Math.round(r() * 60), cap: r() < 0.5 ? m(20) : '' }, { type: 'bogo', item: 'i0' }, { type: 'amount', value: m(9), min: m(40) }],
      fees: { servicePct: m(20), delivery: m(6), small: m(3), other: m(2) }, tax: m(10), tip: m(8), total: r() < 0.3 ? m(90) : '', giftPct: r() < 0.3 ? 15 : '', credit: r() < 0.3 ? m(10) : '', storeTip: m(4) });
    const A = c.app, sum = items.reduce((s, x) => s + RD.cents(x.qty * x.app), 0) - A.off + A.service + A.delivery + A.small + A.other + A.tax + A.tip + A.gap - A.gift - A.credit;
    assert.equal(RD.cents(sum), A.total, JSON.stringify(A)); assert.equal(RD.cents(c.store.food + c.store.tax + c.store.tip), c.store.total); assert.equal(RD.cents(c.store.total - A.total), c.diff);
  }
});

test('avoid words cover what people mean by them', () => {
  const names = avoid => HOME_MEALS.filter(m => RD.allowed(m, { diet: 'any', avoid })).map(m => m.name);
  for (const w of ['gluten', 'wheat', 'celiac', 'gluten-free', 'No gluten']) assert.ok(!names(w).some(n => /Chicken, rice|Egg fried rice|Pasta|wrap|toast|bread|Oats|granola/i.test(n)), w + ': ' + names(w));
  for (const w of ['tree nuts', 'nuts', 'nut allergy']) assert.ok(!names(w).some(n => /granola|almond|peanut/i.test(n)), w + ': ' + names(w));
  for (const w of ['lactose', 'dairy', 'milk products']) assert.ok(!names(w).some(n => /yogurt|cheese|Dal|chili|smoothie/i.test(n)), w + ': ' + names(w));
  for (const w of ['seafood', 'fish']) assert.ok(!names(w).some(n => /tuna|salmon/i.test(n)), w);
  assert.ok(!names('meat').some(n => /chicken|turkey|beef/i.test(n)));
  assert.ok(names('shellfish').length === HOME_MEALS.length);
  assert.ok(names(['eggs', 'soy']).length > 5 && !names(['eggs', 'soy']).some(n => /egg|tofu/i.test(n)));
});
test('an offer that works once is not planned twice', () => {
  const order = { id: 'o', kind: 'order', name: 'Bowl', cost: 5, servings: 1, kcal: 650, protein: 40, fiber: 8, sodium: 700, diet: 'any', slots: ['lunch', 'dinner'] };
  const prefs = { days: 7, people: 1, orders: 4, kcal: 2000, protein: 90, diet: 'any', slots: ['breakfast', 'lunch', 'dinner'], lean: 'cheap' };
  assert.ok(RD.plan([...HOME_MEALS, order], prefs).stats.orders.length > 1);
  assert.equal(RD.plan([...HOME_MEALS, { ...order, once: true }], prefs).stats.orders.length, 1);
});

test('with no diet, home meals are a mix, not all meatless; cheap and vegetarian plans are left alone', () => {
  const base = { days: 7, slots: ['breakfast', 'lunch', 'dinner'], people: 2, kcal: 2000, budget: 220, orders: 0, avoid: 'peanuts' };
  const by = new Map(HOME_MEALS.map(m => [m.id, m]));
  const share = p => { const c = p.grid.flatMap(r => [r.lunch, r.dinner]).map(x => by.get(x.id)); return c.filter(m => ['any', 'pescatarian'].includes(m.diet)).length / c.length; };
  for (const lean of ['balanced', 'healthy']) for (const seed of [1, 2, 3]) {
    const p = RD.plan(HOME_MEALS, { ...base, lean, diet: 'any' }, { seed });
    assert.ok(share(p) >= 0.35, `${lean} ${seed}: ${share(p)}`); assert.ok(p.stats.total <= 220);
  }
  assert.equal(share(RD.plan(HOME_MEALS, { ...base, lean: 'balanced', diet: 'vegetarian' })), 0);
});
