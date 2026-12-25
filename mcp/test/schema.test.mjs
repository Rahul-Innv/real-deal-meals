// The skill script checks inputs with src/tiny-schema.mjs. The connector uses zod. Both must agree.
import test from 'node:test';
import assert from 'node:assert/strict';
import { fileURLToPath } from 'node:url';
import { build } from 'esbuild';
import * as z from 'zod';
import * as tiny from '../../src/tiny-schema.mjs';
import { TOOLS, known } from '../tools.mjs';

const here = p => fileURLToPath(new URL(p, import.meta.url));
const { outputFiles: [f] } = await build({ entryPoints: [here('../tools.mjs')], bundle: true, write: false, format: 'esm', platform: 'node', alias: { zod: here('../../src/tiny-schema.mjs') } });
const small = await import('data:text/javascript;base64,' + Buffer.from(f.contents).toString('base64'));

const item = { quantity: 2, name: 'Pad thai', app_price: 14.69, store_price: 13.99, calories: 700 };
const deal = { app: 'Uber Eats', restaurant: 'Thai Kitchen', mode: 'pickup', items: [item], offers: [{ type: 'percent_off', value: 20, minimum_order: 20 }], fees: { tax_percent: 8.25, service_fee: 1 }, same_location: true, store_price_source: 'their site' };
const home = { name: 'Dal and rice', meals: ['dinner'], cost_per_serving: 2, calories: 500, protein_g: 20, fiber_g: 12, sodium_mg: 400, ingredients: [{ name: 'lentils', quantity: 90, unit: 'g' }] };
const START = {
  how_to_find_deals: { goal: 'meal_plan', location: 'Austin', people: 2, connected_apps: ['DoorDash'], depth: 'quick' },
  check_deals: { orders: [deal, { ...deal, app: 'Grubhub' }], currency: 'usd' },
  best_order: { ...deal, spend_up_to: 30, max_of_each: 2 },
  make_meal_plan: { days: 3, people: 2, budget: 90, diet: 'vegan', avoid: ['peanut'], deals: [{ ...deal, servings: 2, meals: ['lunch'] }], home_meals: [home], start_date: '2026-12-25', day_notes: [{ day: 1, takeout: true, skip: ['lunch'] }] },
  change_meal_plan: { plan: '{"v":1}', swap: [{ day: 1, meal: 'dinner' }], also_avoid: ['egg'], priority: 'cheap', add_home_meals: [home] },
};
const ODD = [null, '', 'x', 'x'.repeat(500), 'pickup', 'EUR', '2026-13-01', -1, 0, 1, 1.5, 7, 90, 1e6, 2 ** 60, true, false, [], {}, ['dinner'], [1], [null], [{}], Array(70).fill('a')];

let seed = 7; const pick = n => { seed = (seed * 1103515245 + 12345) % 2147483648; return Math.floor(seed / 65536) % n; };
const spots = (v, at = []) => (v && typeof v === 'object' ? Object.entries(v).flatMap(([k, x]) => [[...at, k], ...spots(x, [...at, k])]) : []);
const change = v => {
  const out = structuredClone(v), all = spots(out), path = [...all[pick(all.length)]], last = path.pop(), into = path.reduce((o, k) => o[k], out);
  if (pick(5) === 0) delete into[last]; else if (pick(8) === 0 && !Array.isArray(into)) into.surprise = 1; else into[last] = structuredClone(ODD[pick(ODD.length)]);
  return JSON.parse(JSON.stringify(out)); // inputs always arrive as JSON
};

for (const [i, t] of TOOLS.entries()) test(`${t.name}: the small checker agrees with zod`, () => {
  const big = z.object(t.shape), mine = tiny.object(small.TOOLS[i].shape);
  assert.deepEqual(tiny.toJSONSchema(mine), JSON.parse(JSON.stringify(z.toJSONSchema(big, { io: 'input' }))));
  assert.ok(mine.safeParse(START[t.name]).success, 'the starting example is valid');
  let refused = 0;
  for (let n = 0; n < 1500; n++) {
    let v = change(START[t.name]); if (pick(3) === 0) v = change(v);
    for (const x of [v, known(v)]) {
      const a = big.safeParse(x), b = mine.safeParse(x), say = JSON.stringify(x)?.slice(0, 600);
      assert.equal(b.success, a.success, say);
      if (a.success) assert.deepEqual(b.data, a.data, say);
      else { refused++; assert.deepEqual([...new Set(b.error.issues.map(e => e.path.join('.')))].sort(), [...new Set(a.error.issues.map(e => e.path.join('.')))].sort(), say); }
    }
  }
  assert.ok(refused > 300, `only ${refused} bad inputs were tried`);
});
