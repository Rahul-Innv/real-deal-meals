# Real Deal Meals

[![Test](https://github.com/Rahul-Innv/real-deal-meals/actions/workflows/test.yml/badge.svg)](https://github.com/Rahul-Innv/real-deal-meals/actions/workflows/test.yml) [![MIT License](https://img.shields.io/badge/license-MIT-blue.svg)](LICENSE)

Free skills that help your AI assistant find food app orders that cost **less than buying the same food at the restaurant**, and plan your meals around them.

Made for Claude, ChatGPT, Gemini, Grok and other assistants. Use it in any city, with the food and health apps you connect.

> "Find me a real deal on Thai food in Austin. 2 of us, pickup is fine."
>
> **Pad thai and pad see eew from Thai Kitchen, pickup on Uber Eats: about $25.44 with tax.** The same food is about $30.29 on the restaurant's own ordering page, so you save about $4.85. Uber Eats charges about 5% more per dish, but its 20% offer more than covers that.

That is from a real test on December 25, 2026, using public menu pages without signing in. It also told the person to check that the offer and any fees matched at checkout. Prices and offers change.

A big discount is often not a deal. Menu prices in the apps can be higher, and fees and tip come on top. These skills compare the whole bill both ways.

```mermaid
flowchart LR
  A["App bill<br>menu price - offer<br>+ fees + tax + tip"] --> C{"Which is<br>lower?"}
  B["Restaurant bill<br>its own price<br>+ tax"] --> C
  C -- "App" --> D["Real deal"]
  C -- "Restaurant" --> E["Not a deal,<br>and what would fix it"]
  C -- "A number is missing" --> F["The price at which<br>it breaks even"]
```

## The five skills

| Skill | Ask something like | Versions |
|---|---|---|
| [Find real deals](plugin/skills/find-real-food-deals/SKILL.md) | "Best deal on ramen tonight?" | Deep search, quick look, one craving, one restaurant, favorites, group |
| [Check a deal](plugin/skills/check-food-deal/SKILL.md) | "Is this a good deal?" with a screenshot | One order, one offer, past orders, a membership |
| [Plan my meals](plugin/skills/meal-plan-from-deals/SKILL.md) | "Plan our week under $200" | Full week, busy nights, work lunches, tight budget, high protein, family, one day |
| [Fit my health goals](plugin/skills/healthy-food-deals/SKILL.md) | "What can I still eat today?" | What's left today, macros, training day, less salt, steadier blood sugar |
| [Set a routine](plugin/skills/food-deal-routine/SKILL.md) | "Do this every Sunday" | Weekly plan, dinner pick, lunch pick, deal watch |

## Start now: paste this into any chat

Nothing to download, no account and no setup. Use the copy button in the corner, paste it into Claude, ChatGPT, Gemini, Grok or any other assistant, and then ask your question.

```text
Help me find food app orders that truly cost less than buying the same food at the restaurant. Follow these rules for this whole chat.

1. If the answer needs something I have not told you, ask in one message: where I am, how many people, foods to avoid, or which food apps I use.
2. Look in every food app I have connected. For the others, use public menu pages, or ask me for screenshots of the menu and the checkout.
3. Compare the whole bill both ways. App: food at app prices, minus the offer, plus every fee, tax on the food after the offer, and my usual driver tip. Restaurant: the same items at the restaurant's own prices, plus tax.
4. Check each offer's minimum, cap, end date and who can use it. If the food total is under the minimum, the offer is $0: do not subtract it.
5. Take restaurant prices from the restaurant's own site or menu, never from a delivery app.
6. Never guess a price, a fee or a tax rate. If one is missing, do not only ask for it: in the same message, work out the number at which the order breaks even from what I gave you.
7. Try pickup, other dishes and other apps before you answer. Never lower the driver's tip to make a deal work.
8. Do not open with the answer. First write out both bills line by line, each with its total. Only after both totals, give the verdict and the exact difference between them. A difference under 50 cents or 2% is "about the same".
9. Never place an order unless I say yes to that exact order. Never pass my health details to a food app.

I may also ask you to plan my meals for a day or a week around real deals, or to fit my health goals.
```

This is the short version. For meal plans, health goals and routines, add the full skills below. Then you don't have to paste anything again.

## Add the full skills

### Claude

1. Open **Plugins**, then **Add**, then **Add marketplace**.
2. Type `Rahul-Innv/real-deal-meals` and add **real-deal-meals**.

If you don't see that option, download the [plugin .zip](https://github.com/Rahul-Innv/real-deal-meals/raw/main/downloads/real-deal-meals-plugin.zip) and choose **Upload plugin**. Skills need code execution to be on (Settings, Capabilities).

In Claude Code:

    /plugin install real-deal-meals --marketplace Rahul-Innv/real-deal-meals

### ChatGPT

1. Download the five skill .zip files from [downloads](downloads).
2. In ChatGPT, open **Plugins** and select the **Skills** tab.
3. Choose **Add**, then **Upload from your computer**, and pick all five.
4. In a new chat, type `@`, pick the skill, for example **check food deal**, and ask your question.

Use a normal chat. In a temporary chat the skills did not start for us.

### Gemini

1. Download [real-deal-meals-one-skill.zip](https://github.com/Rahul-Innv/real-deal-meals/raw/main/downloads/real-deal-meals-one-skill.zip). It has all five skills in one, without the calculator script, because the chat in the Gemini app does not run skills that hold a script.
2. On a computer, open [Gemini's Skills page](https://gemini.google.com/customize/skills). In the menu it is under **More**, **Customize**, **Skills**.
3. Choose **Create**, then **Upload**, then **files**, and pick the .zip. The window does not list .zip files, but it takes them.
4. On the next page, press **Create**. Then ask your question in a new chat.

### Grok

1. Download [real-deal-meals-one-skill.zip](https://github.com/Rahul-Innv/real-deal-meals/raw/main/downloads/real-deal-meals-one-skill.zip), the same file as for Gemini.
2. Open [Grok's Skills page](https://grok.com/?_s=skills). It is in Grok's settings.
3. Choose **New Skill**, then **Upload skill file**, and pick the .zip. Then ask your question in a new chat.

Making your own skills may need a paid plan.

### No skills in your plan?

Add [real-deal-meals.md](https://github.com/Rahul-Innv/real-deal-meals/raw/main/any-assistant/real-deal-meals.md) to a chat and ask your question. It has all five skills in one file. A link to it is not enough, because some assistants can't open links.

### Codex

    codex plugin marketplace add Rahul-Innv/real-deal-meals
    codex plugin add real-deal-meals@real-deal-meals

### Gemini CLI

    gemini skills install https://github.com/Rahul-Innv/real-deal-meals.git --path plugin/skills

### Cursor and other coding tools

    npx skills add Rahul-Innv/real-deal-meals

Cursor teams can also import this repository as a team marketplace.

We tried the ChatGPT, Gemini and Grok steps on their websites on December 25, 2026, with one account each. The [roadmap](ROADMAP.md) shows what has been tested. If a step looks different for you, please [tell us](https://github.com/Rahul-Innv/real-deal-meals/issues).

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
| The paste-in version | Works in any chat, on any plan |
| Claude | Skills work on every plan, including Free |
| ChatGPT | The one-file version works on any plan that lets you add a file. The Skills tab depends on your plan |
| Gemini | Google says skills work on free personal accounts |
| Grok | Making your own skills may need a paid plan. The paste-in version does not |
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

Real tests in your city are the most useful thing you can share. [Tell us how one went](https://github.com/Rahul-Innv/real-deal-meals/issues/new/choose), or see [CONTRIBUTING.md](CONTRIBUTING.md) to change something.

[Roadmap](ROADMAP.md) · [Changes](CHANGELOG.md) · [Privacy](PRIVACY.md) · [Security](SECURITY.md) · [Code of conduct](CODE_OF_CONDUCT.md)

## License

[MIT](LICENSE). Use it, change it, share it. The skills hold no outside code. The connector's packages are listed in [third-party notices](THIRD-PARTY-NOTICES.md).

Made by [Rahul-Innv](https://github.com/Rahul-Innv) and contributors. Independent project, not connected with Uber Eats, DoorDash, Grubhub, Anthropic, OpenAI, Google or xAI. Their names belong to them.
