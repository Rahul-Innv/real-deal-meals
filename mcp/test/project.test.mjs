// Keeps the project ready to share: licenses, sizes, links and versions.
import test from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { existsSync, readFileSync, readdirSync, statSync } from 'node:fs';
import { dirname, join, relative } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('../../', import.meta.url)), at = p => join(root, p), read = p => readFileSync(at(p), 'utf8');
const walk = d => readdirSync(d, { withFileTypes: true }).flatMap(e => (['node_modules', '.git', '.build'].includes(e.name) ? [] : e.isDirectory() ? walk(join(d, e.name)) : [join(d, e.name)]));
const plugin = walk(at('plugin')), skills = readdirSync(at('plugin/skills'));

test('every package has a license that allows sharing', () => {
  const ok = new Set(['MIT', 'ISC', 'Apache-2.0', 'BSD-2-Clause', 'BSD-3-Clause', '0BSD']);
  const all = Object.entries(JSON.parse(read('mcp/package-lock.json')).packages).filter(([k]) => k);
  assert.deepEqual(all.filter(([, p]) => !ok.has(p.license)).map(([k, p]) => `${k}: ${p.license}`), []);
  const notices = read('THIRD-PARTY-NOTICES.md');
  for (const [k, p] of all) if (!p.dev) { const n = k.replace('node_modules/', ''); assert.ok(notices.includes(n) || notices.includes('/' + n.split('/')[1]), `${n} is missing from THIRD-PARTY-NOTICES.md`); }
});
test('the installed skills hold only our own code, and carry the license', () => {
  for (const s of skills) {
    const js = read(`plugin/skills/${s}/scripts/deals.js`), from = [...js.matchAll(/^\/\/ (\S+\.m?js)$/gm)].map(m => m[1]);
    assert.ok(from.length > 2); for (const f of from) assert.ok(existsSync(join(root, 'mcp', f)) && !f.includes('node_modules'), `${s} includes ${f}`);
    assert.deepEqual([...new Set([...js.matchAll(/require\("([^"]+)"\)/g)].map(m => m[1]))], ['node:fs'], 'only reads its input');
    assert.doesNotMatch(js, /\b(fetch|eval|writeFile\w*|child_process)\s*\(/);
    assert.equal(read(`plugin/skills/${s}/LICENSE.txt`), read('LICENSE'));
    assert.match(read(`plugin/skills/${s}/SKILL.md`), /^license: MIT$/m);
  }
  assert.equal(read('plugin/LICENSE'), read('LICENSE'));
});
test('the plugin stays inside the limits of the stores', () => {
  assert.ok(plugin.length < 100);
  for (const f of plugin) { assert.ok(statSync(f).size < 256 * 1024, `${relative(root, f)} is too large`); assert.ok(!readFileSync(f).includes(0), `${relative(root, f)} is not text`); }
  assert.ok(read('plugin/README.md').split(/\s+/).length > 40);
  const ui = JSON.parse(read('plugin/plugin.json')).extensions['com.openai'].interface;
  assert.ok(ui.displayName.length <= 30 && ui.shortDescription.length <= 30 && ui.longDescription.length <= 4000);
  assert.ok(ui.defaultPrompt.length <= 3 && ui.defaultPrompt.every(p => p.length <= 128));
  assert.ok(existsSync(at('plugin/' + ui.logo)) && existsSync(at('plugin/' + ui.composerIcon)));
});
test('every skill shows a calculator command that works as written', () => {
  for (const s of readdirSync(at('plugin/skills'))) {
    const md = read(`plugin/skills/${s}/SKILL.md`), m = md.match(/scripts\/deals\.js (\w+) <<'JSON'\n([\s\S]+?)\nJSON\n/);
    assert.ok(m, s); assert.ok(!md.includes('<!--'), s);
    const r = spawnSync(process.execPath, [at(`plugin/skills/${s}/scripts/deals.js`), m[1]], { input: m[2], encoding: 'utf8' });
    const fields = JSON.parse(spawnSync(process.execPath, [at(`plugin/skills/${s}/scripts/deals.js`), 'check_deals', '--inputs'], { encoding: 'utf8' }).stdout).properties.orders.items.properties.fees.properties;
    for (const [, k] of md.match(/^- Names for `fees`: .*$/m)[0].slice(18).matchAll(/`(\w+)`/g)) assert.ok(fields[k], k);
    assert.equal(r.status, 0, r.stderr); assert.match(r.stdout, /\$4\.85 less/); assert.match(r.stdout, /\$25\.44/);
  }
  assert.ok(!/<!--|deals\.js/.test(read('any-assistant/real-deal-meals.md')));
});
test('the version without a calculator asks for the bills before the verdict', () => {
  assert.doesNotMatch(read('any-assistant/real-deal-meals.md'), /First line: the verdict|Lead with one|1\. One line: total cost|with the calculator|check_deals calculator/);
});
test('the one-skill .zip holds no code, for assistants that refuse skills with scripts', () => {
  const zip = readFileSync(at('downloads/real-deal-meals-one-skill.zip'), 'latin1');
  assert.deepEqual([...new Set(zip.match(/real-deal-meals\/[\w./-]+?\.(?:md|txt|js)/g))].sort(), ['real-deal-meals/LICENSE.txt', 'real-deal-meals/SKILL.md']);
  const about = read('src/one-skill.txt').trim(); assert.ok(about.length <= 1024 && !about.includes('\n') && !about.includes(': '));
});
test("the folder for Claude's plugin directory follows its rules", () => {
  const dir = 'claude-directory/', skill = read(dir + 'skills/real-deal-meals/SKILL.md');
  assert.deepEqual(walk(at(dir)).map(f => relative(at(dir), f).replaceAll('\\', '/')).sort(), ['.claude-plugin/plugin.json', 'LICENSE', 'PRIVACY.md', 'README.md', 'assets/icon.svg', 'skills/real-deal-meals/LICENSE.txt', 'skills/real-deal-meals/SKILL.md'], 'no scripts: only Verified organizations may add them');
  assert.doesNotMatch(skill, /check_deals|best_order|\w+_meal_plan|deals\.js|<!--/, 'names a tool that is not in the folder');
  assert.doesNotMatch(skill, /memory settings|keeps memory|saved profile/, "asks for Claude's memory");
  assert.deepEqual(JSON.parse(read(dir + '.claude-plugin/plugin.json')), JSON.parse(read('plugin/.claude-plugin/plugin.json')));
});
test('each store list points at the plugin', () => {
  for (const f of ['.claude-plugin/marketplace.json', '.cursor-plugin/marketplace.json']) {
    const [p, more] = JSON.parse(read(f)).plugins; assert.equal(more, undefined);
    assert.equal(p.name, JSON.parse(read(join(p.source, f.replace('marketplace', 'plugin')))).name, f);
  }
});
test('one version everywhere, and it is in the changelog', () => {
  const v = JSON.parse(read('mcp/package.json')).version;
  for (const f of ['plugin/plugin.json', 'plugin/.claude-plugin/plugin.json', 'plugin/.cursor-plugin/plugin.json', 'mcp/package-lock.json']) assert.equal(JSON.parse(read(f)).version, v, f);
  assert.ok(read('CHANGELOG.md').includes(`## [${v}] - `));
});
test('the paste-in text is the same in the README and fits any chat', () => {
  const t = read('src/paste-in.txt').trim();
  assert.ok(t.length < 2000); assert.ok(read('README.md').includes('```text\n' + t + '\n```')); assert.equal(read('any-assistant/paste-in.txt').trim(), t);
});
test('links between files work', () => {
  for (const f of walk(root).filter(f => f.endsWith('.md') && !f.includes('/src/')))
    for (const [, to] of readFileSync(f, 'utf8').replace(/```[\s\S]*?```/g, '').matchAll(/\]\((?!https?:|#|mailto:)([^)#\s]+)/g)) assert.ok(existsSync(join(dirname(f), to)), `${relative(root, f)} links to ${to}`);
  const own = 'https://github.com/Rahul-Innv/real-deal-meals/';
  for (const [, to] of read('README.md').matchAll(new RegExp(own + '(?:raw|blob)/main/([^)\\s"]+)', 'g'))) assert.ok(existsSync(at(to)), `README links to ${to}`);
});
