// Builds the ready-to-use skills, their .zip files, the one-file version and the connector.
// Shared text lives in src/skills/_shared and is copied into each skill, because every skill must work on its own.
import { execFileSync } from 'node:child_process';
import { cpSync, mkdirSync, readFileSync, readdirSync, rmSync, writeFileSync, statSync, utimesSync } from 'node:fs';
import { join, dirname, relative } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = dirname(fileURLToPath(import.meta.url)), src = join(root, 'src/skills'), out = join(root, 'skills'), tmp = join(root, 'mcp/.build'), zips = join(root, 'downloads');
const VERSION = JSON.parse(readFileSync(join(root, 'mcp/package.json'))).version;
const shared = n => readFileSync(join(src, '_shared', n + '.md'), 'utf8');
const walk = d => readdirSync(d, { withFileTypes: true }).flatMap(e => (e.isDirectory() ? walk(join(d, e.name)) : [join(d, e.name)]));
const names = readdirSync(src).filter(n => n !== '_shared' && statSync(join(src, n)).isDirectory()).sort();

for (const d of [out, tmp, zips]) { rmSync(d, { recursive: true, force: true }); mkdirSync(d, { recursive: true }); }
execFileSync(join(root, 'mcp/node_modules/.bin/esbuild'), ['deals.mjs', '--bundle', '--platform=node', '--format=cjs', '--target=node18', '--log-level=warning',
  '--banner:js=// Built from the open source in the Real Deal Meals project (mcp/deals.mjs, src/engine.js). Reads JSON, prints text. No network, no files written.', `--outfile=${join(tmp, 'deals.js')}`], { cwd: join(root, 'mcp'), stdio: 'inherit' });

const WHEN = {
  'finding-deals': 'the full search, step by step. Read it before you search.',
  'real-deal-rules': 'what counts as a deal, how offers mislead, how to bring a price down, and how to do the math.',
  'reaching-the-apps': 'using connected food apps, apps that are not connected, and staying safe in someone’s account.',
  'food-profile': 'what to ask, the defaults, and how to save it for next time.',
  'ready-made-plans': 'the plan versions and their settings.',
};
const served = {};
for (const n of names) {
  const to = join(out, n);
  cpSync(join(src, n), to, { recursive: true, filter: p => !relative(src, p).split('/').includes('evals') });
  mkdirSync(join(to, 'references'), { recursive: true });
  let md = readFileSync(join(to, 'SKILL.md'), 'utf8');
  const inline = md.includes('<!-- finding-deals -->');
  if (inline) md = md.replace('<!-- finding-deals -->', shared('finding-deals').split('\n').slice(2).join('\n').trim());
  writeFileSync(join(to, 'SKILL.md'), md);
  for (const s of ['real-deal-rules', 'reaching-the-apps', 'food-profile', ...(inline || n === 'check-food-deal' ? [] : ['finding-deals'])]) writeFileSync(join(to, 'references', s + '.md'), shared(s));
  const refs = readdirSync(join(to, 'references')).map(f => f.slice(0, -3)).sort((a, b) => Object.keys(WHEN).indexOf(a) - Object.keys(WHEN).indexOf(b));
  writeFileSync(join(to, 'SKILL.md'), md.trimEnd() + '\n\n## Reference files\n\n' + refs.map(r => `- \`references/${r}.md\`: ${WHEN[r]}`).join('\n') + '\n');
  for (const f of walk(to)) served[relative(out, f)] = readFileSync(f, 'utf8'); // the connector does the math itself, so it serves no script
  mkdirSync(join(to, 'scripts')); cpSync(join(tmp, 'deals.js'), join(to, 'scripts/deals.js'));
}
writeFileSync(join(root, 'mcp/skills.generated.mjs'), '// Made by build.mjs from ../src/skills. Do not edit.\nexport const SKILL_FILES = ' + JSON.stringify(served, null, 1) + ';\n');

// One file for assistants that have no skills feature. The person adds it to a chat.
const part = t => t.replace(/^---\n[\s\S]*?\n---\n/, '').replace(/\n## Reference files[\s\S]*$/, '').replace(/^#/gm, '##').replace(/`references\/([a-z-]+)\.md`/g, (_, r) => `the part "${TITLE[r]}"`).replace(/(^|[.!?] )the part "/gm, '$1The part "').replace(/^2\. If this skill has a `scripts` folder.*\n3\. /m, '2. ').trim();
const TITLE = Object.fromEntries(Object.keys(WHEN).map(r => [r, (r === 'ready-made-plans' ? readFileSync(join(src, 'meal-plan-from-deals/references', r + '.md'), 'utf8') : shared(r)).match(/^# (.+)$/m)[1]]));
const ORDER = ['find-real-food-deals', 'check-food-deal', 'meal-plan-from-deals', 'healthy-food-deals', 'food-deal-routine'];
const one = ['# Real Deal Meals', 'Instructions for an AI assistant. The person who added this file wants help finding food app orders that truly cost less than buying the same food at the restaurant, and planning meals around them. Read the job that fits their request, then the parts it names. If they have not asked for anything yet, say in two lines what you can do and ask where they are, how many people are eating and what they cannot eat.',
  ...ORDER.map(n => part(readFileSync(join(src, n, 'SKILL.md'), 'utf8').replace('<!-- finding-deals -->', 'Follow the part "' + TITLE['finding-deals'] + '".'))),
  ...['finding-deals', 'real-deal-rules', 'reaching-the-apps', 'food-profile'].map(r => part(shared(r))), part(readFileSync(join(src, 'meal-plan-from-deals/references/ready-made-plans.md'), 'utf8'))];
mkdirSync(join(root, 'any-assistant'), { recursive: true });
writeFileSync(join(root, 'any-assistant/real-deal-meals.md'), one.join('\n\n').replace(/\n{3,}/g, '\n\n') + '\n');

writeFileSync(join(root, '.claude-plugin/plugin.json'), JSON.stringify({ name: 'real-deal-meals', version: VERSION, description: 'Finds food app orders that truly cost less than the restaurant, and plans meals around them. Works with your own food, health and calendar connectors.', author: { name: 'Real Deal Meals contributors' }, license: 'MIT', keywords: ['food', 'deals', 'meal plan', 'delivery', 'health'] }, null, 2) + '\n');
execFileSync(join(root, 'mcp/node_modules/.bin/esbuild'), ['server.mjs', '--bundle', '--platform=node', '--format=esm', '--target=node22', '--log-level=warning', '--outfile=netlify/server.bundle.mjs'], { cwd: join(root, 'mcp'), stdio: 'inherit' });

// The same date on every file, so that a rebuild without changes gives the same .zip files.
const when = new Date('2026-01-01T00:00:00Z');
const zip = (cwd, items, file) => execFileSync('zip', ['-qX', file, ...items.flatMap(i => (statSync(join(cwd, i)).isDirectory() ? walk(join(cwd, i)).map(f => relative(cwd, f)) : [i])).sort()], { cwd, env: { ...process.env, TZ: 'UTC' } });
for (const f of [...walk(out), join(root, '.claude-plugin/plugin.json')]) utimesSync(f, when, when);
for (const n of names) zip(out, [n], join(zips, n + '.zip'));
zip(root, ['.claude-plugin/plugin.json', 'skills'], join(zips, 'real-deal-meals-plugin.zip'));
rmSync(join(root, 'mcp/public/skills'), { recursive: true, force: true }); cpSync(zips, join(root, 'mcp/public/skills'), { recursive: true });
cpSync(join(root, 'any-assistant/real-deal-meals.md'), join(root, 'mcp/public/real-deal-meals.md'));
rmSync(tmp, { recursive: true, force: true });
console.log(names.length + ' skills, ' + Object.keys(served).length + ' files served, version ' + VERSION);
