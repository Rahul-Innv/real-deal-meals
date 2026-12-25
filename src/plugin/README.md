# Real Deal Meals

Five skills that help your AI assistant find food app orders that cost less than buying the same food at the restaurant, and plan your meals around them.

| Skill | Ask something like |
|---|---|
| find-real-food-deals | "Best deal on ramen tonight?" |
| check-food-deal | "Is this a good deal?" with a screenshot |
| meal-plan-from-deals | "Plan our week under $200" |
| healthy-food-deals | "What can I still eat today?" |
| food-deal-routine | "Do this every Sunday" |

In Claude Code, this installs it:

    /plugin install real-deal-meals --marketplace Rahul-Innv/real-deal-meals

## What it runs, sends and reads

- Each skill has one script, `scripts/deals.js`. It does the price math with Node.js 18 or later. It reads the numbers it is given and prints text. It does not use the internet, write files or run anything else.
- The skills hold no accounts, keys, trackers or hidden steps. They send nothing to the makers of this plugin.
- Your assistant looks up prices in the food apps you have connected, or on public menu pages. To see the real fees it may build a test cart, which it empties afterwards. It leaves a cart you started alone, and it places an order only if you say yes to that exact order.
- If you connect a health app or a calendar, it is used in your chat to set food targets and find busy nights. Food apps only get the resulting numbers, such as 650 calories, never a condition, medicine or test result.

Nutrition and home cooking costs are estimates. This is not medical advice. For a serious allergy, ask the restaurant.

MIT License. Source, help and other ways to install: https://github.com/Rahul-Innv/real-deal-meals

Independent project. Not connected with Uber Eats, DoorDash, Grubhub, Anthropic, OpenAI, Google or xAI.
