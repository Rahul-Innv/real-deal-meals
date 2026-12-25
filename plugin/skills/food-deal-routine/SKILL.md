---
name: food-deal-routine
description: Sets up a repeating food routine on the person's own schedule, such as a weekly meal plan every Sunday, a dinner deal every afternoon, or an alert only when a real deal appears at a favorite place. Use this whenever someone wants food deals or meal plans daily, weekly, "every Sunday", "keep an eye on", "let me know when", or on autopilot, and also to change, pause or stop such a routine.
license: MIT
---

# Food deal routine

Run the deal search or the meal plan on a schedule the person chooses. Nothing repeats unless they ask for it, and nothing is ordered for them.

## Pick the version that fits

| Version | Suggested time | What they get |
|---|---|---|
| Weekly plan | The day before they shop | Next week's meals, orders and grocery list |
| Dinner pick | Mid-afternoon on the days they choose | The best real deal for tonight, or "cook tonight" with one idea |
| Lunch pick | Mid-morning on workdays | One lunch deal near work |
| Deal watch | Daily, at a set time | A message only when a named place or food is cheaper than in-store by an amount they choose |
| Monthly check | The first of the month | What they spent on food apps, what it would have cost in-store, one thing to change |

## What to settle

Ask in one message, with your suggestion filled in:

1. Which version, which days, what time, in their time zone.
2. The food basics: area, people, what they cannot eat, budget. Use their food profile if there is one. The list is in `references/food-profile.md`.
3. When to stay quiet. For a deal watch, suggest: "only if it saves at least $5".

## Steps

1. **Do it once now.** Run the search or plan they want and show the result. It proves the connected apps work, and they can correct it before it repeats. Use `references/finding-deals.md` and `references/real-deal-rules.md`.
2. **Set it up with your own scheduler**, such as scheduled tasks or reminders. A run may start with no memory of this chat, so write everything it needs into the task, as below.
3. **Confirm** the days, time and time zone, where the result will show up, and how to change or stop it.

If you have no scheduler, say so. Offer a repeating calendar reminder that holds a ready-to-paste request, and add it only if they say yes.

## What to write in the task

```
[Weekly plan / Dinner pick / ...] for [area], [people] people.
Avoid: [list]. Diet: [ ]. Budget: [ ]. Usual tip: [ ].
Use my connected apps directly: [food apps, plus calendar or health app if agreed].
Search each app widely, compare the same restaurants across apps, and get in-store prices
from the restaurant's own site. Check every order with check_deals from Real Deal Meals.
A deal means the whole app bill, with fees, tax and tip, is lower than the restaurant's.
Tell me: [the format they liked in the first run].
If nothing beats the restaurant: [stay quiet / say so in one line].
If an app is signed out or a price is missing, say which one. Do not guess.
Do not place orders, change my carts or reply to messages.
```

Put health needs in as plain targets, such as "under 1,500 mg sodium a day". Leave out conditions, readings, full addresses and payment details, because tasks are stored and shown in lists.

## Things that trip up scheduled runs

- **Permissions.** A scheduled run cannot answer a permission question. Suggest they allow the reading tools of the apps it uses, and leave ordering tools on "ask".
- **Browser or computer use** needs their computer on and signed in. Connected apps are more dependable for a schedule.
- **Repeats.** Tell the run not to suggest the same restaurant two times in a row, and to skip offers they can use only once.
- **Timing.** Offers change during the day. Run close to when they decide, and leave time for pickup.

## Changing or stopping it

Find the existing task and change it, instead of adding a second one. If they skip the suggestion several times in a row, ask whether another time or fewer days would suit them better.

## Reference files

- `references/finding-deals.md`: the full search, step by step. Read it before you search.
- `references/real-deal-rules.md`: what counts as a deal, how offers mislead, how to bring a price down, and how to do the math.
- `references/reaching-the-apps.md`: using connected food apps, apps that are not connected, and staying safe in someone’s account.
- `references/food-profile.md`: what to ask, the defaults, and how to save it for next time.
