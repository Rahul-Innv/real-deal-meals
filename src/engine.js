// Real deal meals: all the arithmetic, with no page code.
// An order is a deal only when the whole app bill is lower than the whole bill
// for the same food bought in the restaurant.
(() => {
  const cents = n => Math.round((n + Number.EPSILON) * 100) / 100 + 0; // + 0 turns -0 into 0
  const has = v => v !== null && v !== undefined && v !== '' && Number.isFinite(Number(v));
  const num = v => (has(v) ? Number(v) : 0);
  const pos = v => Math.max(0, num(v));

  const blank = () => ({
    app: 'Uber Eats', mode: 'delivery', store: '', place: '',
    items: [], promos: [],
    fees: { servicePct: '', delivery: '', small: '', other: '' },
    tax: '', tip: '', total: '', giftPct: '', credit: '', storeTip: '', trip: '',
  });

  // ---- one order, both ways ----
  function calc(o) {
    const fees = o.fees || {};
    const pickup = o.mode === 'pickup';
    const lines = (o.items || []).filter(i => pos(i.qty) > 0);
    const list = cents(lines.reduce((s, i) => s + pos(i.qty) * pos(i.app), 0));
    const taxRate = pos(o.tax) / 100;

    let off = 0, freeDelivery = false;
    const applied = [], unmet = [];
    const rank = { bogo: 0, percent: 1, amount: 2, delivery: 3 };
    const promos = (o.promos || []).map((p, i) => ({ p, i })).sort((a, b) => (rank[a.p.type] - rank[b.p.type]) || a.i - b.i);
    for (const { p } of promos) {
      const min = pos(p.min);
      if (p.type === 'bogo') {
        const it = lines.find(x => x.id === p.item);
        const free = it ? Math.floor(pos(it.qty) / 2) : 0;
        if (!free) { unmet.push({ promo: p, why: 'second', item: p.item }); continue; }
        const v = cents(Math.min(free * pos(it.app), list - off));
        off += v; applied.push({ promo: p, amount: v });
        continue;
      }
      if (list + 1e-9 < min) { unmet.push({ promo: p, why: 'min', need: cents(min - list) }); continue; }
      if (p.type === 'delivery') { if (!pickup) { freeDelivery = true; applied.push({ promo: p, amount: 0 }); } continue; }
      let v = p.type === 'percent' ? (list - off) * Math.min(100, pos(p.value)) / 100 : pos(p.value);
      if (p.type === 'percent' && pos(p.cap)) v = Math.min(v, pos(p.cap));
      v = cents(Math.min(v, list - off));
      if (v > 0) { off += v; applied.push({ promo: p, amount: v }); }
    }

    const food = cents(list - off);
    // Pickup has no delivery fee or driver tip. Some apps still charge the other fees, so those always count.
    const service = cents(list * pos(fees.servicePct) / 100);
    const delivery = pickup || freeDelivery ? 0 : pos(fees.delivery);
    const small = pos(fees.small);
    const other = pos(fees.other);
    const tax = cents(food * taxRate);
    const tip = pickup ? 0 : pos(o.tip);
    const added = food + service + delivery + small + other + tax + tip;
    // The number on the checkout screen wins over anything added up here.
    const useTotal = has(o.total) && num(o.total) > 0;
    const gap = useTotal ? num(o.total) - added : 0;
    const before = added + gap;
    const gift = cents(before * Math.min(100, pos(o.giftPct)) / 100);
    const credit = Math.min(pos(o.credit), before - gift);
    const total = before - gift - credit;

    const known = lines.filter(i => has(i.store));
    const missing = lines.filter(i => !has(i.store));
    const noApp = useTotal ? [] : lines.filter(i => !has(i.app));
    const storeFood = cents(known.reduce((s, i) => s + pos(i.qty) * pos(i.store), 0));
    const storeTax = cents(storeFood * taxRate);
    const storeTotal = storeFood + storeTax + pos(o.storeTip);
    const diff = storeTotal - total;

    // What the unpriced dishes would have to cost in the restaurant for this to break even.
    const needStore = missing.length ? Math.max(0, (total - pos(o.storeTip)) / (1 + taxRate) - storeFood) : 0;
    const listKnown = known.reduce((s, i) => s + pos(i.qty) * pos(i.app), 0);

    const even = Math.max(0.5, storeTotal * 0.02);
    let verdict;
    if (!lines.length) verdict = 'empty';
    else if (noApp.length) verdict = 'needApp';
    else if (missing.length) verdict = 'needStore';
    else if (diff >= even) verdict = 'deal';
    else if (diff > -even) verdict = 'even';
    else if (pos(o.trip) && -diff <= pos(o.trip)) verdict = 'trip';
    else if (off > 0 || freeDelivery) verdict = 'fake';
    else verdict = 'over';

    const c = cents;
    return {
      verdict, lines, missing, noApp, applied: applied.map(a => ({ ...a, amount: c(a.amount) })), unmet,
      app: { list: c(list), off: c(off), service: c(service), delivery: c(delivery), small: c(small), other: c(other), tax: c(tax), tip: c(tip), gap: c(gap), gift: c(gift), credit: c(credit), total: c(total) },
      store: { food: c(storeFood), tax: c(storeTax), tip: c(pos(o.storeTip)), total: c(storeTotal) },
      diff: c(diff), needStore: c(needStore),
      claimed: list ? off / list : 0,
      real: storeTotal ? diff / storeTotal : 0,
      markup: storeFood && listKnown ? listKnown / storeFood - 1 : null,
      extraOff: diff < 0 ? c(-diff / (1 + taxRate)) : 0,
    };
  }

  // ---- what would change the answer ----
  const clone = o => JSON.parse(JSON.stringify(o));
  function loosen(o) { // drop the typed checkout total but keep what it told us
    const r = calc(o), n = clone(o);
    if (r.app.gap > 0) n.fees.other = cents(num(n.fees.other) + r.app.gap);
    if (r.app.gap < 0) n.promos.push({ id: 'gap', type: 'amount', value: cents(-r.app.gap / (1 + pos(o.tax) / 100)) });
    n.total = '';
    return n;
  }
  // The same order collected in person, before anyone has looked at its fees.
  const asPickup = o => { const n = clone(o); n.mode = 'pickup'; n.total = ''; n.fees = { ...n.fees, servicePct: '', small: '' }; return n; };
  function tweaks(o) {
    const base = calc(o);
    if (!base.lines.length || base.missing.length || base.noApp.length) return [];
    const src = loosen(o), out = [];
    const add = (kind, label, n) => {
      const r = calc(n), gain = cents(r.diff - base.diff);
      if (gain >= 0.25 && (r.diff >= 0 || gain >= 0.3 * -base.diff)) out.push({ kind, label, order: n, diff: r.diff, gain, verdict: r.verdict, total: r.app.total });
    };
    if (o.mode !== 'pickup') add('pickup', 'Pick it up yourself', asPickup(o));
    for (const u of base.unmet) {
      if (u.why === 'second') {
        const n = clone(src), it = n.items.find(x => x.id === u.item);
        if (it && has(it.store) && has(it.app)) { it.qty = 2; add('bogo', `Get two ${it.name || 'of it'} to use the buy one, get one`, n); }
      } else {
        let best = null;
        for (const it of src.items) {
          if (!has(it.app) || !has(it.store) || num(it.app) <= 0) continue;
          const k = Math.ceil(u.need / num(it.app) - 1e-9);
          if (k > 3) continue;
          const n = clone(src); const t = n.items.find(x => x.id === it.id); t.qty = pos(t.qty) + k;
          const d = calc(n).diff;
          if (!best || d > best.d) best = { d, n, label: `Add ${k > 1 ? k + ' × ' : ''}${it.name || 'one more item'} to reach the $${pos(u.promo.min)} minimum` };
        }
        if (best) add('min', best.label, best.n);
      }
    }
    if (base.lines.length > 1) {
      let best = null;
      for (const l of base.lines) {
        const n = clone(src); n.items.find(x => x.id === l.id).qty = 0;
        const r = calc(n);
        if (!best || r.diff > best.d) best = { d: r.diff, n, label: `Leave out ${l.name || 'one item'}, buy it elsewhere` };
      }
      if (best) add('drop', best.label, best.n);
    }
    const dbl = clone(src);
    dbl.items.forEach(i => { i.qty = pos(i.qty) * 2; });
    add('double', 'Order double and eat it twice', dbl);
    return out.sort((a, b) => b.diff - a.diff);
  }

  // ---- best order from a whole menu ----
  function bestCart(o, spend = 40, maxQty = 3) {
    const pool = (o.items || []).filter(i => has(i.app) && has(i.store) && num(i.app) > 0 && num(i.store) > 0)
      .sort((a, b) => num(a.app) / num(a.store) - num(b.app) / num(b.store)).slice(0, 24);
    if (!pool.length) return null;
    const base = { ...clone(o), total: '' };
    let best = null, tried = 0;
    const test = pick => {
      if (pick.reduce((s, [i, q]) => s + q * num(i.app), 0) > spend * 3) return;
      const n = { ...base, items: pick.map(([i, q]) => ({ ...i, qty: q })) };
      const r = calc(n); tried++;
      if (r.app.total > spend || r.app.total <= 0) return;
      if (!best || r.diff > best.r.diff + 0.004 || (Math.abs(r.diff - best.r.diff) <= 0.004 && r.app.total < best.r.app.total)) best = { r, pick };
    };
    for (let a = 0; a < pool.length; a++) for (let qa = 1; qa <= maxQty; qa++) {
      test([[pool[a], qa]]);
      for (let b = a + 1; b < pool.length; b++) for (let qb = 1; qb <= maxQty; qb++) {
        test([[pool[a], qa], [pool[b], qb]]);
        for (let c = b + 1; c < pool.length; c++) test([[pool[a], qa], [pool[b], qb], [pool[c], 1]]);
      }
    }
    if (!best) return { found: false, tried };
    const q = new Map(best.pick.map(([i, k]) => [i.id, k]));
    const order = { ...base, items: clone(o.items).map(i => ({ ...i, qty: q.get(i.id) || 0 })) };
    return { found: true, tried, order, result: calc(order) };
  }

  // Discount needed on a given restaurant bill, at a given menu markup, with these fees.
  function discountNeeded(o, storeFood, markup, mode) {
    const n = { ...blank(), ...(mode === 'pickup' && o.mode !== 'pickup' ? asPickup(o) : clone(o)), mode, promos: [], total: '', giftPct: '', credit: '',
      items: [{ id: 'x', name: 'x', qty: 1, app: storeFood * (1 + markup), store: storeFood }] };
    return calc(n).extraOff;
  }

  // ---- food quality, 0 to 100 ----
  // Yardsticks: 14 g fiber per 1,000 kcal, 2,300 mg sodium per 2,000 kcal, 25% of energy from protein.
  function health(m) {
    const k = num(m.kcal);
    if (!k) return null;
    const p = Math.min(1, (num(m.protein) * 4 / k) / 0.25);
    const f = Math.min(1, (num(m.fiber) / k * 1000) / 14);
    const s = Math.min(1, Math.max(0, 1 - ((num(m.sodium) / k) / 1.15 - 1) / 1.5));
    return Math.round(100 * (0.35 * p + 0.35 * f + 0.3 * s));
  }

  // ---- weekly plan ----
  const DIET = { any: 0, pescatarian: 1, vegetarian: 2, vegan: 3 };
  // What a person's word for something to avoid also covers. Too broad beats too narrow here.
  const GLUTEN = ['gluten', 'wheat', 'soy sauce', 'pasta', 'noodle', 'bread', 'flour', 'barley', 'seitan', 'couscous', 'breaded', 'bun '];
  const DAIRY = ['dairy', 'milk', 'cheese', 'cheddar', 'yogurt', 'ghee', 'cream', 'paneer', 'queso', 'mozzarella', 'parmesan', 'whey'];
  const NUTS = ['nuts', 'nut ', 'almond', 'cashew', 'walnut', 'pecan', 'pistachio', 'hazelnut', 'macadamia', 'praline', 'pesto'];
  const SHELL = ['shellfish', 'shrimp', 'prawn', 'crab', 'lobster', 'clam', 'mussel', 'oyster', 'scallop', 'crawfish', 'squid', 'calamari'];
  const FISH = ['fish', 'tuna', 'salmon', 'cod ', 'anchov', 'tilapia', 'halibut', 'sardine', 'poke '];
  const PORK = ['pork', 'bacon', ' ham ', 'sausage', 'pepperoni', 'prosciutto', 'chorizo', 'carnitas', 'salami'];
  const RED = ['beef', 'steak', 'lamb', 'burger', 'brisket', 'meatball', ...PORK];
  const ALSO = {
    gluten: GLUTEN, wheat: GLUTEN, celiac: GLUTEN, coeliac: GLUTEN, dairy: DAIRY, milk: DAIRY, lactose: DAIRY,
    nut: NUTS, 'tree nut': NUTS, peanut: ['peanut', 'satay'], shellfish: SHELL, crustacean: SHELL, fish: FISH, seafood: [...FISH, ...SHELL],
    soy: ['soy', 'tofu', 'edamame', 'tempeh', 'miso', 'teriyaki'], soya: ['soy', 'tofu', 'edamame', 'tempeh', 'miso', 'teriyaki'],
    egg: ['egg', 'mayo', 'aioli'], sesame: ['sesame', 'tahini', 'hummus'], pork: PORK, 'red meat': RED,
    meat: [...RED, 'meat', 'chicken', 'turkey', 'duck'], poultry: ['chicken', 'turkey', 'duck'],
  };
  const plain = t => ' ' + String(t || '').toLowerCase().replace(/[^\p{L}\p{N}]+/gu, ' ').trim() + ' ';
  const avoidWords = t => (Array.isArray(t) ? t : String(t || '').split(/[,;\n]+/)).map(w => plain(w).trim().replace(/^(no|any|all) /, '').replace(/ (free|allergy|products?)$/, '')).filter(Boolean);
  function avoidTerms(w) {
    const one = w.length > 3 && w.endsWith('s') && !w.endsWith('ss') ? w.slice(0, -1) : w;
    return [w, one, ...(ALSO[w] || ALSO[one] || [])];
  }
  const mealText = m => plain([m.name, ...(m.ing || []).map(x => x[0]), ...(m.contains || [])].join(' '));
  const hits = (m, w) => { const hay = mealText(m); return avoidTerms(w).some(t => hay.includes(t)); };
  function allowed(m, prefs) {
    if ((DIET[prefs.diet] || 0) > (DIET[m.diet] || 0)) return false;
    return !avoidWords(prefs.avoid).some(w => hits(m, w));
  }
  function rng(seed) { let a = seed >>> 0; return () => { a = (a + 0x6D2B79F5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
  const SHARE = { breakfast: 0.25, lunch: 0.33, dinner: 0.36, snack: 0.12 };

  function stats(grid, pool, prefs) {
    const by = pool instanceof Map ? pool : new Map(pool.map(m => [m.id, m]));
    const people = Math.max(1, num(prefs.people) || 1);
    const days = [], uses = new Map(), note = d => (prefs.notes || {})[d] || {};
    let home = 0, meals = 0, guessed = 0;
    grid.forEach((row, d) => {
      const t = { kcal: 0, protein: 0, fiber: 0, sodium: 0, cost: 0 };
      for (const slot in row) {
        const c = row[slot], m = c && by.get(c.id);
        if (!m) continue;
        const x = c.x || 1; meals++;
        if (has(m.kcal)) { t.kcal += m.kcal * x; t.protein += num(m.protein) * x; t.fiber += num(m.fiber) * x; t.sodium += num(m.sodium) * x; }
        else { t.kcal += (num(note(d).kcal) || num(prefs.kcal) || 2000) * SHARE[slot]; guessed++; }
        t.cost += m.cost * x * people;
        if (m.kind === 'order') { if (!uses.has(m.id)) uses.set(m.id, []); uses.get(m.id).push(d); }
        else home += m.cost * x * people;
      }
      days.push(t);
    });
    let ordered = 0, spare = 0, stale = 0, orderMeals = 0, again = 0;
    const orders = [];
    for (const [id, ds] of uses) {
      const m = by.get(id), per = Math.max(1, Math.round(num(m.servings) || 1));
      orderMeals += ds.length;
      if (m.once) again += Math.max(0, Math.ceil(ds.length * people / per) - 1);
      const need = ds.sort((a, b) => a - b).flatMap(d => Array(people).fill(d));
      for (let i = 0; i < need.length; i += per) {
        const part = need.slice(i, i + per);
        ordered += m.cost * per; spare += per - part.length;
        stale += Math.max(0, part[part.length - 1] - part[0] - 3);
        orders.push({ id, day: part[0], eats: part.length, servings: per, cost: cents(m.cost * per) });
      }
    }
    return { days, home: cents(home), ordered: cents(ordered), total: cents(home + ordered), meals, orderMeals, spare, stale, again, guessed, orders: orders.sort((a, b) => a.day - b.day) };
  }

  const skips = (prefs, d, k) => ((prefs.notes || {})[d]?.skip || []).includes(k);
  // What one person should get on day d from the meals this plan covers. 0 means no target.
  function target(prefs, slots, d) {
    const n = (prefs.notes || {})[d] || {}, part = Math.min(1, slots.filter(k => !skips(prefs, d, k)).reduce((a, x) => a + SHARE[x], 0));
    return { part, kT: (num(n.kcal) || num(prefs.kcal) || 2000) * part, pT: (num(n.protein) || num(prefs.protein)) * part, sT: num(prefs.sodium) * part, fT: num(prefs.fiber) * part };
  }

  function score(grid, by, prefs, slots) {
    const s = stats(grid, by, prefs), lean = { cheap: [3, 0.8], balanced: [1.4, 1.6], healthy: [0.5, 3.2] }[prefs.lean] || [1.4, 1.6];
    const notes = prefs.notes || {};
    let bad = 0;
    s.days.forEach((d, i) => {
      const { kT, pT, sT, fT } = target(prefs, slots, i);
      if (!kT) return; // every meal that day is somewhere else
      bad += 2.4 * Math.abs(d.kcal - kT) / kT;
      if (pT) bad += 1.6 * Math.max(0, pT - d.protein) / pT;
      bad += sT ? 3 * Math.max(0, d.sodium - sT) / sT : 0.8 * Math.max(0, d.sodium - 2300) / 2300;
      bad += fT ? 1.4 * Math.max(0, fT - d.fiber) / fT : 0.7 * Math.max(0, 14 * d.kcal / 1000 - d.fiber) / 28;
    });
    bad /= s.days.length || 1;
    let rep = 0; const n = new Map();
    grid.forEach((row, d) => { for (const k of slots) { const c = row[k]; if (!c) { if (!skips(prefs, d, k)) rep += 5; continue; } n.set(c.id, (n.get(c.id) || 0) + 1); if (d && grid[d - 1][k] && grid[d - 1][k].id === c.id) rep += 0.5; } });
    for (const [id, k] of n) { const m = by.get(id); const free = m && m.kind === 'order' ? 9 : 2; if (k > free) rep += 0.45 * (k - free); if (m && m.like) rep -= Math.min(k, 3); }
    grid.forEach(row => { const ids = slots.map(k => row[k] && row[k].id).filter(Boolean); if (new Set(ids).size < ids.length) rep += 1.5; });
    const perMeal = s.total / Math.max(1, s.meals * Math.max(1, num(prefs.people) || 1));
    let e = lean[0] * perMeal / 4 + lean[1] * bad * 2 + rep * 0.22;
    if (num(prefs.budget)) e += 14 * Math.max(0, s.total - prefs.budget) / prefs.budget;
    // Takeout goes on the evenings the person asked for, and stays off the ones they did not want.
    const wanted = Object.values(notes).some(n => n.takeout === true);
    if (wanted || Object.values(notes).some(n => n.takeout === false)) grid.forEach((row, d) => {
      const t = slots.filter(k => row[k] && by.get(row[k].id)?.kind === 'order').length, w = (notes[d] || {}).takeout;
      if (w === false) e += 2.5 * t; else if (w === true) e += t ? 0 : 1.2; else if (wanted) e += 1.2 * t;
    });
    // Beans are cheap and healthy, so on price and nutrition alone they win every meal. Someone with no diet expects a mix.
    if ((prefs.diet || 'any') === 'any' && prefs.lean !== 'cheap') {
      let main = 0, mixed = 0;
      grid.forEach(row => { for (const k of ['lunch', 'dinner']) { const m = row[k] && by.get(row[k].id); if (m && m.kind === 'home') { main++; if (m.like || m.diet === 'any' || m.diet === 'pescatarian') mixed++; } } });
      e += 0.3 * Math.max(0, Math.ceil(main * 0.4) - mixed);
    }
    e += 0.9 * Math.abs(s.orderMeals - num(prefs.orders)) + 0.5 * s.spare + 0.8 * s.stale + 8 * s.again;
    return e;
  }

  function plan(poolIn, prefs, opts = {}) {
    const slots = prefs.slots && prefs.slots.length ? prefs.slots : ['breakfast', 'lunch', 'dinner'];
    const nd = Math.min(14, Math.max(1, num(prefs.days) || 7));
    const pool = poolIn.filter(m => allowed(m, prefs));
    const by = new Map(poolIn.map(m => [m.id, m]));
    const fit = Object.fromEntries(slots.map(k => [k, pool.filter(m => (m.slots || ['lunch', 'dinner']).includes(k))]));
    const lock = opts.lock || {}; // "day-slot" -> cell
    const empty = slots.filter(k => !fit[k].length);
    const r = rng(opts.seed || 1);
    const pick = a => a[Math.floor(r() * a.length)];
    const cell = k => { const m = pick(fit[k]); return m ? { id: m.id, x: m.kind === 'order' ? 1 : pick([1, 1, 1.25, 1.5, 0.75]) } : null; };
    const free = [];
    for (let d = 0; d < nd; d++) for (const k of slots) if (!lock[d + '-' + k] && fit[k].length && !skips(prefs, d, k)) free.push([d, k]);
    let best = null, bestE = Infinity;
    for (let run = 0; run < (opts.runs || 3); run++) {
      const g = Array.from({ length: nd }, (_, d) => Object.fromEntries(slots.map(k => [k, skips(prefs, d, k) ? null : lock[d + '-' + k] ? { ...lock[d + '-' + k] } : cell(k)])));
      let e = score(g, by, prefs, slots);
      if (e < bestE) { bestE = e; best = clone(g); }
      const N = free.length ? (opts.steps || 7000) : 0;
      for (let i = 0; i < N; i++) {
        const T = 1.2 * (1 - i / N) ** 2 + 0.004;
        const [d, k] = pick(free), old = g[d][k];
        let d2, k2, old2 = null;
        if (r() < 0.25) { [d2, k2] = pick(free); if (k2 === k && d2 !== d) { old2 = g[d2][k2]; g[d][k] = old2; g[d2][k2] = old; } else g[d][k] = cell(k); }
        else g[d][k] = cell(k);
        const e2 = score(g, by, prefs, slots);
        if (e2 <= e || r() < Math.exp((e - e2) / T)) { e = e2; if (e < bestE) { bestE = e; best = clone(g); } }
        else { g[d][k] = old; if (old2) g[d2][k2] = old2; }
      }
    }
    return { grid: best, slots, empty, left: poolIn.length - pool.length, stats: stats(best, by, { ...prefs, days: nd }) };
  }

  // Best replacement for one meal, leaving the rest of the week alone.
  function swap(grid, pool, prefs, d, k, skip = []) {
    const slots = Object.keys(grid[0]), by = new Map(pool.map(m => [m.id, m]));
    let best = null, bestE = Infinity;
    for (const m of pool) {
      if (skip.includes(m.id) || !allowed(m, prefs) || !(m.slots || ['lunch', 'dinner']).includes(k)) continue;
      for (const x of m.kind === 'order' ? [1] : [0.75, 1, 1.25, 1.5]) {
        const g = grid.map((row, i) => (i === d ? { ...row, [k]: { id: m.id, x } } : row)), e = score(g, by, prefs, slots);
        if (e < bestE) { bestE = e; best = { id: m.id, x }; }
      }
    }
    return best;
  }

  function groceries(grid, pool, people = 1) {
    const by = new Map(pool.map(m => [m.id, m])), sum = new Map();
    for (const row of grid) for (const k in row) {
      const c = row[k], m = c && by.get(c.id);
      if (!m || m.kind === 'order') continue;
      for (const [name, q, unit] of m.ing || []) {
        const tsp = unit === 'tsp', u = tsp ? 'tbsp' : unit || '', key = name.toLowerCase() + '|' + u;
        const e = sum.get(key) || { name, qty: 0, unit: u };
        e.qty += num(q) / (tsp ? 3 : 1) * (c.x || 1) * Math.max(1, people); sum.set(key, e);
      }
    }
    return [...sum.values()].sort((a, b) => a.name.localeCompare(b.name));
  }

  globalThis.RD = { cents, has, num, blank, clone, calc, loosen, tweaks, bestCart, discountNeeded, health, allowed, avoidWords, hits, stats, target, plan, swap, groceries, SHARE };
})();
