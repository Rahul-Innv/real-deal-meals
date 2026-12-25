// Builds the plugin folder with the ready-to-use skills, the .zip files, the one-file version and the connector.
// Shared text lives in src/skills/_shared and is copied into each skill, because every skill must work on its own.
import { execFileSync } from 'node:child_process';
import { cpSync, mkdirSync, readFileSync, readdirSync, rmSync, writeFileSync, statSync, utimesSync } from 'node:fs';
import { join, dirname, relative } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = dirname(fileURLToPath(import.meta.url)), src = join(root, 'src/skills'), plugin = join(root, 'plugin'), out = join(plugin, 'skills'), tmp = join(root, 'mcp/.build'), zips = join(root, 'downloads');
const VERSION = JSON.parse(readFileSync(join(root, 'mcp/package.json'))).version;
const shared = n => readFileSync(join(src, '_shared', n + '.md'), 'utf8');
const walk = d => readdirSync(d, { withFileTypes: true }).flatMap(e => (e.isDirectory() ? walk(join(d, e.name)) : [join(d, e.name)]));
const names = readdirSync(src).filter(n => n !== '_shared' && statSync(join(src, n)).isDirectory()).sort();

for (const d of [plugin, out, tmp, zips]) { rmSync(d, { recursive: true, force: true }); mkdirSync(d, { recursive: true }); }
// The script uses src/tiny-schema.mjs in place of zod, so what people install holds only this project's own code.
execFileSync(join(root, 'mcp/node_modules/.bin/esbuild'), ['deals.mjs', '--bundle', '--alias:zod=../src/tiny-schema.mjs', '--platform=node', '--format=cjs', '--target=node18', '--log-level=warning',
  '--banner:js=// Real Deal Meals, https://github.com/Rahul-Innv/real-deal-meals. MIT License, see LICENSE.txt.\n// Built by build.mjs from mcp/deals.mjs, mcp/tools.mjs and src. Reads JSON, prints text. No network, no files written.', `--outfile=${join(tmp, 'deals.js')}`], { cwd: join(root, 'mcp'), stdio: 'inherit' });

const WHEN = {
  'finding-deals': 'the full search, step by step. Read it before you search.',
  'real-deal-rules': 'what counts as a deal, how offers mislead, how to bring a price down, and how to do the math.',
  'reaching-the-apps': 'using connected food apps, apps that are not connected, and staying safe in someone’s account.',
  'food-profile': 'what to ask, the defaults, and how to save it for next time.',
  'ready-made-plans': 'the plan versions and their settings.',
};
const served = {}, CALC = '<!-- calculator -->';
for (const n of names) {
  const to = join(out, n);
  cpSync(join(src, n), to, { recursive: true, filter: p => !relative(src, p).split('/').includes('evals') });
  mkdirSync(join(to, 'references'), { recursive: true });
  let md = readFileSync(join(to, 'SKILL.md'), 'utf8');
  const inline = md.includes('<!-- finding-deals -->');
  if (inline) md = md.replace('<!-- finding-deals -->', shared('finding-deals').split('\n').slice(2).join('\n').trim());
  for (const s of ['real-deal-rules', 'reaching-the-apps', 'food-profile', ...(inline || n === 'check-food-deal' ? [] : ['finding-deals'])]) writeFileSync(join(to, 'references', s + '.md'), shared(s));
  const refs = readdirSync(join(to, 'references')).map(f => f.slice(0, -3)).sort((a, b) => Object.keys(WHEN).indexOf(a) - Object.keys(WHEN).indexOf(b));
  const finish = calculator => {
    if (md.split(CALC).length !== 2) throw new Error(`${n} needs one ${CALC} line`);
    writeFileSync(join(to, 'SKILL.md'), md.replace(CALC, () => calculator).trimEnd() + '\n\n## Reference files\n\n' + refs.map(r => `- \`references/${r}.md\`: ${WHEN[r]}`).join('\n') + '\n');
  };
  finish('## Use the calculator\n\nDo the price math with this connector\'s tools, for every order, even when it looks easy: `check_deals`, `best_order`, `make_meal_plan` and `change_meal_plan`. Leave out any number you do not know.');
  for (const f of walk(to)) served[relative(out, f)] = readFileSync(f, 'utf8'); // the connector does the math itself, so it serves no script
  finish(shared('calculator').trim());
  mkdirSync(join(to, 'scripts')); cpSync(join(tmp, 'deals.js'), join(to, 'scripts/deals.js'));
  cpSync(join(root, 'LICENSE'), join(to, 'LICENSE.txt')); // each skill can be installed alone, so each carries the license
}
writeFileSync(join(root, 'mcp/skills.generated.mjs'), '// Made by build.mjs from ../src/skills. Do not edit.\nexport const SKILL_FILES = ' + JSON.stringify(served, null, 1) + ';\n');

// One file for assistants that have no skills feature. The person adds it to a chat.
const part = t => t.replace(/^---\n[\s\S]*?\n---\n/, '').replace(/\n## Reference files[\s\S]*$/, '').replace('<!-- calculator -->\n\n', '').replace(/^#/gm, '##').replace(/`references\/([a-z-]+)\.md`/g, (_, r) => `the part "${TITLE[r]}"`).replace(/(^|[.!?] )the part "/gm, '$1The part "').replace(/^2\. If this skill has a `scripts` folder.*\n3\. /m, '2. ').trim();
const TITLE = Object.fromEntries(Object.keys(WHEN).map(r => [r, (r === 'ready-made-plans' ? readFileSync(join(src, 'meal-plan-from-deals/references', r + '.md'), 'utf8') : shared(r)).match(/^# (.+)$/m)[1]]));
const ORDER = ['find-real-food-deals', 'check-food-deal', 'meal-plan-from-deals', 'healthy-food-deals', 'food-deal-routine'];
const one = ['# Real Deal Meals', 'Instructions for an AI assistant. The person who added this file wants help finding food app orders that truly cost less than buying the same food at the restaurant, and planning meals around them. Read the job that fits their request, then the parts it names. If they have not asked for anything yet, say in two lines what you can do and ask where they are, how many people are eating and what they cannot eat.',
  ...ORDER.map(n => part(readFileSync(join(src, n, 'SKILL.md'), 'utf8').replace('<!-- finding-deals -->', 'Follow the part "' + TITLE['finding-deals'] + '".'))),
  ...['finding-deals', 'real-deal-rules', 'reaching-the-apps', 'food-profile'].map(r => part(shared(r))), part(readFileSync(join(src, 'meal-plan-from-deals/references/ready-made-plans.md'), 'utf8'))];
mkdirSync(join(root, 'any-assistant'), { recursive: true });
one.push('MIT License, copyright (c) 2026 Rahul-Innv and Real Deal Meals contributors. Source: https://github.com/Rahul-Innv/real-deal-meals');
writeFileSync(join(root, 'any-assistant/real-deal-meals.md'), one.join('\n\n').replace(/\n{3,}/g, '\n\n') + '\n');
cpSync(join(root, 'src/paste-in.txt'), join(root, 'any-assistant/paste-in.txt'));

// One folder that Claude (.claude-plugin), ChatGPT and Codex (plugin.json) and Cursor (.cursor-plugin) can all read.
const REPO = 'https://github.com/Rahul-Innv/real-deal-meals';
const about = { name: 'real-deal-meals', version: VERSION, description: 'Finds food app orders that truly cost less than the restaurant, and plans meals around them. Works with your own food, health and calendar connectors.', author: { name: 'Rahul-Innv', url: 'https://github.com/Rahul-Innv' }, homepage: REPO, repository: REPO, license: 'MIT', keywords: ['food', 'deals', 'meal plan', 'delivery', 'health'] };
const save = (f, o) => { mkdirSync(dirname(f), { recursive: true }); writeFileSync(f, JSON.stringify(o, null, 2) + '\n'); };
save(join(plugin, '.claude-plugin/plugin.json'), { ...about, displayName: 'Real Deal Meals' });
save(join(plugin, '.cursor-plugin/plugin.json'), { ...about, author: { name: about.author.name }, displayName: 'Real Deal Meals', logo: 'assets/icon.svg', skills: './skills/' });
save(join(plugin, 'plugin.json'), { $schema: 'https://agent-plugins.org/schemas/1.0.0/plugin.schema.json', ...about, extensions: { 'com.openai': { interface: {
  displayName: 'Real Deal Meals', shortDescription: 'Food deals that truly save',
  longDescription: readFileSync(join(root, 'src/plugin/listing.txt'), 'utf8').trim(),
  developerName: 'Rahul-Innv', category: 'Productivity', capabilities: ['Find food deals', 'Check an order', 'Plan meals'],
  websiteURL: REPO, supportURL: REPO + '/issues', privacyPolicyURL: REPO + '/blob/main/PRIVACY.md',
  defaultPrompt: ['Find me a real deal on dinner tonight.', 'Is this order a good deal?', 'Plan our meals this week around real deals.'],
  brandColor: '#B87F00', logo: './assets/icon.svg', composerIcon: './assets/icon.svg',
} } } });
cpSync(join(root, 'src/plugin/README.md'), join(plugin, 'README.md')); cpSync(join(root, 'src/plugin/icon.svg'), join(plugin, 'assets/icon.svg'));
for (const f of ['LICENSE', 'PRIVACY.md']) cpSync(join(root, f), join(plugin, f));
execFileSync(join(root, 'mcp/node_modules/.bin/esbuild'), ['server.mjs', '--bundle', '--platform=node', '--format=esm', '--target=node22', '--log-level=warning', '--outfile=netlify/server.bundle.mjs'], { cwd: join(root, 'mcp'), stdio: 'inherit' });

// The same date on every file, so that a rebuild without changes gives the same .zip files.
const when = new Date('2026-01-01T00:00:00Z');
const zip = (cwd, items, file) => execFileSync('zip', ['-qX', file, ...items.flatMap(i => (statSync(join(cwd, i)).isDirectory() ? walk(join(cwd, i)).map(f => relative(cwd, f)) : [i])).sort()], { cwd, env: { ...process.env, TZ: 'UTC' } });
for (const f of walk(plugin)) utimesSync(f, when, when);
for (const n of names) zip(out, [n], join(zips, n + '.zip'));
zip(plugin, readdirSync(plugin), join(zips, 'real-deal-meals-plugin.zip'));
rmSync(join(root, 'mcp/public/skills'), { recursive: true, force: true }); cpSync(zips, join(root, 'mcp/public/skills'), { recursive: true });
cpSync(join(root, 'any-assistant/real-deal-meals.md'), join(root, 'mcp/public/real-deal-meals.md'));
rmSync(tmp, { recursive: true, force: true });
console.log(names.length + ' skills, ' + Object.keys(served).length + ' files served, version ' + VERSION);
