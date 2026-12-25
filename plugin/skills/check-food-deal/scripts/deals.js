// Real Deal Meals, https://github.com/Rahul-Innv/real-deal-meals. MIT License, see LICENSE.txt.
// Built by build.mjs from mcp/deals.mjs, mcp/tools.mjs and src. Reads JSON, prints text. No network, no files written.

// deals.mjs
var import_node_fs = require("node:fs");

// ../src/tiny-schema.mjs
var kind = (v) => v === void 0 ? "nothing" : v === null ? "null" : Array.isArray(v) ? "a list" : typeof v === "number" && !Number.isFinite(v) ? String(v) : typeof v;
var wrong = (path, message) => ({ path, message });
var Schema = class _Schema {
  constructor(read, json, extra2) {
    Object.assign(this, { read, json, checks: [], optional_: false, ...extra2 });
  }
  with(extra2) {
    return Object.assign(Object.create(_Schema.prototype), this, extra2);
  }
  check(json, ok, message) {
    return this.with({ json: { ...this.json, ...json }, checks: [...this.checks, { ok, message }] });
  }
  // min and max mean size for a number, and length for text and lists.
  min(n) {
    return this.size("min", n, (v) => v >= n, "at least");
  }
  max(n) {
    return this.size("max", n, (v) => v <= n, "at most");
  }
  size(side, n, ok, words2) {
    const { type } = this.json, number2 = type === "number" || type === "integer", unit = type === "string" ? " characters" : type === "array" ? " items" : "";
    const key = number2 ? side + "imum" : side + (type === "string" ? "Length" : "Items");
    return this.check({ [key]: n }, (v) => ok(number2 ? v : v.length), `must be ${words2} ${n}${unit}`);
  }
  int() {
    return this.check({ type: "integer" }, Number.isSafeInteger, "must be a whole number");
  }
  regex(r) {
    return this.check({ pattern: r.source }, (v) => r.test(v), `must match ${r}`);
  }
  describe(description) {
    return this.with({ json: { ...this.json, description } });
  }
  optional() {
    return this.with({ optional_: true });
  }
  default(value) {
    return this.with({ optional_: true, start: value, json: { ...this.json, default: value } });
  }
  parse(v, path, issues2) {
    if (v === void 0 && this.optional_) return structuredClone(this.start);
    const before = issues2.length, size = (x) => {
      for (const c of this.checks) if (!c.ok(x)) issues2.push(wrong(path, c.message));
    };
    if (Array.isArray(v) && this.json.type === "array") size(v);
    if (issues2.length > before) return v;
    const out2 = this.read(v, path, issues2);
    if (issues2.length === before && !Array.isArray(v)) size(out2);
    return out2;
  }
  safeParse(v) {
    const issues2 = [], data = this.parse(v, [], issues2);
    return issues2.length ? { success: false, error: { issues: issues2 } } : { success: true, data };
  }
};
var basic = (type, ok) => () => new Schema((v, path, issues2) => {
  if (!ok(v)) issues2.push(wrong(path, `needs a ${type}, got ${kind(v)}`));
  return v;
}, { type });
var string = basic("string", (v) => typeof v === "string");
var number = basic("number", Number.isFinite);
var boolean = basic("boolean", (v) => typeof v === "boolean");
var literal = (value) => new Schema((v, path, issues2) => {
  if (v !== value) issues2.push(wrong(path, `must be ${value}`));
  return v;
}, { type: typeof value, const: value });
var oneOf = (values) => new Schema((v, path, issues2) => {
  if (!values.includes(v)) issues2.push(wrong(path, `must be one of: ${values.join(", ")}`));
  return v;
}, { type: "string", enum: values });
var array = (item) => new Schema((v, path, issues2) => {
  if (!Array.isArray(v)) {
    issues2.push(wrong(path, `needs a list, got ${kind(v)}`));
    return [];
  }
  return v.map((x, i) => item.parse(x, [...path, i], issues2));
}, { type: "array", items: item.json });
var object = (shape) => new Schema((v, path, issues2) => {
  if (v === null || typeof v !== "object" || Array.isArray(v)) {
    issues2.push(wrong(path, `needs a group of values, got ${kind(v)}`));
    return {};
  }
  const out2 = {};
  for (const [k, s] of Object.entries(shape)) {
    const x = s.parse(v[k], [...path, k], issues2);
    if (x !== void 0) out2[k] = x;
  }
  return out2;
}, { type: "object", properties: Object.fromEntries(Object.entries(shape).map(([k, s]) => [k, s.json])), ...need(shape) });
var need = (shape) => {
  const required = Object.keys(shape).filter((k) => !shape[k].optional_);
  return required.length ? { required } : {};
};
var toJSONSchema = (s) => ({ $schema: "https://json-schema.org/draft/2020-12/schema", ...s.json });

// ../src/engine.js
(() => {
  const cents2 = (n) => Math.round((n + Number.EPSILON) * 100) / 100 + 0;
  const has2 = (v) => v !== null && v !== void 0 && v !== "" && Number.isFinite(Number(v));
  const num2 = (v) => has2(v) ? Number(v) : 0;
  const pos = (v) => Math.max(0, num2(v));
  const blank = () => ({
    app: "Uber Eats",
    mode: "delivery",
    store: "",
    place: "",
    items: [],
    promos: [],
    fees: { servicePct: "", delivery: "", small: "", other: "" },
    tax: "",
    tip: "",
    total: "",
    giftPct: "",
    credit: "",
    storeTip: "",
    trip: ""
  });
  function calc(o) {
    const fees2 = o.fees || {};
    const pickup = o.mode === "pickup";
    const lines = (o.items || []).filter((i) => pos(i.qty) > 0);
    const list2 = cents2(lines.reduce((s, i) => s + pos(i.qty) * pos(i.app), 0));
    const taxRate = pos(o.tax) / 100;
    let off = 0, freeDelivery = false;
    const applied = [], unmet = [];
    const rank = { bogo: 0, percent: 1, amount: 2, delivery: 3 };
    const promos = (o.promos || []).map((p, i) => ({ p, i })).sort((a, b) => rank[a.p.type] - rank[b.p.type] || a.i - b.i);
    for (const { p } of promos) {
      const min = pos(p.min);
      if (p.type === "bogo") {
        const it = lines.find((x) => x.id === p.item);
        const free = it ? Math.floor(pos(it.qty) / 2) : 0;
        if (!free) {
          unmet.push({ promo: p, why: "second", item: p.item });
          continue;
        }
        const v2 = cents2(Math.min(free * pos(it.app), list2 - off));
        off += v2;
        applied.push({ promo: p, amount: v2 });
        continue;
      }
      if (list2 + 1e-9 < min) {
        unmet.push({ promo: p, why: "min", need: cents2(min - list2) });
        continue;
      }
      if (p.type === "delivery") {
        if (!pickup) {
          freeDelivery = true;
          applied.push({ promo: p, amount: 0 });
        }
        continue;
      }
      let v = p.type === "percent" ? (list2 - off) * Math.min(100, pos(p.value)) / 100 : pos(p.value);
      if (p.type === "percent" && pos(p.cap)) v = Math.min(v, pos(p.cap));
      v = cents2(Math.min(v, list2 - off));
      if (v > 0) {
        off += v;
        applied.push({ promo: p, amount: v });
      }
    }
    const food = cents2(list2 - off);
    const service = cents2(list2 * pos(fees2.servicePct) / 100);
    const delivery = pickup || freeDelivery ? 0 : pos(fees2.delivery);
    const small = pos(fees2.small);
    const other = pos(fees2.other);
    const tax = cents2(food * taxRate);
    const tip = pickup ? 0 : pos(o.tip);
    const added = food + service + delivery + small + other + tax + tip;
    const useTotal = has2(o.total) && num2(o.total) > 0;
    const gap = useTotal ? num2(o.total) - added : 0;
    const before = added + gap;
    const gift = cents2(before * Math.min(100, pos(o.giftPct)) / 100);
    const credit = Math.min(pos(o.credit), before - gift);
    const total = before - gift - credit;
    const known2 = lines.filter((i) => has2(i.store));
    const missing = lines.filter((i) => !has2(i.store));
    const noApp = useTotal ? [] : lines.filter((i) => !has2(i.app));
    const storeFood = cents2(known2.reduce((s, i) => s + pos(i.qty) * pos(i.store), 0));
    const storeTax = cents2(storeFood * taxRate);
    const storeTotal = storeFood + storeTax + pos(o.storeTip);
    const diff = storeTotal - total;
    const needStore = missing.length ? Math.max(0, (total - pos(o.storeTip)) / (1 + taxRate) - storeFood) : 0;
    const listKnown = known2.reduce((s, i) => s + pos(i.qty) * pos(i.app), 0);
    const even = Math.max(0.5, storeTotal * 0.02);
    let verdict;
    if (!lines.length) verdict = "empty";
    else if (noApp.length) verdict = "needApp";
    else if (missing.length) verdict = "needStore";
    else if (diff >= even) verdict = "deal";
    else if (diff > -even) verdict = "even";
    else if (pos(o.trip) && -diff <= pos(o.trip)) verdict = "trip";
    else if (off > 0 || freeDelivery) verdict = "fake";
    else verdict = "over";
    const c = cents2;
    return {
      verdict,
      lines,
      missing,
      noApp,
      applied: applied.map((a) => ({ ...a, amount: c(a.amount) })),
      unmet,
      app: { list: c(list2), off: c(off), service: c(service), delivery: c(delivery), small: c(small), other: c(other), tax: c(tax), tip: c(tip), gap: c(gap), gift: c(gift), credit: c(credit), total: c(total) },
      store: { food: c(storeFood), tax: c(storeTax), tip: c(pos(o.storeTip)), total: c(storeTotal) },
      diff: c(diff),
      needStore: c(needStore),
      claimed: list2 ? off / list2 : 0,
      real: storeTotal ? diff / storeTotal : 0,
      markup: storeFood && listKnown ? listKnown / storeFood - 1 : null,
      extraOff: diff < 0 ? c(-diff / (1 + taxRate)) : 0
    };
  }
  const clone = (o) => JSON.parse(JSON.stringify(o));
  function loosen(o) {
    const r = calc(o), n = clone(o);
    if (r.app.gap > 0) n.fees.other = cents2(num2(n.fees.other) + r.app.gap);
    if (r.app.gap < 0) n.promos.push({ id: "gap", type: "amount", value: cents2(-r.app.gap / (1 + pos(o.tax) / 100)) });
    n.total = "";
    return n;
  }
  const asPickup = (o) => {
    const n = clone(o);
    n.mode = "pickup";
    n.total = "";
    n.fees = { ...n.fees, servicePct: "", small: "" };
    return n;
  };
  function tweaks(o) {
    const base = calc(o);
    if (!base.lines.length || base.missing.length || base.noApp.length) return [];
    const src = loosen(o), out2 = [];
    const add = (kind2, label, n) => {
      const r = calc(n), gain = cents2(r.diff - base.diff);
      if (gain >= 0.25 && (r.diff >= 0 || gain >= 0.3 * -base.diff)) out2.push({ kind: kind2, label, order: n, diff: r.diff, gain, verdict: r.verdict, total: r.app.total });
    };
    if (o.mode !== "pickup") add("pickup", "Pick it up yourself", asPickup(o));
    for (const u of base.unmet) {
      if (u.why === "second") {
        const n = clone(src), it = n.items.find((x) => x.id === u.item);
        if (it && has2(it.store) && has2(it.app)) {
          it.qty = 2;
          add("bogo", `Get two ${it.name || "of it"} to use the buy one, get one`, n);
        }
      } else {
        let best = null;
        for (const it of src.items) {
          if (!has2(it.app) || !has2(it.store) || num2(it.app) <= 0) continue;
          const k = Math.ceil(u.need / num2(it.app) - 1e-9);
          if (k > 3) continue;
          const n = clone(src);
          const t = n.items.find((x) => x.id === it.id);
          t.qty = pos(t.qty) + k;
          const d = calc(n).diff;
          if (!best || d > best.d) best = { d, n, label: `Add ${k > 1 ? k + " \xD7 " : ""}${it.name || "one more item"} to reach the $${pos(u.promo.min)} minimum` };
        }
        if (best) add("min", best.label, best.n);
      }
    }
    if (base.lines.length > 1) {
      let best = null;
      for (const l of base.lines) {
        const n = clone(src);
        n.items.find((x) => x.id === l.id).qty = 0;
        const r = calc(n);
        if (!best || r.diff > best.d) best = { d: r.diff, n, label: `Leave out ${l.name || "one item"}, buy it elsewhere` };
      }
      if (best) add("drop", best.label, best.n);
    }
    const dbl = clone(src);
    dbl.items.forEach((i) => {
      i.qty = pos(i.qty) * 2;
    });
    add("double", "Order double and eat it twice", dbl);
    return out2.sort((a, b) => b.diff - a.diff);
  }
  function bestCart(o, spend = 40, maxQty = 3) {
    const pool = (o.items || []).filter((i) => has2(i.app) && has2(i.store) && num2(i.app) > 0 && num2(i.store) > 0).sort((a, b) => num2(a.app) / num2(a.store) - num2(b.app) / num2(b.store)).slice(0, 24);
    if (!pool.length) return null;
    const base = { ...clone(o), total: "" };
    let best = null, tried = 0;
    const test = (pick) => {
      if (pick.reduce((s, [i, q2]) => s + q2 * num2(i.app), 0) > spend * 3) return;
      const n = { ...base, items: pick.map(([i, q2]) => ({ ...i, qty: q2 })) };
      const r = calc(n);
      tried++;
      if (r.app.total > spend || r.app.total <= 0) return;
      if (!best || r.diff > best.r.diff + 4e-3 || Math.abs(r.diff - best.r.diff) <= 4e-3 && r.app.total < best.r.app.total) best = { r, pick };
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
    const order2 = { ...base, items: clone(o.items).map((i) => ({ ...i, qty: q.get(i.id) || 0 })) };
    return { found: true, tried, order: order2, result: calc(order2) };
  }
  function discountNeeded(o, storeFood, markup, mode) {
    const n = {
      ...blank(),
      ...mode === "pickup" && o.mode !== "pickup" ? asPickup(o) : clone(o),
      mode,
      promos: [],
      total: "",
      giftPct: "",
      credit: "",
      items: [{ id: "x", name: "x", qty: 1, app: storeFood * (1 + markup), store: storeFood }]
    };
    return calc(n).extraOff;
  }
  function health(m) {
    const k = num2(m.kcal);
    if (!k) return null;
    const p = Math.min(1, num2(m.protein) * 4 / k / 0.25);
    const f = Math.min(1, num2(m.fiber) / k * 1e3 / 14);
    const s = Math.min(1, Math.max(0, 1 - (num2(m.sodium) / k / 1.15 - 1) / 1.5));
    return Math.round(100 * (0.35 * p + 0.35 * f + 0.3 * s));
  }
  const DIET = { any: 0, pescatarian: 1, vegetarian: 2, vegan: 3 };
  const GLUTEN = ["gluten", "wheat", "soy sauce", "pasta", "noodle", "bread", "flour", "barley", "seitan", "couscous", "breaded", "bun "];
  const DAIRY = ["dairy", "milk", "cheese", "cheddar", "yogurt", "ghee", "cream", "paneer", "queso", "mozzarella", "parmesan", "whey"];
  const NUTS = ["nuts", "nut ", "almond", "cashew", "walnut", "pecan", "pistachio", "hazelnut", "macadamia", "praline", "pesto"];
  const SHELL = ["shellfish", "shrimp", "prawn", "crab", "lobster", "clam", "mussel", "oyster", "scallop", "crawfish", "squid", "calamari"];
  const FISH = ["fish", "tuna", "salmon", "cod ", "anchov", "tilapia", "halibut", "sardine", "poke "];
  const PORK = ["pork", "bacon", " ham ", "sausage", "pepperoni", "prosciutto", "chorizo", "carnitas", "salami"];
  const RED = ["beef", "steak", "lamb", "burger", "brisket", "meatball", ...PORK];
  const ALSO = {
    gluten: GLUTEN,
    wheat: GLUTEN,
    celiac: GLUTEN,
    coeliac: GLUTEN,
    dairy: DAIRY,
    milk: DAIRY,
    lactose: DAIRY,
    nut: NUTS,
    "tree nut": NUTS,
    peanut: ["peanut", "satay"],
    shellfish: SHELL,
    crustacean: SHELL,
    fish: FISH,
    seafood: [...FISH, ...SHELL],
    soy: ["soy", "tofu", "edamame", "tempeh", "miso", "teriyaki"],
    soya: ["soy", "tofu", "edamame", "tempeh", "miso", "teriyaki"],
    egg: ["egg", "mayo", "aioli"],
    sesame: ["sesame", "tahini", "hummus"],
    pork: PORK,
    "red meat": RED,
    meat: [...RED, "meat", "chicken", "turkey", "duck"],
    poultry: ["chicken", "turkey", "duck"]
  };
  const plain = (t) => " " + String(t || "").toLowerCase().replace(/[^\p{L}\p{N}]+/gu, " ").trim() + " ";
  const avoidWords = (t) => (Array.isArray(t) ? t : String(t || "").split(/[,;\n]+/)).map((w) => plain(w).trim().replace(/^(no|any|all) /, "").replace(/ (free|allergy|products?)$/, "")).filter(Boolean);
  function avoidTerms(w) {
    const one2 = w.length > 3 && w.endsWith("s") && !w.endsWith("ss") ? w.slice(0, -1) : w;
    return [w, one2, ...ALSO[w] || ALSO[one2] || []];
  }
  const mealText = (m) => plain([m.name, ...(m.ing || []).map((x) => x[0]), ...m.contains || []].join(" "));
  const hits = (m, w) => {
    const hay = mealText(m);
    return avoidTerms(w).some((t) => hay.includes(t));
  };
  function allowed(m, prefs) {
    if ((DIET[prefs.diet] || 0) > (DIET[m.diet] || 0)) return false;
    return !avoidWords(prefs.avoid).some((w) => hits(m, w));
  }
  function rng(seed) {
    let a = seed >>> 0;
    return () => {
      a = a + 1831565813 | 0;
      let t = Math.imul(a ^ a >>> 15, 1 | a);
      t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t;
      return ((t ^ t >>> 14) >>> 0) / 4294967296;
    };
  }
  const SHARE = { breakfast: 0.25, lunch: 0.33, dinner: 0.36, snack: 0.12 };
  function stats(grid, pool, prefs) {
    const by = pool instanceof Map ? pool : new Map(pool.map((m) => [m.id, m]));
    const people = Math.max(1, num2(prefs.people) || 1);
    const days = [], uses = /* @__PURE__ */ new Map(), note = (d) => (prefs.notes || {})[d] || {};
    let home = 0, meals = 0, guessed = 0;
    grid.forEach((row, d) => {
      const t = { kcal: 0, protein: 0, fiber: 0, sodium: 0, cost: 0 };
      for (const slot in row) {
        const c = row[slot], m = c && by.get(c.id);
        if (!m) continue;
        const x = c.x || 1;
        meals++;
        if (has2(m.kcal)) {
          t.kcal += m.kcal * x;
          t.protein += num2(m.protein) * x;
          t.fiber += num2(m.fiber) * x;
          t.sodium += num2(m.sodium) * x;
        } else {
          t.kcal += (num2(note(d).kcal) || num2(prefs.kcal) || 2e3) * SHARE[slot];
          guessed++;
        }
        t.cost += m.cost * x * people;
        if (m.kind === "order") {
          if (!uses.has(m.id)) uses.set(m.id, []);
          uses.get(m.id).push(d);
        } else home += m.cost * x * people;
      }
      days.push(t);
    });
    let ordered = 0, spare = 0, stale = 0, orderMeals = 0, again = 0;
    const orders = [];
    for (const [id, ds] of uses) {
      const m = by.get(id), per = Math.max(1, Math.round(num2(m.servings) || 1));
      orderMeals += ds.length;
      if (m.once) again += Math.max(0, Math.ceil(ds.length * people / per) - 1);
      const need2 = ds.sort((a, b) => a - b).flatMap((d) => Array(people).fill(d));
      for (let i = 0; i < need2.length; i += per) {
        const part = need2.slice(i, i + per);
        ordered += m.cost * per;
        spare += per - part.length;
        stale += Math.max(0, part[part.length - 1] - part[0] - 3);
        orders.push({ id, day: part[0], eats: part.length, servings: per, cost: cents2(m.cost * per) });
      }
    }
    return { days, home: cents2(home), ordered: cents2(ordered), total: cents2(home + ordered), meals, orderMeals, spare, stale, again, guessed, orders: orders.sort((a, b) => a.day - b.day) };
  }
  const skips = (prefs, d, k) => ((prefs.notes || {})[d]?.skip || []).includes(k);
  function target(prefs, slots, d) {
    const n = (prefs.notes || {})[d] || {}, part = Math.min(1, slots.filter((k) => !skips(prefs, d, k)).reduce((a, x) => a + SHARE[x], 0));
    return { part, kT: (num2(n.kcal) || num2(prefs.kcal) || 2e3) * part, pT: (num2(n.protein) || num2(prefs.protein)) * part, sT: num2(prefs.sodium) * part, fT: num2(prefs.fiber) * part };
  }
  function score(grid, by, prefs, slots) {
    const s = stats(grid, by, prefs), lean = { cheap: [3, 0.8], balanced: [1.4, 1.6], healthy: [0.5, 3.2] }[prefs.lean] || [1.4, 1.6];
    const notes = prefs.notes || {};
    let bad = 0;
    s.days.forEach((d, i) => {
      const { kT, pT, sT, fT } = target(prefs, slots, i);
      if (!kT) return;
      bad += 2.4 * Math.abs(d.kcal - kT) / kT;
      if (pT) bad += 1.6 * Math.max(0, pT - d.protein) / pT;
      bad += sT ? 3 * Math.max(0, d.sodium - sT) / sT : 0.8 * Math.max(0, d.sodium - 2300) / 2300;
      bad += fT ? 1.4 * Math.max(0, fT - d.fiber) / fT : 0.7 * Math.max(0, 14 * d.kcal / 1e3 - d.fiber) / 28;
    });
    bad /= s.days.length || 1;
    let rep = 0;
    const n = /* @__PURE__ */ new Map();
    grid.forEach((row, d) => {
      for (const k of slots) {
        const c = row[k];
        if (!c) {
          if (!skips(prefs, d, k)) rep += 5;
          continue;
        }
        n.set(c.id, (n.get(c.id) || 0) + 1);
        if (d && grid[d - 1][k] && grid[d - 1][k].id === c.id) rep += 0.5;
      }
    });
    for (const [id, k] of n) {
      const m = by.get(id);
      const free = m && m.kind === "order" ? 9 : 2;
      if (k > free) rep += 0.45 * (k - free);
      if (m && m.like) rep -= Math.min(k, 3);
    }
    grid.forEach((row) => {
      const ids = slots.map((k) => row[k] && row[k].id).filter(Boolean);
      if (new Set(ids).size < ids.length) rep += 1.5;
    });
    const perMeal = s.total / Math.max(1, s.meals * Math.max(1, num2(prefs.people) || 1));
    let e = lean[0] * perMeal / 4 + lean[1] * bad * 2 + rep * 0.22;
    if (num2(prefs.budget)) e += 14 * Math.max(0, s.total - prefs.budget) / prefs.budget;
    const wanted = Object.values(notes).some((n2) => n2.takeout === true);
    if (wanted || Object.values(notes).some((n2) => n2.takeout === false)) grid.forEach((row, d) => {
      const t = slots.filter((k) => row[k] && by.get(row[k].id)?.kind === "order").length, w = (notes[d] || {}).takeout;
      if (w === false) e += 2.5 * t;
      else if (w === true) e += t ? 0 : 1.2;
      else if (wanted) e += 1.2 * t;
    });
    if ((prefs.diet || "any") === "any" && prefs.lean !== "cheap") {
      let main = 0, mixed = 0;
      grid.forEach((row) => {
        for (const k of ["lunch", "dinner"]) {
          const m = row[k] && by.get(row[k].id);
          if (m && m.kind === "home") {
            main++;
            if (m.like || m.diet === "any" || m.diet === "pescatarian") mixed++;
          }
        }
      });
      e += 0.3 * Math.max(0, Math.ceil(main * 0.4) - mixed);
    }
    e += 0.9 * Math.abs(s.orderMeals - num2(prefs.orders)) + 0.5 * s.spare + 0.8 * s.stale + 8 * s.again;
    return e;
  }
  function plan(poolIn, prefs, opts = {}) {
    const slots = prefs.slots && prefs.slots.length ? prefs.slots : ["breakfast", "lunch", "dinner"];
    const nd = Math.min(14, Math.max(1, num2(prefs.days) || 7));
    const pool = poolIn.filter((m) => allowed(m, prefs));
    const by = new Map(poolIn.map((m) => [m.id, m]));
    const fit = Object.fromEntries(slots.map((k) => [k, pool.filter((m) => (m.slots || ["lunch", "dinner"]).includes(k))]));
    const lock = opts.lock || {};
    const empty = slots.filter((k) => !fit[k].length);
    const r = rng(opts.seed || 1);
    const pick = (a) => a[Math.floor(r() * a.length)];
    const cell2 = (k) => {
      const m = pick(fit[k]);
      return m ? { id: m.id, x: m.kind === "order" ? 1 : pick([1, 1, 1.25, 1.5, 0.75]) } : null;
    };
    const free = [];
    for (let d = 0; d < nd; d++) for (const k of slots) if (!lock[d + "-" + k] && fit[k].length && !skips(prefs, d, k)) free.push([d, k]);
    let best = null, bestE = Infinity;
    for (let run = 0; run < (opts.runs || 3); run++) {
      const g = Array.from({ length: nd }, (_, d) => Object.fromEntries(slots.map((k) => [k, skips(prefs, d, k) ? null : lock[d + "-" + k] ? { ...lock[d + "-" + k] } : cell2(k)])));
      let e = score(g, by, prefs, slots);
      if (e < bestE) {
        bestE = e;
        best = clone(g);
      }
      const N = free.length ? opts.steps || 7e3 : 0;
      for (let i = 0; i < N; i++) {
        const T = 1.2 * (1 - i / N) ** 2 + 4e-3;
        const [d, k] = pick(free), old = g[d][k];
        let d2, k2, old2 = null;
        if (r() < 0.25) {
          [d2, k2] = pick(free);
          if (k2 === k && d2 !== d) {
            old2 = g[d2][k2];
            g[d][k] = old2;
            g[d2][k2] = old;
          } else g[d][k] = cell2(k);
        } else g[d][k] = cell2(k);
        const e2 = score(g, by, prefs, slots);
        if (e2 <= e || r() < Math.exp((e - e2) / T)) {
          e = e2;
          if (e < bestE) {
            bestE = e;
            best = clone(g);
          }
        } else {
          g[d][k] = old;
          if (old2) g[d2][k2] = old2;
        }
      }
    }
    return { grid: best, slots, empty, left: poolIn.length - pool.length, stats: stats(best, by, { ...prefs, days: nd }) };
  }
  function swap(grid, pool, prefs, d, k, skip = []) {
    const slots = Object.keys(grid[0]), by = new Map(pool.map((m) => [m.id, m]));
    let best = null, bestE = Infinity;
    for (const m of pool) {
      if (skip.includes(m.id) || !allowed(m, prefs) || !(m.slots || ["lunch", "dinner"]).includes(k)) continue;
      for (const x of m.kind === "order" ? [1] : [0.75, 1, 1.25, 1.5]) {
        const g = grid.map((row, i) => i === d ? { ...row, [k]: { id: m.id, x } } : row), e = score(g, by, prefs, slots);
        if (e < bestE) {
          bestE = e;
          best = { id: m.id, x };
        }
      }
    }
    return best;
  }
  function groceries(grid, pool, people = 1) {
    const by = new Map(pool.map((m) => [m.id, m])), sum = /* @__PURE__ */ new Map();
    for (const row of grid) for (const k in row) {
      const c = row[k], m = c && by.get(c.id);
      if (!m || m.kind === "order") continue;
      for (const [name2, q, unit] of m.ing || []) {
        const tsp = unit === "tsp", u = tsp ? "tbsp" : unit || "", key = name2.toLowerCase() + "|" + u;
        const e = sum.get(key) || { name: name2, qty: 0, unit: u };
        e.qty += num2(q) / (tsp ? 3 : 1) * (c.x || 1) * Math.max(1, people);
        sum.set(key, e);
      }
    }
    return [...sum.values()].sort((a, b) => a.name.localeCompare(b.name));
  }
  globalThis.RD = { cents: cents2, has: has2, num: num2, blank, clone, calc, loosen, tweaks, bestCart, discountNeeded, health, allowed, avoidWords, hits, stats, target, plan, swap, groceries, SHARE };
})();

// ../src/meals.js
(() => {
  const B = "breakfast", L = "lunch", D = "dinner", S = "snack";
  const rows = [
    ["Oats with banana and peanut butter", [B], "vegetarian", 1.2, 550, 21, 10, 190, ["dairy", "milk", "nuts", "peanut", "gluten"], [["Rolled oats", 60, "g"], ["Bananas", 1, ""], ["Peanut butter", 1, "tbsp"], ["Milk", 240, "ml"]]],
    ["Greek yogurt, berries and granola", [B, S], "vegetarian", 2.6, 440, 26, 7, 140, ["dairy", "milk", "gluten", "nuts"], [["Greek yogurt", 200, "g"], ["Frozen berries", 140, "g"], ["Granola", 45, "g"]]],
    ["Eggs on toast with spinach", [B, L], "vegetarian", 1.6, 400, 22, 6, 520, ["egg", "gluten", "wheat"], [["Eggs", 2, ""], ["Whole wheat bread", 2, "slices"], ["Spinach", 60, "g"], ["Olive oil", 1, "tsp"]]],
    ["Tofu scramble with potatoes", [B, D], "vegan", 2.2, 500, 25, 7, 400, ["soy"], [["Firm tofu", 150, "g"], ["Potatoes", 200, "g"], ["Bell peppers", 0.5, ""], ["Olive oil", 1, "tbsp"]]],
    ["Berry oat smoothie", [B, S], "vegetarian", 2.2, 380, 24, 8, 160, ["dairy", "milk", "gluten"], [["Milk", 240, "ml"], ["Frozen berries", 140, "g"], ["Greek yogurt", 100, "g"], ["Rolled oats", 30, "g"]]],
    ["Black bean tacos", [L, D], "vegan", 1.9, 480, 20, 21, 620, [], [["Corn tortillas", 3, ""], ["Canned black beans", 180, "g"], ["Cabbage", 60, "g"], ["Avocados", 0.25, ""], ["Salsa", 3, "tbsp"]]],
    ["Chicken, rice and broccoli", [L, D], "any", 3.1, 640, 45, 6, 480, ["soy", "gluten", "wheat"], [["Chicken breast", 150, "g"], ["Rice", 75, "g"], ["Broccoli", 200, "g"], ["Olive oil", 1, "tbsp"], ["Soy sauce", 1, "tsp"]]],
    ["Lentil soup with bread", [L, D], "vegan", 1.5, 540, 27, 16, 650, ["gluten", "wheat"], [["Dry lentils", 90, "g"], ["Carrots", 80, "g"], ["Onions", 0.5, ""], ["Whole wheat bread", 1, "slices"], ["Olive oil", 2, "tsp"]]],
    ["Tuna and white bean salad", [L], "pescatarian", 2.8, 430, 36, 9, 640, ["fish"], [["Canned tuna", 1, "cans"], ["Canned white beans", 130, "g"], ["Salad greens", 80, "g"], ["Tomatoes", 1, ""], ["Olive oil", 1, "tbsp"]]],
    ["Chickpea curry with rice", [L, D], "vegan", 2.1, 600, 18, 12, 620, ["coconut"], [["Canned chickpeas", 130, "g"], ["Light coconut milk", 100, "ml"], ["Canned tomatoes", 120, "g"], ["Onions", 0.5, ""], ["Rice", 65, "g"]]],
    ["Turkey chili", [L, D], "any", 3, 500, 42, 11, 780, ["dairy", "milk", "cheese"], [["Ground turkey", 120, "g"], ["Canned kidney beans", 130, "g"], ["Canned tomatoes", 150, "g"], ["Onions", 0.5, ""], ["Cheddar", 25, "g"]]],
    ["Salmon, potatoes and green beans", [D], "pescatarian", 5.5, 590, 39, 9, 350, ["fish"], [["Salmon", 150, "g"], ["Potatoes", 250, "g"], ["Green beans", 150, "g"], ["Olive oil", 1, "tsp"]]],
    ["Pasta with tomato, white beans and spinach", [L, D], "vegan", 1.9, 540, 23, 14, 680, ["gluten", "wheat"], [["Pasta", 85, "g"], ["Tomato sauce", 120, "g"], ["Canned white beans", 130, "g"], ["Spinach", 60, "g"]]],
    ["Egg fried rice with vegetables", [L, D], "vegetarian", 1.8, 650, 22, 7, 860, ["egg", "soy", "gluten", "wheat"], [["Eggs", 2, ""], ["Rice", 75, "g"], ["Frozen mixed vegetables", 150, "g"], ["Soy sauce", 1, "tbsp"], ["Olive oil", 1, "tbsp"]]],
    ["Chicken and hummus wrap", [L], "any", 3.2, 500, 41, 9, 680, ["gluten", "wheat", "sesame"], [["Chicken breast", 130, "g"], ["Whole wheat tortillas", 1, ""], ["Hummus", 3, "tbsp"], ["Salad greens", 40, "g"]]],
    ["Dal with rice", [L, D], "vegetarian", 1.4, 590, 25, 11, 560, ["dairy", "milk", "ghee"], [["Red lentils", 80, "g"], ["Rice", 65, "g"], ["Onions", 0.5, ""], ["Tomatoes", 1, ""], ["Ghee", 1, "tsp"]]],
    ["Beef and bean burrito bowl", [L, D], "any", 3.4, 560, 35, 9, 640, [], [["Lean ground beef", 110, "g"], ["Rice", 60, "g"], ["Canned black beans", 90, "g"], ["Salsa", 3, "tbsp"], ["Salad greens", 40, "g"]]],
    ["Apple and peanut butter", [S], "vegan", 0.9, 290, 7, 7, 140, ["nuts", "peanut"], [["Apples", 1, ""], ["Peanut butter", 2, "tbsp"]]],
    ["Cottage cheese with fruit", [S, B], "vegetarian", 1.9, 240, 25, 3, 690, ["dairy", "milk"], [["Cottage cheese", 200, "g"], ["Frozen berries", 100, "g"]]],
    ["Carrots and hummus", [S], "vegan", 1.1, 200, 6, 7, 310, ["sesame"], [["Carrots", 120, "g"], ["Hummus", 4, "tbsp"]]],
    ["Almonds and an orange", [S], "vegan", 1.1, 230, 7, 7, 0, ["nuts", "almond"], [["Almonds", 28, "g"], ["Oranges", 1, ""]]]
  ];
  globalThis.HOME_MEALS = rows.map(([name2, slots, diet, cost, kcal, protein, fiber, sodium, contains, ing], i) => ({ id: "home-" + i, kind: "home", name: name2, slots, diet, cost, kcal, protein, fiber, sodium, contains, ing }));
})();

// tools.mjs
var { cents, has, num } = RD;
var HOME = HOME_MEALS;
var SLOTS = ["breakfast", "lunch", "dinner", "snack"];
var cap = (s) => s[0].toUpperCase() + s.slice(1);
var norm = (s) => String(s || "").toLowerCase().replace(/[^\p{L}\p{N}]+/gu, "");
var one = (s, n = 120) => String(s || "").replace(/\s+/g, " ").trim().slice(0, n);
var list = (a) => a.length < 2 ? a.join("") : a.slice(0, -1).join(", ") + " and " + a[a.length - 1];
var cash = (cur) => {
  let f;
  try {
    f = new Intl.NumberFormat("en-US", { style: "currency", currency: cur });
  } catch {
    f = new Intl.NumberFormat("en-US", { style: "currency", currency: "USD" });
  }
  return (n) => f.format(n);
};
var text = (t, isError) => ({ content: [{ type: "text", text: t }], ...isError ? { isError: true } : {} });
var known = (v) => Array.isArray(v) ? v.filter((x) => x !== null).map(known) : v && typeof v === "object" ? Object.fromEntries(Object.entries(v).filter(([, x]) => x !== null && x !== "").map(([k, x]) => [k, known(x)])) : v;
var unused = (v, got2, at = []) => Array.isArray(v) ? v.flatMap((x, i) => unused(x, got2?.[i], [...at, i])) : v && typeof v === "object" ? Object.entries(v).flatMap(([k, x]) => got2 && Object.hasOwn(got2, k) ? unused(x, got2[k], [...at, k]) : [{ path: [...at, k], message: `"${one(k, 60)}" is not a field here, so it would be left out of the math. Use the right field name or remove it.` }]) : [];
var amount = (d, max = 1e5) => number().min(0).max(max).describe(d).optional();
var words = (d, max = 200) => string().max(max).describe(d).optional();
var nutrition = {
  calories: amount("Your estimate for one", 1e4),
  protein_g: amount("Your estimate for one", 1e3),
  fiber_g: amount("Your estimate for one", 500),
  sodium_mg: amount("Your estimate for one", 5e4)
};
var menuItem = {
  name: string().min(1).max(120),
  app_price: amount("Price of one in the app, before any offer"),
  store_price: amount("Price of one when bought in the restaurant: its own menu, or its in-store special if this person would get it. Leave out if you do not know it. Never estimate it and never copy it from a delivery app."),
  ...nutrition
};
var offer = object({
  type: oneOf(["percent_off", "amount_off", "buy_one_get_one", "free_delivery"]),
  value: amount("Percent, or money off"),
  max_discount: amount("Largest discount the offer allows"),
  minimum_order: amount("Food total needed to use it"),
  item: words("For buy_one_get_one: the item name", 120)
});
var fees = object({
  service_fee: amount("Money, from the checkout"),
  service_fee_percent: amount("Use instead of service_fee if the app shows a percentage", 100),
  delivery_fee: amount("0 if free"),
  small_order_fee: amount("Money"),
  other_fees: amount("Any other charge in the app"),
  tax: amount("Tax charged in the app, as money"),
  tax_percent: amount("Local tax rate added to restaurant bills, if you know it. 0 where menu prices already include tax, as in the UK, EU and Australia.", 40),
  driver_tip: amount("What this person plans to tip"),
  checkout_total: amount("Final amount on the app\u2019s checkout screen, tip included. It overrides the fees above.")
});
var where = {
  app: string().min(1).max(40).describe("Uber Eats, DoorDash, Grubhub or another app"),
  restaurant: string().min(1).max(120),
  location: words("Branch or address"),
  mode: oneOf(["delivery", "pickup"]).default("delivery")
};
var shop = {
  offers: array(offer).max(6).describe("Only offers this person can really use").optional(),
  fees: fees.optional(),
  store_price_source: words("Where the in-store prices came from: the restaurant\u2019s own page, a photo of the menu, or the person", 400),
  same_location: boolean().describe("true if the in-store prices are for this same branch").optional(),
  store_tip: amount("Tip they would leave when buying in the restaurant"),
  trip_cost: amount("What going there would cost them in gas, fares or parking"),
  gift_card_discount_percent: amount("If they pay with gift cards bought below face value", 90),
  credits: amount("App credit not already taken off checkout_total")
};
var order = {
  ...where,
  items: array(object({ quantity: number().int().min(1).max(50).default(1), ...menuItem })).min(1).max(60),
  ...shop
};
var currency = string().regex(/^[A-Za-z]{3}$/).default("USD").describe("Currency code where the person is");
var dietT = oneOf(["any", "pescatarian", "vegetarian", "vegan"]);
var APPS = /(^|\.)(ubereats|uber|doordash|grubhub|seamless|postmates|caviar|trycaviar|slicelife|deliveroo|just-?eat|skipthedishes|foodpanda|menulog|swiggy|zomato|glovoapp|glovo|wolt|talabat|rappi|ifood|lieferando|thuisbezorgd|takeaway|order\.online)(\.[a-z]{2,})*$/i;
var APP_WORDS = /\b(uber ?eats|door ?dash|grub ?hub|seamless|postmates|caviar|deliveroo|just ?eat|skip ?the ?dishes|food ?panda|menulog|swiggy|zomato|glovo|talabat)\b/i;
var fromApp = (s) => APP_WORDS.test(s) || (String(s).match(/([a-z0-9-]+\.)+[a-z]{2,}/gi) || []).some((h) => APPS.test(h));
function toOrder(j, cur) {
  const o = RD.blank(), f = j.fees || {}, notes = [];
  Object.assign(o, { app: one(j.app, 40), mode: j.mode, store: one(j.restaurant), place: one(j.location, 200) });
  const badSource = j.store_price_source && fromApp(j.store_price_source);
  o.items = j.items.map((i, k) => ({
    id: "i" + k,
    name: one(i.name),
    qty: i.quantity ?? 1,
    app: i.app_price ?? "",
    store: badSource ? "" : i.store_price ?? "",
    kcal: i.calories ?? "",
    protein: i.protein_g ?? "",
    fiber: i.fiber_g ?? "",
    sodium: i.sodium_mg ?? ""
  }));
  if (badSource) notes.push("The in-store prices came from a delivery app, so they were not used. App menus are often marked up.");
  for (const p of j.offers || []) {
    const type = { percent_off: "percent", amount_off: "amount", buy_one_get_one: "bogo", free_delivery: "delivery" }[p.type];
    if (type === "bogo") {
      const n = norm(p.item), it = o.items.find((i) => norm(i.name) === n) || n && o.items.find((i) => norm(i.name).includes(n) || n.includes(norm(i.name))) || o.items.length === 1 && o.items[0];
      if (it) o.promos.push({ type, item: it.id, min: "" });
      else notes.push(`The buy one, get one offer was not counted: no item in this order is called \u201C${one(p.item) || "?"}\u201D.`);
    } else if (type === "delivery") o.promos.push({ type, min: p.minimum_order ?? "" });
    else if (!num(p.value) || type === "percent" && p.value > 100) notes.push("An offer was not counted because its size was missing or impossible.");
    else o.promos.push({ type, value: p.value, cap: p.max_discount ?? "", min: p.minimum_order ?? "" });
  }
  Object.assign(o, { tip: f.driver_tip ?? "", storeTip: j.store_tip ?? "", trip: j.trip_cost ?? "", giftPct: j.gift_card_discount_percent ?? "", credit: j.credits ?? "" });
  Object.assign(o.fees, { delivery: f.delivery_fee ?? "", small: f.small_order_fee ?? "", other: f.other_fees ?? "" });
  let r = RD.calc(o);
  const food = cents(r.app.list - r.app.off);
  if (has(f.service_fee_percent) && !has(f.service_fee)) o.fees.servicePct = f.service_fee_percent;
  else if (has(f.service_fee) && r.app.list) o.fees.servicePct = f.service_fee / r.app.list * 100;
  const topRate = cur === "USD" ? 13 : 30;
  let taxKnown = has(f.tax_percent);
  if (taxKnown) {
    o.tax = f.tax_percent;
    const extra2 = has(f.tax) ? cents(f.tax - food * f.tax_percent / 100) : 0;
    if (extra2 > 0.02) o.fees.other = cents(num(o.fees.other) + extra2);
  } else if (has(f.tax) && food > 0) {
    if (f.tax / food * 100 <= topRate) {
      o.tax = f.tax / food * 100;
      taxKnown = true;
    } else {
      o.fees.other = cents(num(o.fees.other) + f.tax);
      notes.push("The tax figure is too high to be only tax, so it was counted as taxes and fees together.");
    }
  }
  const total = has(f.checkout_total) && f.checkout_total > 0;
  if (total && (o.items.some((i) => !has(i.app)) || Math.abs(RD.calc(o).app.total + RD.calc(o).app.credit + RD.calc(o).app.gift - f.checkout_total) > 0.02)) o.total = f.checkout_total;
  r = RD.calc(o);
  const free = r.applied.some((a) => a.promo.type === "delivery");
  const missingFees = total || o.mode === "pickup" ? [] : [!has(f.service_fee) && !has(f.service_fee_percent) && "service fee", !has(f.delivery_fee) && !free && "delivery fee"].filter(Boolean);
  const pickupFeeUnknown = o.mode === "pickup" && !total && !has(f.service_fee) && !has(f.service_fee_percent);
  if (o.mode === "pickup" && !total && num(f.delivery_fee) + num(f.driver_tip) > 0) notes.push("This is a pickup order, so the delivery fee and driver tip you gave were not counted. If it is delivered, check it again as delivery.");
  return { o, notes, missingFees, pickupFeeUnknown, total, taxKnown, topRate, tipKnown: total || has(f.driver_tip), source: badSource ? "" : one(j.store_price_source, 400), same: j.same_location };
}
var LABEL = { real_deal: "REAL DEAL", worth_the_trip: "COSTS A LITTLE MORE, BUT SAVES THE TRIP", about_the_same: "ABOUT THE SAME", need_more_info: "NOT SURE YET", fake_deal: "NOT A REAL DEAL", costs_more: "COSTS MORE IN THE APP" };
var RANK = Object.keys(LABEL);
function judge(j, cur) {
  const t = toOrder(j, cur), $ = cash(cur), r = RD.calc(t.o), { o, notes } = t, needs = [];
  const names = (a) => list(a.slice(0, 6).map((i) => i.name)) + (a.length > 6 ? ` and ${a.length - 6} more` : "");
  const even = Math.max(0.5, r.store.total * 0.02);
  let verdict = { deal: "real_deal", even: "about_the_same", trip: "worth_the_trip", fake: "fake_deal", over: "costs_more" }[r.verdict];
  if (r.noApp.length) {
    verdict = "need_more_info";
    needs.push(`App price for ${names(r.noApp)}, or the checkout total.`);
  }
  if (r.missing.length) {
    verdict = "need_more_info";
    needs.push(`In-store price for ${names(r.missing)}, from the restaurant\u2019s own menu, a call, or a photo, never from a delivery app.` + (r.noApp.length ? "" : ` At ${t.missingFees.length ? "today\u2019s app price, before fees," : "this app total,"} it is only a deal if ${r.missing.length > 1 ? "they add" : "it comes"} to more than ${$(r.needStore)} in the restaurant before tax.`));
  }
  if (t.missingFees.length) {
    if (verdict === "need_more_info" || r.diff > -even) {
      const room = cents(r.diff);
      needs.push(`The ${list(t.missingFees)} from the checkout screen.` + (verdict !== "need_more_info" && room > 0 ? ` It is only a deal if fees come to less than ${$(room)}.` : ""));
      verdict = "need_more_info";
    } else notes.push("Already dearer before the app\u2019s fees are added.");
  }
  if (t.total && !t.taxKnown && ["about_the_same", "fake_deal", "costs_more"].includes(verdict) && r.diff + r.store.food * t.topRate / 100 >= even) {
    verdict = "need_more_info";
    needs.push("The local tax rate on restaurant food. The app total has tax in it and the restaurant total does not yet, and that could change the answer.");
  } else if (!t.taxKnown && !needs.length) notes.push(t.total ? "The restaurant total leaves out sales tax, so the real gap is a little better for the app than shown." : "Sales tax is left out on both sides.");
  for (const u of r.unmet) notes.push(u.why === "min" ? `An offer did not apply: it needs ${$(u.need)} more food.` : "The buy one, get one offer needs two of that item.");
  if (o.mode === "delivery" && !t.tipKnown) notes.push("No driver tip is included. Add what this person normally tips." + (verdict === "real_deal" ? ` It stays cheaper than the restaurant only if the tip is under ${$(r.diff)}.` : ""));
  if (t.pickupFeeUnknown) notes.push("No service fee was given, so none is counted. Some apps charge one for pickup too, so check the checkout screen." + (verdict === "real_deal" ? ` It stays cheaper than the restaurant only if fees are under ${$(r.diff)}.` : ""));
  if (!r.missing.length) {
    if (!t.source) notes.push("No source was given for the in-store prices. Confirm them before calling this a deal.");
    if (t.same !== true) notes.push("Confirm the in-store prices are for this branch. Chains charge different prices by location.");
  }
  const total = (k) => r.lines.every((i) => has(i.kcal)) ? r.lines.reduce((s, i) => s + i.qty * num(i[k]), 0) : null;
  const food = { kcal: total("kcal"), protein: total("protein"), fiber: total("fiber"), sodium: total("sodium") };
  const but = verdict === "real_deal" ? [o.mode === "delivery" && !t.tipKnown && "BEFORE TIP", t.pickupFeeUnknown && "IF PICKUP HAS NO SERVICE FEE", !t.source && "IF THE IN-STORE PRICES ARE RIGHT"].filter(Boolean) : [];
  return { ...t, r, verdict, label: [LABEL[verdict], ...but].join(", "), needs, notes, food, health: food.kcal ? RD.health(food) : null };
}
function receipt(x, $) {
  const { r, o } = x, a = r.app, s = r.store, out2 = [];
  if (!r.noApp.length) {
    const parts = [
      a.list && `food ${$(a.list)}`,
      a.off && `offers -${$(a.off)}`,
      a.service && `service ${$(a.service)}`,
      a.delivery && `delivery ${$(a.delivery)}`,
      a.small && `small order fee ${$(a.small)}`,
      a.other && `other fees ${$(a.other)}`,
      a.tax && `tax ${$(a.tax)}`,
      a.tip && `tip ${$(a.tip)}`,
      a.gap > 0 && `other charges in the checkout total ${$(a.gap)}`,
      a.gap < 0 && `other discounts in the checkout total -${$(-a.gap)}`,
      a.gift && `gift card saving -${$(a.gift)}`,
      a.credit && `credit -${$(a.credit)}`
    ].filter(Boolean);
    out2.push(`- In the app: **${$(a.total)}** (${parts.join(", ")})${x.missingFees.length ? `, ${list(x.missingFees)} not included` : ""}`);
  }
  if (!r.missing.length) out2.push(`- In the restaurant: **${$(s.total)}** (food ${$(s.food)}${s.tax ? `, tax ${$(s.tax)}` : ""}${s.tip ? `, tip ${$(s.tip)}` : ""})${x.source ? `. Source: ${x.source}` : ""}`);
  if (!r.missing.length && r.markup !== null && Math.abs(r.markup) >= 0.01 && !r.noApp.length) out2.push(`- App menu prices are ${Math.round(Math.abs(r.markup) * 100)}% ${r.markup > 0 ? "higher" : "lower"} than in store before the offer`);
  if (r.lines.length) out2.unshift(`- Order: ${r.lines.map((i) => (i.qty > 1 ? i.qty + " \xD7 " : "") + i.name).join(", ")}`);
  if (x.health !== null) out2.push(`- Food quality ${x.health}/100, about ${Math.round(x.food.kcal)} kcal, ${Math.round(x.food.protein)} g protein, ${Math.round(x.food.fiber)} g fiber, ${Math.round(x.food.sodium)} mg sodium in total (estimates)`);
  return out2;
}
var title = (o) => `${o.store} on ${o.app}, ${o.mode}${o.place ? ` (${o.place})` : ""}`;
function gapText(x, $) {
  const { r } = x;
  if (x.verdict === "need_more_info") return "";
  if (Math.abs(r.diff) < 5e-3) return ": the same price both ways";
  return r.diff > 0 ? `: ${$(r.diff)} less than the restaurant (${Math.round(r.real * 100)}%)` : `: ${$(-r.diff)} more than the restaurant`;
}
function better(x, $) {
  if (x.needs.length) return [];
  return RD.tweaks(x.o).filter((t) => t.diff > x.r.diff).slice(0, 2).map((t) => `- To improve it: ${t.label.replace(/\$([\d.]+)/, (_, n) => $(Number(n)))} \u2192 ${t.diff >= 0 ? `${$(t.diff)} less than the restaurant` : `still ${$(-t.diff)} more than the restaurant`}${t.kind === "pickup" ? ", if pickup has no fees and the same prices and offer apply" : ""}`);
}
function checkDeals({ orders, currency: c }) {
  const cur = c.toUpperCase(), $ = cash(cur);
  const all = orders.map((j, i) => ({ i, ...judge(j, cur) })).sort((a, b) => RANK.indexOf(a.verdict) - RANK.indexOf(b.verdict) || b.r.diff - a.r.diff || a.i - b.i);
  const n = all.filter((x) => x.verdict === "real_deal").length, open = all.filter((x) => x.needs.length).length;
  const head = [`${n} of ${all.length} ${all.length === 1 ? "order is" : "orders are"} a real deal: cheaper in the app than buying the same food in the restaurant, with every known fee, tax and tip counted.`];
  if (open) head.push(`${open} ${open === 1 ? "needs" : "need"} more information first. Get what is listed, then check again. Do not guess it.`);
  const long = all.length > 6, lost = (x) => long && ["fake_deal", "costs_more"].includes(x.verdict);
  const body = all.map((x, i) => lost(x) ? `## ${i + 1}. ${x.label}: ${title(x.o)}${gapText(x, $)}
- App ${$(x.r.app.total)}${x.missingFees.length ? " before fees" : ""}, restaurant ${$(x.r.store.total)}` : [`## ${i + 1}. ${x.label}: ${title(x.o)}${gapText(x, $)}`, ...receipt(x, $), ...better(x, $), ...x.needs.map((s) => `- NEEDED: ${s}`), ...x.notes.map((s) => `- Note: ${s}`)].join("\n"));
  return text([head.join(" "), ...body, "When you answer, show both totals, not just the percent off. Prices and offers change, so tell the person to check the final total before paying."].join("\n\n"));
}
function bestOrder({ spend_up_to, max_of_each, currency: c, ...j }) {
  const cur = c.toUpperCase(), $ = cash(cur);
  const x = toOrder({ ...j, items: j.items.map((i) => ({ ...i, quantity: 1 })), fees: { ...j.fees, checkout_total: void 0, tax: void 0 } }, cur);
  const both = x.o.items.filter((i) => num(i.app) > 0 && num(i.store) > 0);
  if (!both.length) return text(["No item has both an app price and an in-store price, so there is nothing to compare yet.", ...x.notes, "Get in-store prices from the restaurant\u2019s own menu, a call or a photo, never from a delivery app."].join("\n"), true);
  if (has(j.fees?.service_fee) && !has(j.fees?.service_fee_percent)) x.o.fees = { ...x.o.fees, servicePct: "", other: cents(num(x.o.fees.other) + j.fees.service_fee) };
  const b = RD.bestCart(x.o, spend_up_to, max_of_each);
  if (!b || !b.found) return text(`Nothing on this menu fits under ${$(spend_up_to)} with these fees. Raise the limit or try pickup.`);
  const picked = b.order.items.filter((i) => i.qty > 0), { o } = x;
  const again = judge({ ...j, fees: { ...j.fees, checkout_total: void 0, tax: void 0 }, items: picked.map((i) => ({ name: i.name, quantity: i.qty, app_price: i.app, store_price: i.store, calories: i.kcal || void 0, protein_g: i.protein || void 0, fiber_g: i.fiber || void 0, sodium_mg: i.sodium || void 0 })) }, cur);
  const skipped = x.o.items.length - both.length;
  return text([
    `Best order found at ${title(o)} for up to ${$(spend_up_to)}, out of ${b.tried.toLocaleString("en-US")} combinations of up to three different items.`,
    [`## ${again.label}${gapText(again, $)}`, ...receipt(again, $), ...again.needs.map((s) => `- NEEDED: ${s}`), ...again.notes.map((s) => `- Note: ${s}`)].join("\n"),
    ...again.r.diff <= 0 && !again.needs.length ? ["Even the best order costs as much as the restaurant or more. Say so plainly."] : [],
    ...skipped ? [`${skipped} ${skipped === 1 ? "item was" : "items were"} left out for lack of an app price or in-store price.`] : []
  ].join("\n\n"));
}
var homeMeal = object({
  name: string().min(1).max(120),
  meals: array(oneOf(SLOTS)).min(1).max(4),
  diet: dietT.default("any"),
  cost_per_serving: number().min(0).max(1e5),
  calories: number().min(1).max(5e3),
  protein_g: number().min(0).max(500),
  fiber_g: number().min(0).max(200),
  sodium_mg: number().min(0).max(2e4),
  contains: array(string().max(40)).max(20).describe("Allergens and foods people avoid").optional(),
  ingredients: array(object({ name: string().min(1).max(60), quantity: number().min(0).max(1e4), unit: oneOf(["g", "ml", "tbsp", "tsp", "cans", "slices", "piece"]) })).max(20).describe("For one serving").optional()
});
var planDeal = object({
  ...order,
  servings: number().int().min(1).max(30).default(1).describe("How many meals for one person this order makes"),
  meals: array(oneOf(SLOTS)).min(1).max(4).default(["lunch", "dinner"]),
  diet: dietT.default("any").describe("Strictest diet the whole order fits"),
  contains: array(string().max(40)).max(20).describe("Allergens and foods people avoid, if known").optional(),
  can_reorder: boolean().default(false).describe("true if the offer works more than once")
});
var settings = {
  days: number().int().min(1).max(14),
  people: number().int().min(1).max(12),
  meals: array(oneOf(SLOTS)).min(1).max(4),
  budget: amount("Most to spend on the whole plan, for everyone"),
  calories: number().min(800).max(6e3).describe("Per person per day"),
  protein_g: amount("Per person per day", 400),
  diet: dietT,
  avoid: array(string().max(60)).max(30).describe("Allergies and foods to leave out"),
  priority: oneOf(["cheap", "balanced", "healthy"]),
  takeout_meals: number().int().min(0).max(56).describe("How many meals in the plan should be takeout. Leave out to use each deal once.").optional()
};
var dayNote = object({
  day: number().int().min(1).max(14).describe("1 is the first day"),
  takeout: boolean().describe("true for a busy day when they want takeout, false for a day they would rather cook").optional(),
  skip: array(oneOf(SLOTS)).max(4).describe("Meals they are having somewhere else that day").optional(),
  calories: number().min(800).max(8e3).describe("Target for that day only, such as a hard training day").optional(),
  protein_g: amount("Target for that day only", 400)
});
var daily = {
  sodium_mg: number().min(500).max(1e4).describe("Most sodium per person per day, if they have a limit").optional(),
  fiber_g: number().min(5).max(100).describe("Least fiber per person per day, if they have a goal").optional(),
  day_notes: array(dayNote).max(14).describe("What is different about certain days").optional()
};
var planInput = {
  days: settings.days.default(7).describe("1 for a daily plan, 7 for a week"),
  people: settings.people.default(1),
  meals: settings.meals.default(["breakfast", "lunch", "dinner"]),
  start_date: string().regex(/^\d{4}-\d{2}-\d{2}$/).describe("First day, YYYY-MM-DD, in the person\u2019s own time zone").optional(),
  budget: settings.budget,
  calories: settings.calories.default(2e3),
  protein_g: settings.protein_g,
  diet: settings.diet.default("any"),
  avoid: settings.avoid.default([]),
  priority: settings.priority.default("balanced").describe("healthy favors fiber, protein and less salt"),
  takeout_meals: settings.takeout_meals,
  ...daily,
  deals: array(planDeal).max(12).default([]).describe("Orders that check_deals called real deals, with the same numbers. They are checked again here, and ones that are not deals are left out."),
  home_meals: array(homeMeal).max(20).default([]).describe("Meals this person likes to cook. They are preferred over the 21 built-in ones."),
  only_my_meals: boolean().default(false).describe("true to use home_meals and deals only, not the built-in meals"),
  currency,
  home_cost_scale: number().min(0.01).max(1e5).describe("Built-in meals cost US grocery prices in US dollars. Multiply by this to match local prices and currency.").optional(),
  units: oneOf(["us", "metric"]).default("us").describe("For the grocery list")
};
var PlanState = object({
  v: literal(1),
  days: settings.days,
  people: settings.people,
  meals: settings.meals,
  start: string().max(10).optional(),
  budget: settings.budget,
  calories: settings.calories,
  protein: settings.protein_g,
  diet: dietT,
  avoid: settings.avoid,
  priority: settings.priority,
  takeout: number().int().min(0).max(56),
  cur: string().regex(/^[A-Z]{3}$/),
  scale: number().min(0.01).max(1e5),
  units: oneOf(["us", "metric"]),
  builtin: boolean(),
  sodium: daily.sodium_mg,
  fiber: daily.fiber_g,
  notes: daily.day_notes,
  home: array(homeMeal).max(20),
  deals: array(object({
    name: string().max(400),
    restaurant: string().max(120),
    app: string().max(40),
    mode: oneOf(["delivery", "pickup"]),
    cost: number().min(0).max(1e5),
    saves: number().min(-1e5).max(1e5),
    servings: number().int().min(1).max(30),
    kcal: number().min(0).max(1e5).optional(),
    protein: number().min(0).max(1e5).optional(),
    fiber: number().min(0).max(1e5).optional(),
    sodium: number().min(0).max(1e6).optional(),
    diet: dietT,
    meals: settings.meals,
    contains: array(string().max(120)).max(90),
    once: boolean()
  })).max(12),
  grid: array(array(string().regex(/^((home|mine|deal)-\d{1,2}@\d(\.\d{1,2})?)?$/)).min(1).max(4)).min(1).max(14),
  seen: array(string().regex(/^\d{1,2}-[a-z]+-(home|mine|deal)-\d{1,2}$/)).max(200)
});
var poolOf = (s) => [
  ...s.builtin ? HOME.map((m) => ({ ...m, cost: m.cost * s.scale })) : [],
  ...s.home.map((m, i) => ({ id: "mine-" + i, kind: "home", name: one(m.name), slots: m.meals, diet: m.diet, cost: m.cost_per_serving, servings: 1, kcal: m.calories, protein: m.protein_g, fiber: m.fiber_g, sodium: m.sodium_mg, contains: m.contains || [], ing: (m.ingredients || []).map((x) => [one(x.name, 60), x.quantity, x.unit === "piece" ? "" : x.unit]), like: true })),
  ...s.deals.map((d, i) => ({ id: "deal-" + i, kind: "order", name: d.name, slots: d.meals, diet: d.diet, cost: d.cost / d.servings, servings: d.servings, kcal: d.kcal, protein: d.protein, fiber: d.fiber, sodium: d.sodium, contains: d.contains, ing: [], once: d.once, deal: d }))
];
var prefsOf = (s) => ({
  days: s.days,
  people: s.people,
  orders: s.takeout,
  budget: s.budget || 0,
  kcal: s.calories,
  protein: s.protein || 0,
  diet: s.diet,
  avoid: s.avoid,
  slots: s.meals,
  lean: s.priority,
  sodium: s.sodium,
  fiber: s.fiber,
  notes: Object.fromEntries((s.notes || []).filter((n) => n.day <= s.days).map((n) => [n.day - 1, { takeout: n.takeout, skip: n.skip, kcal: n.calories, protein: n.protein_g }]))
});
var cell = (c) => {
  if (!c) return null;
  const [id, x] = c.split("@");
  return { id, x: Number(x) };
};
var unpack = (s) => s.grid.map((row) => Object.fromEntries(s.meals.map((k, i) => [k, cell(row[i])])));
var pack = (g, meals) => g.map((row) => meals.map((k) => row[k] ? `${row[k].id}@${row[k].x}` : ""));
var PORTION = { 0.75: "\xBE portion", 1.25: "1\xBC portions", 1.5: "1\xBD portions" };
var dayName = (s, d) => {
  const t = s.start ? /* @__PURE__ */ new Date(s.start + "T12:00:00Z") : null;
  if (!t || Number.isNaN(t.getTime())) return `Day ${d + 1}`;
  t.setUTCDate(t.getUTCDate() + d);
  return t.toLocaleDateString("en-US", { weekday: "long", month: "short", day: "numeric", timeZone: "UTC" });
};
function qty(g, units) {
  const q = g.qty, up = (n2, step) => Math.ceil(n2 / step - 1e-9) * step;
  if (g.unit === "g") {
    if (units === "metric") return q >= 1e3 ? (q / 1e3).toFixed(1) + " kg" : up(q, 5) + " g";
    const oz = q / 28.35;
    return oz >= 16 ? (oz / 16).toFixed(1) + " lb" : Math.ceil(oz) + " oz";
  }
  if (g.unit === "ml") {
    if (units === "metric") return q >= 1e3 ? (q / 1e3).toFixed(1) + " L" : up(q, 10) + " ml";
    const c = up(q / 240, 0.25);
    return c + (c > 1 ? " cups" : " cup");
  }
  if (g.unit === "tbsp" && q < 1) return Math.ceil(q * 3 - 1e-9) + " tsp";
  const n = Math.ceil(q - 1e-9);
  return n + (g.unit ? " " + (n === 1 ? g.unit.replace(/s$/, "") : g.unit) : "");
}
function showPlan(s, grid, extra2 = []) {
  const $ = cash(s.cur), pool = poolOf(s), by = new Map(pool.map((m) => [m.id, m])), st = RD.stats(grid, pool, prefsOf(s)), notes = [...extra2];
  const prefs = prefsOf(s), salty = [], low = [];
  const lines = grid.map((row, d) => {
    const t = st.days[d], g = RD.target(prefs, s.meals, d), own = prefs.notes[d] || {};
    if (g.sT && t.sodium > g.sT * 1.02) salty.push(dayName(s, d));
    if (g.fT && t.fiber < g.fT * 0.9) low.push(dayName(s, d));
    return [`### ${dayName(s, d)}`, ...s.meals.map((k) => {
      const c = row[k], m = c && by.get(c.id);
      if (own.skip?.includes(k)) return `- ${cap(k)}: eating somewhere else`;
      if (!m) return `- ${cap(k)}: nothing fits these limits`;
      const kc = has(m.kcal) ? `, ${Math.round(m.kcal * c.x)} kcal, ${Math.round(num(m.protein) * c.x)} g protein` : "";
      return `- ${cap(k)}: ${m.name}${m.deal ? ` (${m.deal.restaurant}, ${m.deal.app} ${m.deal.mode})` : ""}${PORTION[c.x] ? `, ${PORTION[c.x]}` : ""}${kc}`;
    }), `- Day total per person: about ${Math.round(t.kcal)} kcal, ${Math.round(t.protein)} g protein, ${Math.round(t.fiber)} g fiber, ${Math.round(t.sodium)} mg sodium${own.kcal || own.protein ? ` (target for these meals: ${Math.round(g.kT)} kcal${g.pT ? `, ${Math.round(g.pT)} g protein` : ""})` : ""}`].join("\n");
  });
  const orders = st.orders.map((o) => {
    const m = by.get(o.id);
    return `- ${dayName(s, o.day)}: ${m.name} from ${m.deal.restaurant} on ${m.deal.app} (${m.deal.mode}), ${$(o.cost)}, ${o.servings} ${o.servings === 1 ? "serving" : "servings"}`;
  });
  const gro = RD.groceries(grid, pool, s.people);
  const avg = (k) => st.days.reduce((a, d) => a + d[k], 0) / st.days.length;
  const score = RD.health({ kcal: avg("kcal"), protein: avg("protein"), fiber: avg("fiber"), sodium: avg("sodium") });
  const saved = st.orders.reduce((a, o) => a + by.get(o.id).deal.saves, 0);
  const share = s.meals.reduce((a, k) => a + RD.SHARE[k], 0);
  if (s.budget && st.total > s.budget + 4e-3) notes.push(`This is ${$(st.total - s.budget)} over the budget. It is the closest fit with these meals. Fewer takeout meals or priority cheap would bring it down.`);
  if (salty.length) notes.push(`Over the sodium limit of ${s.sodium} mg a day${salty.length === grid.length ? " on every day" : ": " + list(salty)}. Ask for sauce on the side or swap those meals.`);
  if (low.length) notes.push(`Below the fiber goal of ${s.fiber} g a day${low.length === grid.length ? " on every day" : ": " + list(low)}.`);
  if (st.spare) notes.push(`${st.spare} takeout ${st.spare === 1 ? "serving is" : "servings are"} left over.`);
  if (st.guessed) notes.push(`${st.guessed} takeout ${st.guessed === 1 ? "meal has" : "meals have"} no nutrition estimate, so ${st.guessed === 1 ? "its" : "their"} calories were assumed and protein, fiber and sodium are not counted.`);
  if (share < 0.9) notes.push(`These meals cover part of the day, about ${Math.round(share * 100)}% of the calorie target.`);
  const unknown = RD.avoidWords(s.avoid).filter((w) => !HOME.some((m) => RD.hits(m, w)));
  if (s.avoid.length) notes.push(`Avoiding: ${s.avoid.join(", ")}. Check labels when shopping${st.orders.length ? ", and ask the restaurant about ingredients and cross-contact before ordering" : ""}. This is not safe to rely on alone for a serious allergy.`);
  if (unknown.length && s.builtin) notes.push(`No built-in meal lists ${list(unknown)}, so check the recipes yourself for ${unknown.length === 1 ? "it" : "them"}.`);
  if (st.orders.length) notes.push("Check each offer is still live and look at the final total on the day.");
  const state = JSON.stringify({ ...s, grid: pack(grid, s.meals) });
  return text([
    `# ${s.days === 1 ? "Plan for the day" : `${s.days}-day plan`} for ${s.people} ${s.people === 1 ? "person" : "people"}`,
    [
      `- Cost: about **${$(st.total)}** (${$(st.home)} food cooked at home, ${$(st.ordered)} takeout)${s.budget ? `, budget ${$(s.budget)}` : ""}`,
      `- Average per person per day: ${Math.round(avg("kcal"))} kcal, ${Math.round(avg("protein"))} g protein, ${Math.round(avg("fiber"))} g fiber, ${Math.round(avg("sodium"))} mg sodium${score === null ? "" : `. Food quality ${score}/100`}`,
      ...st.orders.length ? [`- The takeout costs ${saved >= 0 ? `${$(saved)} less` : `${$(-saved)} more`} than the same food bought in the restaurants`] : []
    ].join("\n"),
    ...lines,
    ...orders.length ? [["## Orders to place", ...orders].join("\n")] : [],
    ...gro.length ? [["## Groceries", gro.map((g) => `${g.name} ${qty(g, s.units)}`).join(", ") + "."].join("\n")] : [],
    ...notes.length ? [["## Notes", ...notes.map((n) => `- ${n}`), "- Home meal costs and all nutrition figures are estimates."].join("\n")] : [],
    `## Plan data
Keep this for change_meal_plan and do not show it to the person.
\`\`\`json
${state}
\`\`\``
  ].join("\n\n"));
}
var spots = (s) => s.days * s.meals.length - (s.notes || []).filter((n) => n.day <= s.days).reduce((t, n) => t + s.meals.filter((k) => n.skip?.includes(k)).length, 0);
function makePlan(a) {
  const cur = a.currency.toUpperCase(), left = [], deals = [];
  if (cur !== "USD" && !a.home_cost_scale && !a.only_my_meals) return text(`The built-in home meals are priced in US dollars. Call again with home_cost_scale: how many ${cur} buy what 1 US dollar of groceries buys in the US. Or set only_my_meals to true and send home_meals.`, true);
  for (const d of a.deals) {
    const x = judge(d, cur), sum = (k) => x.food[k] === null ? void 0 : x.food[k] / d.servings;
    if (!["real_deal", "about_the_same", "worth_the_trip"].includes(x.verdict)) {
      left.push(`Left out ${title(x.o)}: ${x.needs.length ? "it still needs " + x.needs[0][0].toLowerCase() + x.needs[0].slice(1) : `it costs ${cash(cur)(-x.r.diff)} more than the restaurant.`}`);
      continue;
    }
    const names = x.r.lines.map((i) => i.name);
    deals.push({
      name: names.slice(0, 2).join(" and ") + (names.length > 2 ? ` and ${names.length - 2} more` : ""),
      restaurant: x.o.store,
      app: x.o.app,
      mode: x.o.mode,
      cost: x.r.app.total,
      saves: x.r.diff,
      servings: d.servings,
      kcal: sum("kcal"),
      protein: sum("protein"),
      fiber: sum("fiber"),
      sodium: sum("sodium"),
      diet: d.diet,
      meals: d.meals,
      contains: [...names, ...d.contains || []],
      once: !d.can_reorder
    });
  }
  const meals = SLOTS.filter((k) => a.meals.includes(k));
  const s = { v: 1, days: a.days, people: a.people, meals, start: a.start_date, budget: a.budget, calories: a.calories, protein: a.protein_g, diet: a.diet, avoid: a.avoid, priority: a.priority, takeout: 0, sodium: a.sodium_mg, fiber: a.fiber_g, notes: a.day_notes, cur, scale: a.home_cost_scale || 1, units: a.units, builtin: !a.only_my_meals, home: a.home_meals, deals, grid: [], seen: [] };
  const orders = poolOf(s).filter((m) => m.kind === "order"), usable2 = orders.filter((m) => RD.allowed(m, prefsOf(s)) && m.slots.some((k) => meals.includes(k)));
  for (const m of orders.filter((x) => !usable2.includes(x))) left.push(`Left out ${m.deal.restaurant} on ${m.deal.app}: it does not fit the diet, the foods to avoid or the meals in this plan.`);
  const fits = usable2.reduce((n, m) => n + Math.max(1, Math.floor(m.servings / a.people)), 0);
  s.takeout = usable2.length ? Math.min(a.takeout_meals ?? fits, spots(s)) : 0;
  if (num(a.takeout_meals) > s.takeout || usable2.length && num(a.takeout_meals) > fits && usable2.every((m) => m.once)) left.push(`You asked for ${a.takeout_meals} takeout meals, but there are only enough real deals for ${usable2.length ? fits : 0}.`);
  const r = RD.plan(poolOf(s), prefsOf(s));
  if (!spots(s)) return text("Every meal in this plan is marked as eaten somewhere else. Remove some of the skips in day_notes.", true);
  if (!r.grid.some((row) => Object.values(row).some(Boolean))) return text(["No meal fits these limits.", ...left, "Loosen the diet or the foods to avoid, or send home_meals that fit."].join("\n"), true);
  return showPlan(s, r.grid, left);
}
function changePlan(a) {
  let raw2;
  try {
    raw2 = JSON.parse(a.plan);
  } catch {
    return text("The plan data is not complete JSON. Send the whole block under \u201CPlan data\u201D from the last plan, or make a new plan.", true);
  }
  const p = PlanState.safeParse(known(raw2));
  if (!p.success) return text(`The plan data does not look right (${p.error.issues[0].path.join(".") || "plan"}). Send the block under \u201CPlan data\u201D unchanged, or make a new plan.`, true);
  const s = p.data, n = { ...s }, notes = [];
  if (s.grid.length !== s.days || s.grid.some((r) => r.length !== s.meals.length)) return text("The plan data has the wrong number of days or meals. Send it unchanged, or make a new plan.", true);
  const set = { budget: a.budget, calories: a.calories, protein: a.protein_g, diet: a.diet, priority: a.priority, takeout: a.takeout_meals, sodium: a.sodium_mg, fiber: a.fiber_g };
  for (const k in set) if (set[k] !== void 0) n[k] = set[k];
  if (a.also_avoid?.length) n.avoid = [.../* @__PURE__ */ new Set([...s.avoid, ...a.also_avoid])].slice(0, 30);
  if (a.day_notes?.length) n.notes = [...(s.notes || []).filter((x) => !a.day_notes.some((y) => y.day === x.day)), ...a.day_notes].slice(0, 14);
  if (a.add_home_meals?.length) n.home = [...s.home, ...a.add_home_meals].slice(0, 20);
  const pool = poolOf(n), prefs = prefsOf(n), by = new Map(pool.map((m) => [m.id, m]));
  let grid = unpack(s);
  for (const row of grid) for (const k in row) if (row[k] && !by.has(row[k].id)) return text("The plan data names a meal that does not exist. Send it unchanged, or make a new plan.", true);
  const spot = (c) => c.day <= n.days && n.meals.includes(c.meal), wrong2 = [...a.swap || [], ...a.keep || []].filter((c) => !spot(c));
  if (wrong2.length) return text(`This plan has no ${list(wrong2.map((c) => `${c.meal} on day ${c.day}`))}. It has ${n.days} ${n.days === 1 ? "day" : "days"} with ${list(n.meals)}.`, true);
  const orders = Object.values(set).some((v) => v !== void 0) || a.add_home_meals?.length || a.day_notes?.length;
  if (orders) {
    const lock = {};
    for (const c of a.keep || []) {
      const x = grid[c.day - 1][c.meal];
      if (x && RD.allowed(by.get(x.id), prefs)) lock[`${c.day - 1}-${c.meal}`] = x;
      else notes.push(`${cap(c.meal)} on ${dayName(n, c.day - 1)} no longer fits the limits, so it was replaced.`);
    }
    grid = RD.plan(pool, prefs, { lock }).grid;
  }
  const seen = new Set(s.seen);
  const done = /* @__PURE__ */ new Set();
  const change = (d, k, why) => {
    if (done.has(`${d}-${k}`)) return;
    done.add(`${d}-${k}`);
    const old = grid[d][k], tag = `${d + 1}-${k}-`;
    if (old && why === "asked") seen.add(tag + old.id);
    const skip = [...seen].filter((x) => x.startsWith(tag)).map((x) => x.slice(tag.length)), was = old && by.get(old.id);
    const got2 = RD.swap(grid, pool, prefs, d, k, old ? [.../* @__PURE__ */ new Set([...skip, old.id])] : skip);
    if (got2) {
      grid[d] = { ...grid[d], [k]: got2 };
      notes.push(`${dayName(n, d)} ${k}: ${was ? was.name : "nothing"} \u2192 ${by.get(got2.id).name}.`);
    } else {
      if (was && !RD.allowed(was, prefs)) grid[d] = { ...grid[d], [k]: null };
      notes.push(`No other meal fits ${k} on ${dayName(n, d)}. Add one with add_home_meals.`);
    }
  };
  grid.forEach((row, d) => n.meals.forEach((k) => {
    if (row[k] && !RD.allowed(by.get(row[k].id), prefs)) change(d, k, "limits");
  }));
  for (const c of a.swap || []) change(c.day - 1, c.meal, "asked");
  if (!orders && !a.swap?.length && !a.also_avoid?.length) return text("Nothing to change. Say which meals to swap, or give a new budget, priority, diet, calories, protein or food to avoid.", true);
  n.seen = [...seen].slice(-200);
  return showPlan(n, grid, notes);
}
var ADD = {
  "Uber Eats": "Uber Eats: its official connector is in Claude\u2019s connector directory. It shows restaurants and menus in the US. Community servers also exist.",
  DoorDash: "DoorDash: its own tool, dd-cli (github.com/doordash-oss/doordash-cli), lists promotions and previews the full price. It works with assistants that can run commands, and has a waitlist. ChatGPT may offer a DoorDash app. Community servers also exist.",
  Grubhub: "Grubhub: no official server found. The community server github.com/aserper/grubhub-mcp runs on the person\u2019s own computer and reads menus and prices without signing in."
};
function guide(a) {
  const ask = [], linked = (a.connected_apps || []).map((x) => one(x, 40)), missing = Object.keys(ADD).filter((k) => !linked.some((x) => norm(x).includes(norm(k)))), plan = a.goal === "meal_plan", quick = a.depth === "quick";
  if (!a.location) ask.push("Where they are, or where the food should go. Any city works. Use their location only if they have shared it.");
  if (!a.craving && !plan) ask.push("What they feel like eating, or \u201Canything\u201D.");
  if (!a.people) ask.push("How many people are eating.");
  if (!a.avoid) ask.push("Allergies, diet and foods they avoid.");
  if (plan && !a.budget) ask.push("A budget for the plan, and whether cheap, balanced or healthy matters most.");
  if (!a.when) ask.push(plan ? "Whether this is for one day or a week, and when it starts." : "When they want to eat.");
  if (missing.length && a.other_access === "ask") ask.push(`How to look at ${list(missing)}, which ${missing.length === 1 ? "has" : "have"} no connector in this chat. Offer only what you can really do: add a server for it, let you use their browser or computer, paste or screenshot, or skip it. If they are in a hurry, start with what is connected.`);
  const near = a.location ? `near ${one(a.location, 200)}` : "near them";
  const reach = [
    linked.length ? `- Connected (${list(linked)}): use these connectors\u2019 own tools directly. Use everything they offer: address, search, offers, menus, cart and checkout preview.` : "- No food app was named as connected. Look through your own tools for Uber Eats, DoorDash, Grubhub or another food app first, and use any you find directly.",
    ...missing.length && a.other_access === "browser" ? [`- ${list(missing)}: use the browser or computer control the person agreed to. Open the app\u2019s website where they are already signed in. If it asks for a sign-in, a code or a robot check, let them do it. Never ask for or type a password. Read as far as the checkout screen and stop before the button that places the order.`] : [],
    ...missing.length && a.other_access === "paste" ? [`- ${list(missing)}: ask for screenshots or pasted text of the offers page, the menu and the checkout screen.`] : [],
    ...missing.length && a.other_access === "skip" ? [`- ${list(missing)}: skip, and say so in the answer.`] : [],
    ...missing.length && a.other_access === "ask" ? [`- Servers they can add:
${missing.map((k) => "  - " + ADD[k]).join("\n")}
  - Community servers are not made by the apps. Before someone adds one, say that it can act on their account if they sign in, can place real orders, and may break the app\u2019s terms.`] : [],
    "- If they live where other apps are used, such as Deliveroo, Just Eat, Swiggy or Rappi, treat those the same way."
  ];
  const steps = [
    `Set the delivery address on each app, then search ${near}${a.craving ? ` for ${one(a.craving, 200)}` : ""}. ${quick ? "One or two searches on each app is enough for a quick look." : "Do not stop at the first page. On each app open the offers or deals list, then search by the food they want, by at least six kinds of food if they are open to anything, and by places they already like. Look at delivery and pickup. Keep going until an app stops showing new offers, or you have about 10 restaurants with offers from it."}`,
    "Read the small print of each offer: minimum order, biggest discount, which items count, members only, first order only, one use only, and when it ends. Drop offers this person cannot use.",
    "Look up the same restaurants on the other apps. The same dish often has a different price and offer on each.",
    `Shortlist the best ${quick ? "three to five" : "8 to 12"}. For each, take the app price of every item and get the real service fee, delivery fee, tax and total from a cart or checkout preview if you can. Only touch a cart you made, and empty it when you are done. Do not place an order.`,
    "Get in-store prices for the same items at the same branch from the restaurant\u2019s own website or menu, a photo, or a call. Never from a delivery app, a coupon site or memory. If you cannot find one, leave it out and the check gives the break-even price.",
    "Send them all to check_deals, up to 20 in a call. Then try best_order on the two or three best restaurants, since another mix of dishes often saves more.",
    "Answer with the real deals first and both totals for each, then near misses and what would make them work. Say which apps you searched, about how many offers you looked at, and what you could not check. If nothing beats the restaurant, say that plainly.",
    ...plan ? ["Call make_meal_plan with the real deals and their preferences. Use change_meal_plan for swaps, a tighter budget or a healthier week."] : [],
    a.repeat === "daily" || a.repeat === "weekly" ? `They want this ${a.repeat}. Set it up with your own scheduled tasks or reminders if you have them, at a time they choose, and save their preferences in the task. If you have no scheduler, say so and suggest a calendar reminder. This server cannot schedule or remember anything.` : "If they would like this every day or every week, offer to schedule it yourself. Only do it if they say yes.",
    "Place an order only if they ask for that exact order and confirm the final total."
  ];
  return text([
    ask.length ? ["## Ask the person first, in one short message, unless you already know", ...ask.map((x) => `- ${x}`)].join("\n") : "You have what you need. Start searching.",
    ["## How to reach each app", ...reach].join("\n"),
    ["## Then dig in", ...steps.map((x, i) => `${i + 1}. ${x}`)].join("\n"),
    "Making an order healthier: suggest changes the restaurant can really make, such as dressing on the side, grilled instead of fried, extra vegetables or a smaller side, then check again with the new prices."
  ].join("\n\n"));
}
var TOOLS = [
  { name: "how_to_find_deals", title: "How to find real food deals", description: "Start here, unless you are following a Real Deal Meals skill, when someone wants a food delivery or takeout deal, a cheaper order, or a meal plan with takeout in it. Works with the food app connectors already in the chat, and with browser or computer use. Returns what to ask the person, how to reach each app, how to search deeply and what to collect before calling check_deals.", shape: {
    goal: oneOf(["one_order", "meal_plan"]).default("one_order"),
    location: words("City, neighborhood or address, as the person gave it"),
    craving: words("What they want to eat"),
    people: number().int().min(1).max(50).optional(),
    budget: amount("In their currency"),
    avoid: words("Diet, allergies, dislikes"),
    when: words("When they want to eat, or the days to plan"),
    repeat: oneOf(["once", "daily", "weekly"]).default("once"),
    connected_apps: array(string().max(40)).max(10).describe("Food apps whose connectors you can use in this chat. Check your tools first.").optional(),
    other_access: oneOf(["ask", "browser", "paste", "skip"]).default("ask").describe("For apps with no connector: browser covers browser use and computer use. Use ask until the person has chosen."),
    depth: oneOf(["deep", "quick"]).default("deep").describe("quick only if they are in a hurry")
  }, run: guide },
  { name: "check_deals", title: "Check food deals", description: "Is this food order a good deal? Use this every time that comes up, including for one order the person pasted, typed or sent as a screenshot, and before recommending any offer from Uber Eats, DoorDash, Grubhub or another app. Do not work it out yourself. Compares 1 to 20 delivery or pickup orders with buying the same food in the restaurant, counting menu markup, offers, fees, tax and tip, and ranks them. Leave unknown numbers out: it says what is missing and the price that would make it a deal.", shape: {
    orders: array(object(order)).min(1).max(20),
    currency
  }, run: checkDeals },
  { name: "best_order", title: "Build the best order from a menu", description: "Given one restaurant\u2019s menu with app prices and in-store prices, plus its offers and fees, find the order within a spending limit that saves the most against buying in the restaurant.", shape: {
    ...where,
    items: array(object(menuItem)).min(1).max(60).describe("The menu, or the part they like"),
    ...shop,
    spend_up_to: number().min(1).max(1e5).default(40).describe("Most to pay in the app, everything included"),
    max_of_each: number().int().min(1).max(4).default(3),
    currency
  }, run: bestOrder },
  { name: "make_meal_plan", title: "Make a meal plan", description: "Plan 1 to 14 days of meals from real deals and simple home meals, to fit a person\u2019s budget, calories, protein, diet and allergies. Returns the days, the orders to place, a grocery list, cost and nutrition. Works without any deals too.", shape: planInput, run: makePlan },
  { name: "change_meal_plan", title: "Change a meal plan", description: "Swap meals in a plan from make_meal_plan, or rebuild it to be healthier or cheaper or to fit a new budget, diet or allergy. With only swap or also_avoid, the other meals stay the same.", shape: {
    plan: string().min(2).max(6e4).describe("The JSON under \u201CPlan data\u201D in the last plan, unchanged"),
    swap: array(object({ day: number().int().min(1).max(14).describe("1 is the first day"), meal: oneOf(SLOTS) })).max(20).describe("Meals to replace with something else").optional(),
    keep: array(object({ day: number().int().min(1).max(14), meal: oneOf(SLOTS) })).max(56).describe("Meals to hold on to when rebuilding").optional(),
    also_avoid: array(string().max(60)).max(20).describe("More foods to leave out").optional(),
    priority: settings.priority.describe("healthy to make the plan healthier").optional(),
    budget: settings.budget,
    calories: settings.calories.optional(),
    protein_g: settings.protein_g,
    diet: dietT.optional(),
    takeout_meals: settings.takeout_meals,
    add_home_meals: array(homeMeal).max(20).optional(),
    ...daily
  }, run: changePlan }
];
function runTool(tool2, a) {
  try {
    return tool2.run(a);
  } catch (e) {
    console.error(JSON.stringify({ at: "tool", error: String(e?.message || e).slice(0, 200) }));
    return text("Something went wrong in the calculation. Check the numbers and try again.", true);
  }
}

// deals.mjs
var [name, extra] = process.argv.slice(2);
var usable = TOOLS.filter((t) => t.name !== "how_to_find_deals");
var tool = usable.find((t) => t.name === name);
var stop = (m) => {
  console.error(m);
  process.exit(1);
};
if (!tool) stop(`Use: node deals.js <tool> < input.json
Tools:
${usable.map((t) => `- ${t.name}: ${t.description}`).join("\n")}
Add --inputs after a tool name to see what it takes.`);
if (["--inputs", "--help", "-h"].includes(extra)) {
  console.log(JSON.stringify(toJSONSchema(object(tool.shape), { io: "input" })));
  process.exit(0);
}
var raw;
try {
  raw = JSON.parse((0, import_node_fs.readFileSync)(extra || 0, "utf8"));
} catch (e) {
  stop(`${e.code ? "Could not read the input" : "The input is not valid JSON"}: ${e.message}`);
}
var sent = known(raw);
var got = object(tool.shape).safeParse(sent);
var issues = got.success ? unused(sent, got.data) : got.error.issues;
if (issues.length) stop(`Fix these inputs (${name} --inputs lists every field):
` + issues.slice(0, 12).map((i) => `- ${i.path.join(".") || "input"}: ${i.message}`).join("\n"));
var out = runTool(tool, got.data);
console.log(out.content[0].text);
if (out.isError) process.exitCode = 1;
