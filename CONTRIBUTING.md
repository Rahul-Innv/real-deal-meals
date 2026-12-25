# Contributing

Ideas, fixes and new plan versions are welcome. Open an issue or a pull request.

**Edit these**

- `src/skills/`: the skills. Text that several skills need is in `src/skills/_shared`
- `src/engine.js`, `src/meals.js`: the deal math, the planner and the home meals
- `mcp/`: the connector and the tests

**Do not edit these.** The build makes them: `skills/`, `any-assistant/`, `downloads/`, `.claude-plugin/plugin.json`.

**Before you send a change** (Node 22 or later):

    cd mcp
    npm install
    npm run build
    npm test

**Rules the skills keep**

- A deal is real only when the whole app bill is less than the whole restaurant bill.
- Never guess a price or a fee, and never make a deal work by lowering the driver's tip.
- Go by what a connected app can do, not by its name, so that any food or health app works.
- Never place an order that the person has not approved.
- Never pass health details to a food app.

Please do not post real orders, addresses or health data in an issue.
