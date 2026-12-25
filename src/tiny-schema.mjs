// The small part of zod that tools.mjs uses, written for this project. build.mjs puts it in the skill script
// instead of zod, so the script is short enough to read and holds no outside code. The connector uses zod itself.
// mcp/test/schema.test.mjs checks that both accept, reject and describe the same inputs.
const kind = v => (v === undefined ? 'nothing' : v === null ? 'null' : Array.isArray(v) ? 'a list' : typeof v === 'number' && !Number.isFinite(v) ? String(v) : typeof v);
const wrong = (path, message) => ({ path, message });

class Schema {
  constructor(read, json, extra) { Object.assign(this, { read, json, checks: [], optional_: false, ...extra }); }
  with(extra) { return Object.assign(Object.create(Schema.prototype), this, extra); }
  check(json, ok, message) { return this.with({ json: { ...this.json, ...json }, checks: [...this.checks, { ok, message }] }); }
  // min and max mean size for a number, and length for text and lists.
  min(n) { return this.size('min', n, v => v >= n, 'at least'); }
  max(n) { return this.size('max', n, v => v <= n, 'at most'); }
  size(side, n, ok, words) {
    const { type } = this.json, number = type === 'number' || type === 'integer', unit = type === 'string' ? ' characters' : type === 'array' ? ' items' : '';
    const key = number ? side + 'imum' : side + (type === 'string' ? 'Length' : 'Items');
    return this.check({ [key]: n }, v => ok(number ? v : v.length), `must be ${words} ${n}${unit}`);
  }
  int() { return this.check({ type: 'integer' }, Number.isSafeInteger, 'must be a whole number'); }
  regex(r) { return this.check({ pattern: r.source }, v => r.test(v), `must match ${r}`); }
  describe(description) { return this.with({ json: { ...this.json, description } }); }
  optional() { return this.with({ optional_: true }); }
  default(value) { return this.with({ optional_: true, start: value, json: { ...this.json, default: value } }); }
  parse(v, path, issues) {
    if (v === undefined && this.optional_) return structuredClone(this.start);
    const before = issues.length, size = x => { for (const c of this.checks) if (!c.ok(x)) issues.push(wrong(path, c.message)); };
    if (Array.isArray(v) && this.json.type === 'array') size(v); // a list of the wrong length is not read any further
    if (issues.length > before) return v;
    const out = this.read(v, path, issues);
    if (issues.length === before && !Array.isArray(v)) size(out);
    return out;
  }
  safeParse(v) { const issues = [], data = this.parse(v, [], issues); return issues.length ? { success: false, error: { issues } } : { success: true, data }; }
}
const basic = (type, ok) => () => new Schema((v, path, issues) => { if (!ok(v)) issues.push(wrong(path, `needs a ${type}, got ${kind(v)}`)); return v; }, { type });

export const string = basic('string', v => typeof v === 'string');
export const number = basic('number', Number.isFinite);
export const boolean = basic('boolean', v => typeof v === 'boolean');
export const literal = value => new Schema((v, path, issues) => { if (v !== value) issues.push(wrong(path, `must be ${value}`)); return v; }, { type: typeof value, const: value });
const oneOf = values => new Schema((v, path, issues) => { if (!values.includes(v)) issues.push(wrong(path, `must be one of: ${values.join(', ')}`)); return v; }, { type: 'string', enum: values });
export { oneOf as enum };
export const array = item => new Schema((v, path, issues) => {
  if (!Array.isArray(v)) { issues.push(wrong(path, `needs a list, got ${kind(v)}`)); return []; }
  return v.map((x, i) => item.parse(x, [...path, i], issues));
}, { type: 'array', items: item.json });
export const object = shape => new Schema((v, path, issues) => {
  if (v === null || typeof v !== 'object' || Array.isArray(v)) { issues.push(wrong(path, `needs a group of values, got ${kind(v)}`)); return {}; }
  const out = {};
  for (const [k, s] of Object.entries(shape)) { const x = s.parse(v[k], [...path, k], issues); if (x !== undefined) out[k] = x; } // unknown names are left out
  return out;
}, { type: 'object', properties: Object.fromEntries(Object.entries(shape).map(([k, s]) => [k, s.json])), ...need(shape) });
const need = shape => { const required = Object.keys(shape).filter(k => !shape[k].optional_); return required.length ? { required } : {}; };
export const toJSONSchema = s => ({ $schema: 'https://json-schema.org/draft/2020-12/schema', ...s.json });
