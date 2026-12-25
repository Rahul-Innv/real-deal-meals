// Serves the tools in tools.mjs, and the skills in ../src/skills, to any assistant that speaks MCP.
import { createMcpHandler, McpServer } from '@modelcontextprotocol/server';
import { SkillsExtension, memorySkillFiles } from '@modelcontextprotocol/server/ext/skills';
import * as z from 'zod';
import { INSTRUCTIONS, TOOLS, input, runTool } from './tools.mjs';
import { SKILL_FILES } from './skills.generated.mjs';
import about from './package.json' with { type: 'json' };

const hour = { ttlMs: 3600000, cacheScope: 'public' };
const skills = await SkillsExtension.load(memorySkillFiles(SKILL_FILES), { strict: true, cacheHint: hour });

export function createServer() {
  const server = new McpServer({ name: 'real-deal-meals', title: 'Real deal meals', version: about.version }, { instructions: INSTRUCTIONS, extensions: [skills] });
  const hints = { readOnlyHint: true, destructiveHint: false, idempotentHint: true, openWorldHint: false };
  for (const t of TOOLS) server.registerTool(t.name, { title: t.title, description: t.description, inputSchema: input(t.shape, t.name !== 'how_to_find_deals'), annotations: { title: t.title, ...hints } }, async a => runTool(t, a));

  const say = t => ({ messages: [{ role: 'user', content: { type: 'text', text: t } }] });
  server.registerPrompt('find_real_deals', { title: 'Find real food deals', description: 'Search your food apps for orders that beat the restaurant’s own prices', argsSchema: z.object({ location: z.string().max(200).optional(), craving: z.string().max(200).optional() }) },
    ({ location, craving }) => say(`Find me food delivery or pickup deals${location ? ` near ${location}` : ''}${craving ? ` for ${craving}` : ''} that really cost less than going to the restaurant. Start with how_to_find_deals, use every food app connector I have directly, ask how I want to handle the ones that are missing, dig deep, and check them with check_deals before you recommend anything.`));
  server.registerPrompt('plan_my_meals', { title: 'Plan my meals', description: 'A daily or weekly meal plan built around real deals', argsSchema: z.object({ days: z.string().max(20).optional(), goal: z.string().max(200).optional() }) },
    ({ days, goal }) => say(`Make me a meal plan${days ? ` for ${days}` : ''}${goal ? `. What matters to me: ${goal}` : ''}. Start with how_to_find_deals with goal meal_plan, ask me what you need to know, use real deals from the food apps I have connected, and fill in the rest with simple home meals.`));
  return server;
}

export const handler = createMcpHandler(() => createServer(), { maxRequestBodySize: 256 * 1024, onerror: e => console.error(JSON.stringify({ at: 'mcp', error: String(e?.message || e).slice(0, 200) })) });
