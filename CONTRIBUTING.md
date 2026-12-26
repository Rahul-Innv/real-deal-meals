# Contributing

Ideas, fixes and new plan versions are welcome. Open an issue or a pull request.

**Edit these**

- `src/skills/`: the skills. Text that several skills need is in `src/skills/_shared`
- `src/paste-in.txt`: the short version people paste into a chat. The README holds a copy
- `src/plugin/`: the plugin's own README, icon and store text
- `src/engine.js`, `src/meals.js`: the deal math, the planner and the home meals
- `mcp/`: the connector and the tests

**Do not edit these.** The build makes them: `plugin/`, `claude-directory/`, `any-assistant/`, `downloads/`.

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

**New packages.** Open an issue first. Nothing from outside may go into the skills, and the connector takes only packages with an MIT, ISC, BSD or Apache-2.0 license.

By sending a change you agree to share it under the [MIT License](LICENSE). Please be kind: see the [code of conduct](CODE_OF_CONDUCT.md). Report security problems [privately](SECURITY.md).

Please do not post real orders, addresses or health data in an issue.
