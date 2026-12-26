# Real Deal Meals

Helps Claude find food app orders that cost less than buying the same food at the restaurant, and plan your meals around them.

A big discount is often not a deal. Menu prices in the apps can be higher, and fees and a tip come on top. This skill has Claude write out the whole bill both ways, line by line, before it tells you which one is cheaper.

## Try asking

- "Best deal on ramen for two tonight?"
- "Is this a good deal?" with a screenshot of the menu or the checkout
- "Plan our dinners this week under $120, around real deals"
- "I have 700 calories left today. What can I order?"

Claude will ask where you are, how many people are eating and what you cannot eat, if you have not said.

## What it runs, sends and reads

- It is one skill made of written instructions. It has no scripts, hooks, servers, accounts or trackers, and it sends nothing to the maker of this plugin.
- Claude looks up prices in the food apps you have connected, on public menu pages, or in screenshots you add. To see the real fees it may build a test cart, which it empties afterwards. It leaves a cart you started alone.
- It places an order only if you say yes to that exact order.
- If you connect a health app or a calendar and ask Claude to use it, it sets food targets and finds busy nights. Food apps only get the resulting numbers, such as 650 calories, never a condition, medicine or test result.
- It does not read or change Claude's memory. If you want to reuse your details, it writes them out as a short note for you to keep.

## Good to know

Claude does the math in the chat, so check the total in the app before you pay. Nutrition and home cooking costs are estimates, and this is not medical advice. For a serious allergy, ask the restaurant.

If an answer looks wrong, ask Claude to show both bills. For help, [open an issue](https://github.com/Rahul-Innv/real-deal-meals/issues). The [GitHub page](https://github.com/Rahul-Innv/real-deal-meals) has a version for Claude Code with a price calculator.

MIT License. Independent project, not connected with Uber Eats, DoorDash, Grubhub or Anthropic.
