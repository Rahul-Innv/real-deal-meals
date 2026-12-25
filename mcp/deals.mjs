// Runs the same tools without the connector: node deals.mjs check_deals < order.json
import { readFileSync } from 'node:fs';
import * as z from 'zod';
import { TOOLS, known, runTool, unused } from './tools.mjs';

const [name, extra] = process.argv.slice(2), usable = TOOLS.filter(t => t.name !== 'how_to_find_deals'), tool = usable.find(t => t.name === name);
const stop = m => { console.error(m); process.exit(1); };
if (!tool) stop(`Use: node deals.js <tool> < input.json\nTools:\n${usable.map(t => `- ${t.name}: ${t.description}`).join('\n')}\nAdd --inputs after a tool name to see what it takes.`);
if (['--inputs', '--help', '-h'].includes(extra)) { console.log(JSON.stringify(z.toJSONSchema(z.object(tool.shape), { io: 'input' }))); process.exit(0); }
let raw; try { raw = JSON.parse(readFileSync(extra || 0, 'utf8')); } catch (e) { stop(`${e.code ? 'Could not read the input' : 'The input is not valid JSON'}: ${e.message}`); }
const sent = known(raw), got = z.object(tool.shape).safeParse(sent), issues = got.success ? unused(sent, got.data) : got.error.issues;
if (issues.length) stop(`Fix these inputs (${name} --inputs lists every field):\n` + issues.slice(0, 12).map(i => `- ${i.path.join('.') || 'input'}: ${i.message}`).join('\n'));
const out = runTool(tool, got.data);
console.log(out.content[0].text);
if (out.isError) process.exitCode = 1;
