# Real Deal Meals

Free skills that help your AI assistant find food app orders that cost **less than buying the same food at the restaurant**, and plan your meals around them.

Works with Claude, ChatGPT, Gemini and other assistants, in any city, with the food and health apps you connect.

> "Find me a real deal on Thai food in Austin. 2 of us, pickup is fine."
>
> **Pad thai and pad see eew from Thai Kitchen, pickup on Uber Eats: about $25.44 with tax.** The same food is about $30.29 on the restaurant's own ordering page, so you save about $4.85. Uber Eats charges about 5% more per dish, but its 20% offer more than covers that.

That is from a real test on December 25, 2026, using public menu pages without signing in. It also told the person to check that the offer and any fees matched at checkout. Prices and offers change.

A big discount is often not a deal. Menu prices in the apps can be higher, and fees and tip come on top. These skills compare the whole bill both ways.

## The five skills

| Skill | Ask something like | Versions |
|---|---|---|
| [Find real deals](skills/find-real-food-deals/SKILL.md) | "Best deal on ramen tonight?" | Deep search, quick look, one craving, one restaurant, favorites, group |
| [Check a deal](skills/check-food-deal/SKILL.md) | "Is this a good deal?" with a screenshot | One order, one offer, past orders, a membership |
| [Plan my meals](skills/meal-plan-from-deals/SKILL.md) | "Plan our week under $200" | Full week, busy nights, work lunches, tight budget, high protein, family, one day |
| [Fit my health goals](skills/healthy-food-deals/SKILL.md) | "What can I still eat today?" | What's left today, macros, training day, less salt, steadier blood sugar |
| [Set a routine](skills/food-deal-routine/SKILL.md) | "Do this every Sunday" | Weekly plan, dinner pick, lunch pick, deal watch |

## Add it to your assistant

### Claude

1. Open **Plugins**, then **Add**, then **Add marketplace**.
2. Type `Rahul-Innv/real-deal-meals` and add **real-deal-meals**.

If you don't see that option, download the [plugin .zip](https://github.com/Rahul-Innv/real-deal-meals/raw/main/downloads/real-deal-meals-plugin.zip) and choose **Upload plugin**. Skills need code execution to be on (Settings, Capabilities).

In Claude Code:

    /plugin install real-deal-meals --marketplace Rahul-Innv/real-deal-meals

### ChatGPT

1. Open **Plugins** and select the **Skills** tab.
2. Choose **Create**, then **Upload from your computer**.
3. Pick a skill .zip from [downloads](downloads). Add one skill at a time.

No Skills tab? Use the one-file version below.

### Gemini

1. On the **Skills** page, choose **Create**, then **Upload**.
2. Pick a skill .zip from [downloads](downloads). Add one skill at a time. If the .zip is refused, unzip it and upload the folder.

### Any other assistant, or a free plan without skills

Download [real-deal-meals.md](https://github.com/Rahul-Innv/real-deal-meals/raw/main/any-assistant/real-deal-meals.md), add the file to a chat, and ask your question. It has all five skills in one file.

### Codex, Cursor, Gemini CLI and other coding tools

    npx skills add Rahul-Innv/real-deal-meals

## Connect your apps

Connect what you already use in your assistant's own settings. The skills go by what an app can do, not by its name, so there is no fixed list.

- **Food apps:** Uber Eats, DoorDash, Grubhub or any other. More apps means a better comparison.
- **Health apps:** any app that shows food logs, goals, workouts or glucose. Not connected? A screenshot works, or type the numbers.
- **Calendar:** puts takeout on the nights you get home late.
- **Grocery app:** can fill a cart with the plan's grocery list, if you say yes.

For a food app you can't connect, the assistant can use your browser if it is able to, or you can send screenshots of the menu and the checkout screen.

## What is free

| | Cost |
|---|---|
| These skills | Free and open source. No account, no server, no sign-up |
| Claude | Skills work on every plan, including Free |
| ChatGPT | The one-file version works on any plan that lets you add a file. The Skills tab depends on your plan |
| Gemini | Skills work on free personal accounts |
| Your food and health apps | Whatever you already pay them. A screenshot costs nothing |

A deep search makes many requests, so on a free plan you may reach your message limit sooner. Say "quick look" to use fewer. Plans change, so check your assistant's own page if something looks different.

## What it will not do

- **Guess.** If a fee or an in-store price is missing, it says so and gives the price at which the order breaks even.
- **Order for you** without your yes to that exact order.
- **Cut the driver's tip** to make a deal look better.
- **Share your health data** with food apps. They only get plain numbers, such as 650 calories.

Nutrition and home cooking costs are estimates. This is not medical advice. For a serious allergy, ask the restaurant.

## The connector (optional)

The skills do the price math themselves. If your assistant can use custom connectors but not skills, you can host the same tools as an MCP server:

[![Deploy to Netlify](https://www.netlify.com/img/deploy/button.svg)](https://app.netlify.com/start/deploy?repository=https://github.com/Rahul-Innv/real-deal-meals)

Then add `https://your-site.netlify.app/mcp` as a custom connector. It keeps no accounts and stores nothing. To run it on your computer (Node 22 or later):

    cd mcp
    npm install
    npm run build
    npm start

## Help improve it

See [CONTRIBUTING.md](CONTRIBUTING.md). Real tests in your city are the most useful thing you can share.

## License

[MIT](LICENSE). Use it, change it, share it.

Independent project. Not connected with Uber Eats, DoorDash, Grubhub, Anthropic, OpenAI or Google. Their names belong to them.
