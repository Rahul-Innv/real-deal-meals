import test from 'node:test';
import assert from 'node:assert/strict';
import { Client, StreamableHTTPClientTransport } from '@modelcontextprotocol/client';
import { SkillsClient } from '@modelcontextprotocol/client/ext/skills';
import { spawnSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { handler } from '../server.mjs';

// A real MCP client talking to the real HTTP handler, with fetch pointed at it.
const connect = async () => { const c = new Client({ name: 'test', version: '1' }); await c.connect(new StreamableHTTPClientTransport(new URL('http://local/mcp'), { fetch: (u, i) => handler.fetch(new Request(u, i)) })); return c; };
const c = await connect();
const call = async (name, args) => { const r = await c.callTool({ name, arguments: args }); return { bad: !!r.isError, t: r.content[0].text }; };
const src = { store_price_source: 'https://bowl.example/menu', same_location: true };
const bowl = { app: 'DoorDash', restaurant: 'Bowl Co', items: [{ name: 'Bowl', app_price: 15, store_price: 12 }], offers: [{ type: 'percent_off', value: 50 }], fees: { service_fee: 1, delivery_fee: 0, tax_percent: 0, driver_tip: 0 }, ...src };
const check = async (o, more) => (await call('check_deals', { orders: [{ ...bowl, ...o }], ...more })).t;
const planOf = t => JSON.parse(/```json\n(.*)\n```/s.exec(t)[1]);

test('tools are listed, read-only, and simple enough for every assistant', async () => {
  const { tools } = await c.listTools();
  assert.deepEqual(tools.map(t => t.name), ['how_to_find_deals', 'check_deals', 'best_order', 'make_meal_plan', 'change_meal_plan']);
  for (const t of tools) { assert.equal(t.annotations.readOnlyHint, true); assert.equal(t.inputSchema.type, 'object'); assert.doesNotMatch(JSON.stringify(t.inputSchema), /\$ref|anyOf|oneOf|allOf|propertyNames|exclusiveM/); }
  assert.match(c.getInstructions(), /Never assume a city/);
  assert.equal((await c.listPrompts()).prompts.length, 2);
  assert.match((await c.getPrompt({ name: 'find_real_deals', arguments: { location: 'Osaka' } })).messages[0].content.text, /near Osaka/);
});
test('the whole bill decides', async () => {
  assert.match(await check(), /1\. REAL DEAL: Bowl Co on DoorDash, delivery: \$3\.50 less than the restaurant \(29%\)/);
  assert.match(await check({ fees: { service_fee: 4, delivery_fee: 3, driver_tip: 3 } }), /NOT A REAL DEAL.*\$5\.50 more/);
  assert.match(await check({ offers: [], fees: { service_fee: 0, delivery_fee: 0 } }), /COSTS MORE IN THE APP.*\$3\.00 more/);
  assert.match(await check({ fees: { service_fee: 2.5, delivery_fee: 2, driver_tip: 0 } }), /ABOUT THE SAME.*the same price both ways/);
  assert.match(await check({ trip_cost: 4, fees: { service_fee: 3, delivery_fee: 3, driver_tip: 0 } }), /SAVES THE TRIP.*\$1\.50 more/);
});
test('unknown numbers are asked for, never assumed', async () => {
  const noFees = await check({ fees: undefined });
  assert.match(noFees, /NOT SURE YET/); assert.match(noFees, /service fee and delivery fee from the checkout/); assert.match(noFees, /fees come to less than \$4\.50/);
  assert.match(await check({ fees: null, offers: null }), /COSTS MORE IN THE APP[\s\S]*Already dearer before/);
  assert.match(await check({ fees: { service_fee: 1, delivery_fee: null } }), /NOT SURE YET[\s\S]*The delivery fee from/);
  assert.match(await check({ fees: { service_fee: 1 }, offers: [{ type: 'percent_off', value: 50 }, { type: 'free_delivery' }] }), /REAL DEAL, BEFORE TIP/);
  const noStore = await check({ items: [{ name: 'Bowl', app_price: 15, store_price: null }] });
  assert.match(noStore, /NOT SURE YET/); assert.match(noStore, /more than \$8\.50 in the restaurant before tax/);
  assert.match(await check({ items: [{ name: 'Bowl', store_price: 12 }] }), /App price for Bowl, or the checkout total/);
  assert.match(await check({ items: [{ name: 'Bowl', store_price: 12 }], fees: { checkout_total: 9 } }), /REAL DEAL.*\$3\.00 less/);
});
test('in-store prices from a delivery app are refused, whatever the country', async () => {
  for (const s of ['https://www.ubereats.com/store/x', 'DoorDash menu', 'doordash.com', 'order.online/store/1', 'https://deliveroo.co.uk/menu', 'https://www.just-eat.co.uk', 'Zomato', 'seen on grub hub'])
    assert.match(await check({ store_price_source: s }), /NOT SURE YET[\s\S]*came from a delivery app/, s);
  for (const s of ['https://bowl.example/menu', 'photo of the menu board', 'the person called and asked', 'https://uberburger.example']) assert.match(await check({ store_price_source: s }), /1\. REAL DEAL: /, s);
  assert.match(await check({ store_price_source: undefined }), /REAL DEAL, IF THE IN-STORE PRICES ARE RIGHT/);
});
test('checkout total, tax and lumped fees', async () => {
  assert.match(await check({ fees: { checkout_total: 11.6 } }), /NOT SURE YET[\s\S]*tax rate/);
  assert.match(await check({ fees: { checkout_total: 11.6, tax_percent: 9 } }), /REAL DEAL.*\$1\.48 less/);
  assert.match(await check({ fees: { service_fee: 0, delivery_fee: 0, driver_tip: 0, tax: 3 } }), /other fees \$3\.00[\s\S]*taxes and fees together/);
  assert.match(await check({ fees: { service_fee: 0, delivery_fee: 0, driver_tip: 0, tax: 3, tax_percent: 10 } }), /other fees \$2\.25, tax \$0\.75/);
});
test('offers: limits, minimums, and buy one get one', async () => {
  assert.match(await check({ offers: [{ type: 'percent_off', value: 50, max_discount: 5 }] }), /offers -\$5\.00/);
  assert.match(await check({ offers: [{ type: 'amount_off', value: 10, minimum_order: 25 }] }), /needs \$10\.00 more food/);
  const two = { items: [{ name: 'Chicken Bowl', quantity: 2, app_price: 15, store_price: 12 }], offers: [{ type: 'buy_one_get_one', item: 'chicken bowl' }] };
  assert.match(await check(two), /offers -\$15\.00/);
  assert.match(await check({ ...two, items: [...two.items, { name: 'Tea', app_price: 3, store_price: 3 }], offers: [{ type: 'buy_one_get_one', item: 'Soup' }] }), /not counted: no item in this order is called “Soup”/);
});
test('any currency', async () => {
  assert.match(await check({}, { currency: 'gbp' }), /£3\.50 less/);
  assert.match(await check({ items: [{ name: 'Bowl', app_price: 1500, store_price: 1200 }], offers: [{ type: 'percent_off', value: 50 }], fees: { service_fee: 100, delivery_fee: 0, driver_tip: 0 } }, { currency: 'JPY' }), /¥350 less/);
  assert.match(await check({}, { currency: 'ZZZ' }), /3\.50 less/);
});
test('random orders: a real deal is always cheaper, and never has a gap in it', async () => {
  let seed = 7; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647, m = x => Math.round(rnd() * x * 100) / 100, maybe = f => (rnd() < 0.75 ? f() : undefined);
  let deals = 0;
  for (let k = 0; k < 60; k++) {
    const orders = Array.from({ length: 10 }, () => ({ app: 'Uber Eats', restaurant: 'R', mode: rnd() < 0.3 ? 'pickup' : 'delivery', items: Array.from({ length: 1 + Math.floor(rnd() * 3) }, (_, i) => ({ name: 'Dish ' + i, quantity: 1 + Math.floor(rnd() * 2), app_price: maybe(() => 5 + m(20)), store_price: maybe(() => 5 + m(18)) })),
      offers: maybe(() => [{ type: 'percent_off', value: Math.ceil(rnd() * 60), max_discount: maybe(() => m(20)) }]), fees: { service_fee: maybe(() => m(5)), delivery_fee: maybe(() => m(6)), tax_percent: maybe(() => m(10)), driver_tip: maybe(() => m(6)), checkout_total: rnd() < 0.2 ? 5 + m(40) : undefined }, ...src }));
    const { t } = await call('check_deals', { orders });
    for (const b of t.split('\n\n## ').slice(1)) {
      const app = /In the app: \*\*\$([\d,.]+)/.exec(b), shop = /In the restaurant: \*\*\$([\d,.]+)/.exec(b);
      if (/^\d+\. REAL DEAL/.test(b)) { deals++; assert.ok(Number(app[1]) < Number(shop[1]), b); assert.doesNotMatch(b, /NEEDED|not included,/); }
      if (/NEEDED/.test(b)) assert.match(b, /^\d+\. NOT SURE YET/);
      assert.doesNotMatch(b, /NaN|undefined|Infinity|null/);
    }
  }
  assert.ok(deals > 30, 'deals seen: ' + deals);
});
test('best order stays under the limit and says so when nothing wins', async () => {
  const menu = { app: 'Grubhub', restaurant: 'Noodle Bar', mode: 'pickup', items: [{ name: 'Ramen', app_price: 15, store_price: 14 }, { name: 'Gyoza', app_price: 8, store_price: 6 }, { name: 'Tea', app_price: 3 }], ...src };
  const a = await call('best_order', { ...menu, offers: [{ type: 'amount_off', value: 10, minimum_order: 25 }], fees: { tax_percent: 9 }, spend_up_to: 40 });
  assert.match(a.t, /REAL DEAL/); assert.match(a.t, /1 item was left out/); assert.ok(Number(/In the app: \*\*\$([\d.]+)/.exec(a.t)[1]) <= 40);
  assert.match((await call('best_order', menu)).t, /costs as much as the restaurant or more/);
  assert.match((await call('best_order', { ...menu, mode: 'delivery', offers: [{ type: 'amount_off', value: 10 }] })).t, /NOT SURE YET[\s\S]*service fee and delivery fee/);
  assert.ok((await call('best_order', { ...menu, items: [{ name: 'Tea', app_price: 3 }] })).bad);
});
test('a plan uses only real deals, once, and respects allergies', async () => {
  const deal = { ...bowl, servings: 1, items: [{ name: 'Bowl', app_price: 15, store_price: 12, calories: 700, protein_g: 40, fiber_g: 10, sodium_mg: 900 }] };
  const { t } = await call('make_meal_plan', { avoid: ['gluten', 'tree nuts'], budget: 90, start_date: '2027-02-27', deals: [deal, { ...deal, restaurant: 'Fake Deal Diner', offers: [] }, { ...deal, restaurant: 'Mystery Grill', fees: undefined }, { ...deal, restaurant: 'Pasta Bar', items: [{ ...deal.items[0], name: 'Pasta' }] }] });
  assert.match(t, /Saturday, Feb 27[\s\S]*Monday, Mar 1/);
  assert.match(t, /Left out Fake Deal Diner.*\$4\.00 more/); assert.match(t, /Left out Mystery Grill.*still needs the service fee/i); assert.match(t, /Left out Pasta Bar.*does not fit/); assert.doesNotMatch(t, /Left out Bowl Co/);
  const days = t.split('## Orders to place')[0];
  assert.equal(days.match(/Bowl Co/g).length, 1); assert.doesNotMatch(days, /bread|toast|Pasta|wrap|Oats|granola|Almond|Egg fried|Chicken, rice/i);
  assert.match(t, /ask the restaurant about ingredients/);
});
test('plan changes: swap one, keep the rest, rebuild healthier, and reject broken data', async () => {
  const first = (await call('make_meal_plan', { days: 3, meals: ['dinner', 'lunch'] })).t, plan = planOf(first), str = JSON.stringify(plan);
  assert.deepEqual(plan.meals, ['lunch', 'dinner']);
  let cur = str; const seen = new Set([plan.grid[1][1].split('@')[0]]);
  for (let i = 0; i < 4; i++) { const n = planOf((await call('change_meal_plan', { plan: cur, swap: [{ day: 2, meal: 'dinner' }] })).t); const id = n.grid[1][1].split('@')[0]; assert.ok(!seen.has(id)); seen.add(id); n.grid.forEach((r, d) => r.forEach((x, k) => { if (d !== 1 || k !== 1) assert.equal(x, plan.grid[d][k]); })); cur = JSON.stringify(n); }
  const vegan = (await call('change_meal_plan', { plan: str, diet: 'vegan', priority: 'healthy', keep: [{ day: 1, meal: 'lunch' }] })).t;
  assert.doesNotMatch(vegan.split('## Groceries')[0], /chicken|beef|turkey|salmon|tuna|yogurt|egg /i);
  const both = (await call('change_meal_plan', { plan: str, swap: [{ day: 1, meal: 'dinner' }], also_avoid: ['chicken', 'beef', 'beans', 'fish', 'egg'] })).t;
  const moves = both.split('## Notes')[1].match(/- Day \d+ (lunch|dinner):/g); assert.equal(new Set(moves).size, moves.length);
  for (const bad of ['{', 'null', '[]', '{"v":1}', str.replace('home-', 'evil-'), str.replace(/home-\d+/, 'home-99'), JSON.stringify({ ...plan, days: 4 }), JSON.stringify({ ...plan, cur: '<b>' })]) assert.ok((await call('change_meal_plan', { plan: bad, swap: [{ day: 1, meal: 'lunch' }] })).bad, bad.slice(0, 40));
  assert.ok((await call('change_meal_plan', { plan: str, swap: [{ day: 9, meal: 'lunch' }] })).bad);
  assert.ok((await call('change_meal_plan', { plan: str })).bad);
});
test('other currencies need local grocery prices, and own meals work alone', async () => {
  const a = await call('make_meal_plan', { currency: 'INR' }); assert.ok(a.bad); assert.match(a.t, /home_cost_scale/);
  assert.match((await call('make_meal_plan', { currency: 'EUR', home_cost_scale: 1.1, units: 'metric' })).t, /€[\s\S]*\d g/);
  const own = { name: 'Idli and sambar', meals: ['breakfast', 'dinner'], diet: 'vegan', cost_per_serving: 60, calories: 450, protein_g: 15, fiber_g: 9, sodium_mg: 700, ingredients: [{ name: 'Idli rice', quantity: 80, unit: 'g' }] };
  const b = (await call('make_meal_plan', { currency: 'INR', only_my_meals: true, home_meals: [own], days: 1, meals: ['breakfast', 'lunch'], units: 'metric' })).t;
  assert.match(b, /Plan for the day/); assert.match(b, /Breakfast: Idli and sambar/); assert.match(b, /Lunch: nothing fits/); assert.match(b, /₹/);
  assert.match((await call('make_meal_plan', { days: 1, meals: ['lunch'], only_my_meals: true })).t, /No meal fits/);
});
test('largest allowed plan is quick, and huge requests are refused', async () => {
  const t0 = performance.now(); const { t } = await call('make_meal_plan', { days: 14, people: 12, meals: ['breakfast', 'lunch', 'dinner', 'snack'] });
  assert.ok(performance.now() - t0 < 4000); assert.match(t, /Day 14/);
  const r = await handler.fetch(new Request('http://local/mcp', { method: 'POST', headers: { 'content-type': 'application/json', accept: 'application/json, text/event-stream' }, body: JSON.stringify({ jsonrpc: '2.0', id: 1, method: 'tools/call', params: { name: 'check_deals', arguments: { x: 'a'.repeat(300000) } } }) }));
  assert.equal(r.status, 413);
});
test('older assistants: the 2025 handshake still works', async () => {
  const post = body => handler.fetch(new Request('http://local/mcp', { method: 'POST', headers: { 'content-type': 'application/json', accept: 'application/json, text/event-stream', 'mcp-protocol-version': '2025-06-18' }, body: JSON.stringify(body) }));
  const read = async r => { const s = await r.text(); return JSON.parse(s.startsWith('{') ? s : /data: (\{.*\})/.exec(s)[1]); };
  for (const v of ['2025-03-26', '2025-06-18', '2025-11-25']) assert.equal((await read(await post({ jsonrpc: '2.0', id: 1, method: 'initialize', params: { protocolVersion: v, capabilities: {}, clientInfo: { name: 'old', version: '1' } } }))).result.protocolVersion, v);
  assert.equal((await read(await post({ jsonrpc: '2.0', id: 2, method: 'tools/list', params: {} }))).result.tools.length, 5);
  assert.match((await read(await post({ jsonrpc: '2.0', id: 3, method: 'tools/call', params: { name: 'check_deals', arguments: { orders: [bowl] } } }))).result.content[0].text, /REAL DEAL/);
});
test('guide: use connectors directly, let the person choose the rest, dig deep', async () => {
  const a = (await call('how_to_find_deals', {})).t; assert.match(a, /Where they are/); assert.match(a, /Only do it if they say yes/); assert.match(a, /How to look at Uber Eats, DoorDash and Grubhub/); assert.match(a, /dd-cli/); assert.match(a, /may break the app’s terms/);
  const known = { goal: 'meal_plan', location: 'Lagos', people: 2, avoid: 'none', budget: 50, when: 'next week', repeat: 'weekly' };
  const b = (await call('how_to_find_deals', { ...known, connected_apps: ['uber-eats', 'DoorDash MCP', 'grubhub'] })).t;
  assert.match(b, /You have what you need/); assert.match(b, /use these connectors’ own tools directly/); assert.doesNotMatch(b, /Servers they can add/); assert.match(b, /search near Lagos/); assert.match(b, /They want this weekly/); assert.match(b, /about 10 restaurants/);
  const w = (await call('how_to_find_deals', { ...known, connected_apps: ['Uber Eats'], other_access: 'browser' })).t;
  assert.match(w, /You have what you need/); assert.match(w, /DoorDash and Grubhub: use the browser or computer control/); assert.match(w, /Never ask for or type a password/); assert.match(w, /stop before the button that places the order/);
  assert.match((await call('how_to_find_deals', { ...known, depth: 'quick', other_access: 'skip' })).t, /quick look[\s\S]*three to five/);
});
test('a long list keeps winners in full and losers short', async () => {
  const { t } = await call('check_deals', { orders: [...Array.from({ length: 15 }, (_, i) => ({ ...bowl, restaurant: 'Loser ' + i, offers: [] })), ...Array.from({ length: 5 }, (_, i) => ({ ...bowl, restaurant: 'Winner ' + i }))] });
  assert.match(t, /^5 of 20 orders are a real deal/); assert.match(t, /6\. COSTS MORE IN THE APP: Loser 0.*\n- App \$16\.00, restaurant \$12\.00\n/); assert.ok(t.length < 6000, String(t.length));
});
const good = { ...bowl, servings: 1, can_reorder: true, items: [{ name: 'Bowl', app_price: 15, store_price: 12, calories: 700, protein_g: 40, fiber_g: 10, sodium_mg: 900 }] };
const dayOf = (t, n) => t.split('### ')[n].split('\n## ')[0];
test('takeout lands on busy days, skipped meals stay empty', async () => {
  const deals = ['A', 'B', 'C'].map(x => ({ ...good, restaurant: 'Place ' + x, meals: ['dinner'] }));
  const { t } = await call('make_meal_plan', { deals, takeout_meals: 3, day_notes: [{ day: 2, takeout: true }, { day: 4, takeout: true }, { day: 5, takeout: true }, { day: 6, skip: ['dinner'], takeout: false }] });
  assert.deepEqual([1, 2, 3, 4, 5, 6, 7].filter(n => /Place/.test(dayOf(t, n))), [2, 4, 5], t);
  assert.match(dayOf(t, 6), /Dinner: eating somewhere else/); assert.equal(t.match(/eating somewhere else/g).length, 1);
  const p = JSON.stringify(planOf(t));
  const moved = (await call('change_meal_plan', { plan: p, day_notes: [{ day: 2, takeout: false }, { day: 1, takeout: true }] })).t;
  assert.deepEqual([1, 2, 3, 4, 5, 6, 7].filter(n => /Place/.test(dayOf(moved, n))), [1, 4, 5], moved); assert.match(dayOf(moved, 6), /eating somewhere else/);
  const sw = (await call('change_meal_plan', { plan: p, swap: [{ day: 1, meal: 'lunch' }] })).t; assert.match(dayOf(sw, 6), /eating somewhere else/);
  assert.ok((await call('make_meal_plan', { days: 1, meals: ['dinner'], day_notes: [{ day: 1, skip: ['dinner'] }] })).bad);
});
test('health targets: training days, salt and fiber', async () => {
  const kcal = t => [1, 2, 3, 4].map(n => Number(/about (\d+) kcal/.exec(dayOf(t, n))[1]));
  const k = kcal((await call('make_meal_plan', { days: 4, calories: 2000, day_notes: [{ day: 3, calories: 2900 }] })).t);
  assert.ok(k[2] > 2400 && k[2] - Math.max(k[0], k[1], k[3]) > 300, String(k));
  const avg = t => Number(/Average per person per day.*?(\d+) mg sodium/.exec(t)[1]);
  const plain = (await call('make_meal_plan', { days: 4 })).t, low = (await call('make_meal_plan', { days: 4, sodium_mg: 1300 })).t;
  assert.ok(avg(low) < avg(plain) && avg(low) < 1450, `${avg(low)} ${avg(plain)}`);
  assert.match((await call('make_meal_plan', { days: 1, meals: ['dinner'], only_my_meals: true, sodium_mg: 1500, home_meals: [{ name: 'Ramen', meals: ['dinner'], cost_per_serving: 2, calories: 700, protein_g: 20, fiber_g: 3, sodium_mg: 2400 }] })).t, /Over the sodium limit of 1500 mg a day on every day/);
});
test('pickup orders keep every fee that is given, and say when one is not', async () => {
  const p = fees => check({ mode: 'pickup', fees: { tax_percent: 0, ...fees } });
  assert.match(await p({ service_fee: 1.5 }), /1\. REAL DEAL: .*\$3\.00 less[\s\S]*service \$1\.50/);
  assert.match(await p({ service_fee: 1.5, small_order_fee: 2, other_fees: 0.5 }), /ABOUT THE SAME|\$0\.50 less/);
  assert.match(await p({ service_fee_percent: 20 }), /service \$3\.00/);
  assert.match(await p({}), /REAL DEAL, IF PICKUP HAS NO SERVICE FEE[\s\S]*only if fees are under \$4\.50/);
  assert.match(await p({ service_fee: 0, driver_tip: 4 }), /REAL DEAL: [\s\S]*driver tip you gave were not counted/);
});
test('every number given is in the total: 600 random orders added up separately', async () => {
  let seed = 11; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647, m = x => Math.round(rnd() * x * 100) / 100, r2 = n => Math.round((n + 1e-9) * 100) / 100;
  for (let k = 0; k < 100; k++) {
    const orders = Array.from({ length: 6 }, (_, i) => ({ app: 'DoorDash', restaurant: `Place ${i}x`, mode: rnd() < 0.5 ? 'pickup' : 'delivery', ...src,
      items: Array.from({ length: 1 + Math.floor(rnd() * 3) }, (_, j) => ({ name: 'Dish ' + j, quantity: 1 + Math.floor(rnd() * 3), app_price: 5 + m(20), store_price: 5 + m(18) })),
      offers: [{ type: 'percent_off', value: Math.ceil(rnd() * 60), max_discount: 1 + m(20), minimum_order: m(40) }], store_tip: rnd() < 0.3 ? m(3) : 0,
      fees: { service_fee: m(5), delivery_fee: m(6), small_order_fee: rnd() < 0.3 ? m(3) : 0, other_fees: rnd() < 0.3 ? m(2) : 0, tax_percent: m(12), driver_tip: m(6) } }));
    const { t } = await call('check_deals', { orders });
    for (const o of orders) {
      const f = o.fees, [p] = o.offers, sum = key => r2(o.items.reduce((s, i) => s + i.quantity * i[key], 0)), list = sum('app_price'), shop = sum('store_price');
      const food = r2(list - (list >= p.minimum_order ? r2(Math.min(list * p.value / 100, p.max_discount)) : 0));
      const app = food + r2(food * f.tax_percent / 100) + f.service_fee + f.small_order_fee + f.other_fees + (o.mode === 'pickup' ? 0 : f.delivery_fee + f.driver_tip), store = shop + r2(shop * f.tax_percent / 100) + o.store_tip;
      const b = t.split('\n\n## ').find(x => x.includes(o.restaurant)), got = [/In the app: \*\*\$([\d,.]+)/, /In the restaurant: \*\*\$([\d,.]+)/].map(re => Number(re.exec(b)[1].replace(',', '')));
      assert.ok(Math.abs(got[0] - app) < 0.021 && Math.abs(got[1] - store) < 0.021, `${b}\nwant ${app} and ${store}\n${JSON.stringify(o)}`);
    }
  }
});
test('a misspelled field is refused, not dropped', async () => {
  for (const o of [{ offers: [{ type: 'percent_off', value: 50, cap: 5 }] }, { fees: { service: 4 } }, { items: [{ name: 'Bowl', price: 15, store_price: 12 }] }]) {
    const bad = await call('check_deals', { orders: [{ ...bowl, ...o }] }).catch(e => ({ bad: true, t: e.message }));
    assert.ok(bad.bad); assert.match(bad.t, /is not a field here/);
  }
});
test('the connector serves every skill, complete and unchanged', async () => {
  const { skills: listed, invalid = [] } = await new SkillsClient(c).list(); assert.equal(invalid.length, 0);
  assert.deepEqual(listed.map(x => x.frontmatter.name).sort(), ['check-food-deal', 'find-real-food-deals', 'food-deal-routine', 'healthy-food-deals', 'meal-plan-from-deals']);
  for (const x of listed) {
    const r = (await c.readResource({ uri: x.uri })).contents[0].text, name = x.frontmatter.name;
    const own = s => s.replace(/## Use the calculator[\s\S]*?\n(?=## )/, ''); // the connector does the math itself, so that part differs
    assert.equal(own(r), own(readFileSync(new URL(`../../plugin/skills/${name}/SKILL.md`, import.meta.url), 'utf8')));
    assert.match(r, /## Use the calculator\n\nDo the price math with this connector/); assert.doesNotMatch(r, /deals\.js/);
    const have = x.resources.map(f => f.uri.slice(`skill://${name}/`.length));
    for (const [, ref] of r.matchAll(/`(references\/[\w-]+\.md)`/g)) assert.ok(have.includes(ref), `${name} points to ${ref}`);
    for (const h of have.filter(h => h !== 'SKILL.md')) assert.ok(r.includes(h), `${name} never mentions ${h}`);
    assert.ok(x.frontmatter.description.length < 1024); assert.doesNotMatch(r, /<!--/);
  }
});
test('the script inside the skills gives the same answers without the connector', async () => {
  const run = (args, inp) => spawnSync(process.execPath, [fileURLToPath(new URL('../../plugin/skills/check-food-deal/scripts/deals.js', import.meta.url)), ...args], { input: inp && JSON.stringify(inp), encoding: 'utf8' });
  const orders = { orders: [bowl, { ...bowl, fees: null }] };
  assert.equal(run(['check_deals'], orders).stdout.trim(), (await call('check_deals', orders)).t.trim());
  assert.match(run(['make_meal_plan'], { days: 1 }).stdout, /Plan for the day/);
  const bad = run(['check_deals'], { orders: [{ app: 'X' }] }); assert.equal(bad.status, 1); assert.match(bad.stderr, /orders\.0\.restaurant/);
  assert.match(run([]).stderr, /check_deals/); assert.ok(JSON.parse(run(['check_deals', '--inputs']).stdout).properties.orders);
});
test.after(() => c.close());
