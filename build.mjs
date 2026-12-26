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
// There is no calculator in this version. An assistant that writes its verdict before the math often gets it wrong and then bends the math to fit, so here the bills come first. The same goes for a meal plan and its grocery list.
const BY_HAND = [
  ['4. **Run `check_deals`** with the calculator, even for one simple order. Take the totals in your answer from its result.', '4. **Work out both bills by hand**, even for one simple order, as the part "What counts as a real deal" shows. Compare the food total with the offer\'s minimum first. If it is lower, even by a dollar, the offer does not apply: write $0 for it. Never fill in a price, a fee or a tax rate that nobody gave you.'],
  [' The tool lists the changes that help.', ''],
  ['First line: the verdict and the difference. Use one of these.', 'Begin with the two bills, line by line, each with its total. Write nothing about savings or a verdict above them. Under the two totals, subtract one from the other and give the verdict with that difference. Use one of these.'],
  ['Then the two totals side by side, what the menu markup is, and the best single change with its new total. Keep it under ten lines for one order.', 'Then what the menu markup is, and the best single change with its new total. Keep it short.'],
  ['Lead with one pick. Then a short table, best first, with only orders that were checked.', 'Work out both bills for each order first. Begin the answer with a short table, best first, with only orders you worked out. Name your pick under the table, with the numbers from its row.'],
  ['> **Best deal: [items] from [restaurant], [pickup or delivery] on [app], $X.** The same food is $Y at the restaurant, so you save $Z. Use the offer "[name]".\n>\n> | Order | App total | Restaurant total | You save |\n> |---|---|---|---|\n\nAfter the table, in a few lines:', '> | Order | App total | Restaurant total | You save |\n> |---|---|---|---|\n>\n> **Best deal: [items] from [restaurant], [pickup or delivery] on [app], $X.** The same food is $Y at the restaurant, so you save $Z. Use the offer "[name]".\n\nThen, in a few lines:'],
  ['Lead with one order. Give the price against the restaurant, then the fit:', 'Write out both bills for the order first. Then give the price against the restaurant, then the fit:'],
  ["1. One line: total cost, number of takeout meals, and what the takeout saves against the restaurant.\n2. The week as a table, one row a day. Mark takeout meals with the app and restaurant.\n3. Orders to place: day, items, app, offer, price, and \"check the offer is still live\".\n4. Grocery list, grouped by part of the store.\n",
    "Write it in this order. A total written before the list is often wrong.\n\n1. Grocery list, grouped by part of the store, with a price on every line. Under each group, write its subtotal as a sum, such as \"$2.50 + $0.75 = $3.25\". Then add the subtotals in one line to get the grocery total.\n2. Orders to place: day, items, app, offer, price, and \"check the offer is still live\".\n3. The week as a table, one row a day. Mark takeout meals with the app and restaurant. The home meals in the table must add up to the grocery total.\n4. The total: the grocery total plus the orders, written as a sum. Add the number of takeout meals and what they save against the restaurant.\n"],
  ['Use the Real Deal Meals skills, and check every\norder with their check_deals calculator, not in your head.', 'For every order, write out both bills\nline by line before you call it a deal.'],
];
const swap = (text, list) => list.reduce((s, [from, to]) => { if (s.split(from).length !== 2) throw new Error('This line should be there once: ' + from); return s.replace(from, () => to); }, text);
const byHand = swap(one.join('\n\n').replace(/\n{3,}/g, '\n\n') + '\n', BY_HAND);
writeFileSync(join(root, 'any-assistant/real-deal-meals.md'), byHand);
cpSync(join(root, 'src/paste-in.txt'), join(root, 'any-assistant/paste-in.txt'));
// The same file as one skill with no script, for assistants that refuse a skill that holds code. The chat in the Gemini app does.
const solo = join(tmp, 'real-deal-meals'); mkdirSync(solo);
writeFileSync(join(solo, 'SKILL.md'), `---\nname: real-deal-meals\ndescription: ${readFileSync(join(root, 'src/one-skill.txt'), 'utf8').trim()}\nlicense: MIT\n---\n\n` + readFileSync(join(root, 'any-assistant/real-deal-meals.md'), 'utf8'));
cpSync(join(root, 'LICENSE'), join(solo, 'LICENSE.txt'));

// One folder that Claude (.claude-plugin), ChatGPT and Codex (plugin.json) and Cursor (.cursor-plugin) can all read.
const REPO = 'https://github.com/Rahul-Innv/real-deal-meals';
const about = { name: 'real-deal-meals', version: VERSION, description: 'Finds food app orders that truly cost less than the restaurant, and plans meals around them. Works with your own food, health and calendar connectors.', author: { name: 'Rahul-Innv', url: 'https://github.com/Rahul-Innv' }, homepage: REPO, repository: REPO, license: 'MIT', keywords: ['food', 'deals', 'meal plan', 'delivery', 'health'] };
const save = (f, o) => { mkdirSync(dirname(f), { recursive: true }); writeFileSync(f, JSON.stringify(o, null, 2) + '\n'); };
// Claude's directory reads the icon and the links for the listing. See https://code.claude.com/docs/en/plugins/manifest-reference#directory-listing-fields
const forClaude = { ...about, displayName: 'Real Deal Meals', icon: './assets/icon.svg', documentationUrl: REPO + '#readme', supportUrl: REPO + '/issues', privacyPolicyUrl: REPO + '/blob/main/PRIVACY.md' };
save(join(plugin, '.claude-plugin/plugin.json'), forClaude);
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

// Claude's plugin directory takes scripts only from Verified organizations, so it gets a folder of its own with the one skill that has none.
// It cannot name tools that are not in the folder, and the directory does not let a plugin use Claude's memory: https://support.claude.com/en/articles/13145358
const IN_DIRECTORY = [
  ['The best food total for it, and what to order. Use `best_order` |', 'The best food total for it, and what to order. Try a few mixes of dishes |'],
  ['| Input | Default | Tool setting |', '| Input | Default | Short name |'],
  ['| Meals they like to cook | 21 built-in meals |', '| Meals they like to cook | Simple meals most people know |'],
  ['3. Check them with `check_deals`. Only real deals go in the plan.', '3. Write out both bills for each one. Only real deals go in the plan.'],
  ["4. Run `make_meal_plan` with the settings above, even for a few days. It adds up the cost, each day's calories and one grocery list, and keeps allergens out. For each deal give `servings` (how many meals it makes for one person), nutrition estimates and `contains` for allergens. If you cannot run it, build the plan by hand: put the deals on the right nights, fill the rest with simple home meals they would eat, then add up the cost and each day's calories. Put a price beside every line of the grocery list and add the lines up. That sum is the cost of the home meals, so the list, the table and the total must agree.", "4. Build the plan with the inputs above: put the deals on the right nights and fill the rest with simple home meals they would eat. Count how many meals each deal makes, and check every meal for the foods they cannot eat. Then add up the cost and each day's calories, and write one grocery list. Put a price beside every line of the grocery list and add the lines up. That sum is the cost of the home meals, so the list, the table and the total must agree."],
  ['Fix it with `change_meal_plan` before you show it.', 'Fix it before you show it.'],
  ['| The app shows | Food target | Tool setting |', '| The app shows | Food target | Short name |'],
  ['5. Run `check_deals` with the final items, and put the nutrition in the item fields. A change can alter the price.', '5. Write out both bills with the final items. A change can alter the price.'],
  ['For several days, use `make_meal_plan` with the settings above and `priority: healthy`.', 'For several days, make a meal plan with these targets and `priority: healthy`.'],
  ['Use their food profile if there is one.', 'Use their food profile if they paste one.'],
  ['8. **Check them all together** with `check_deals`, up to 20 in one call. Then run `best_order` on the best two or three restaurants, since a different mix of dishes often saves more.', '8. **Check every one.** Write out both bills for each. Then try other mixes of dishes at the best two or three restaurants, since a different mix often saves more.'],
  ['Use the first of these that you have:\n\n1. The **Real Deal Meals connector**: `check_deals`, `best_order`, `make_meal_plan`, `change_meal_plan`.\n2. By hand, using the two bills above. Write out every line for both sides.', 'Use the two bills above. Write out every line for both sides.'],
  ['The tools matter because fees, caps and tax interact, and a mental estimate often calls a losing order a deal.', 'Write it all out because fees, caps and tax interact, and a mental estimate often calls a losing order a deal.'],
  ['Use what the person has already told you, in this chat, in a saved profile or in their memory settings.', 'Use what the person has already told you in this chat.'],
  ['### Saving it\n\nIf they use this often, offer to save the profile where their assistant keeps memory or project notes, and save it only if they say yes. Leave out health details, full addresses and payment details unless they ask you to keep them.', '### Using it again\n\nIf they use this often, offer to write the profile out as a short note that they can keep and paste into a new chat. Do not look for it or save it anywhere yourself. Leave out health details, full addresses and payment details.'],
  ['Settings are for `make_meal_plan`. Change anything the person asks for.', 'The settings are the short names from the part "Meal plan from real deals". Change anything the person asks for.'],
  ['To change an existing plan, call `change_meal_plan` with `priority: healthy` and `keep` for the meals they like.', 'To change an existing plan, keep the meals they like and swap the others.'],
];
const listed = join(root, 'claude-directory');
rmSync(listed, { recursive: true, force: true }); cpSync(solo, join(listed, 'skills/real-deal-meals'), { recursive: true });
writeFileSync(join(listed, 'skills/real-deal-meals/SKILL.md'), swap(readFileSync(join(solo, 'SKILL.md'), 'utf8'), IN_DIRECTORY));
save(join(listed, '.claude-plugin/plugin.json'), forClaude);
mkdirSync(join(listed, 'assets')); cpSync(join(root, 'src/plugin/icon.svg'), join(listed, 'assets/icon.svg'));
cpSync(join(root, 'src/plugin/claude-directory-README.md'), join(listed, 'README.md'));
for (const f of ['LICENSE', 'PRIVACY.md']) cpSync(join(root, f), join(listed, f));
execFileSync(join(root, 'mcp/node_modules/.bin/esbuild'), ['server.mjs', '--bundle', '--platform=node', '--format=esm', '--target=node22', '--log-level=warning', '--outfile=netlify/server.bundle.mjs'], { cwd: join(root, 'mcp'), stdio: 'inherit' });

// The same date on every file, so that a rebuild without changes gives the same .zip files.
const when = new Date('2026-01-01T00:00:00Z');
const zip = (cwd, items, file) => execFileSync('zip', ['-qX', file, ...items.flatMap(i => (statSync(join(cwd, i)).isDirectory() ? walk(join(cwd, i)).map(f => relative(cwd, f)) : [i])).sort()], { cwd, env: { ...process.env, TZ: 'UTC' } });
for (const f of [...walk(plugin), ...walk(solo)]) utimesSync(f, when, when);
for (const n of names) zip(out, [n], join(zips, n + '.zip'));
zip(plugin, readdirSync(plugin), join(zips, 'real-deal-meals-plugin.zip'));
zip(tmp, ['real-deal-meals'], join(zips, 'real-deal-meals-one-skill.zip'));
rmSync(join(root, 'mcp/public/skills'), { recursive: true, force: true }); cpSync(zips, join(root, 'mcp/public/skills'), { recursive: true });
cpSync(join(root, 'any-assistant/real-deal-meals.md'), join(root, 'mcp/public/real-deal-meals.md'));
rmSync(tmp, { recursive: true, force: true });
console.log(names.length + ' skills, ' + Object.keys(served).length + ' files served, version ' + VERSION);
