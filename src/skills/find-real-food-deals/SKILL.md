---
name: find-real-food-deals
description: Finds delivery and pickup orders that truly cost less than buying the same food at the restaurant, by searching the person's connected Uber Eats, DoorDash, Grubhub or other food apps, comparing offers across them and checking the full bill against in-store prices. Use this whenever someone wants food deals, cheap takeout, "what should I order tonight", the best app for a restaurant, or a lower price on delivery, even if they do not say the word deal. For one order they already have, use check-food-deal instead.
license: MIT
---

# Find real food deals

Food apps show prices and discounts. They do not show whether the food would be cheaper at the counter. Your job is to find the orders where the app really wins, and to say so plainly when none does.

## What you need

Three things are essential: **where they are, how many people, and what they cannot eat.** If any is missing, ask for all of them in one message, together with how to reach any food app that is not connected. Everything else has a sensible default. The full list is in `references/food-profile.md`.

## Pick the version that fits

| Version | When | What changes |
|---|---|---|
| Deep search | The default | Every app, many searches, 8 to 12 orders checked |
| Quick look | "I'm starving", "right now" | One or two searches per app, 3 to 5 orders, start with what is connected |
| One craving | "best deal on ramen" | Search that food and its close cousins on every app |
| One restaurant | "cheapest way to get Joe's" | Same order on every app, delivery and pickup, against in-store |
| Favorites | "anything good at my usual places" | Start from past orders and named favorites, then check each app's offers there |
| On the way home | They will collect it | Pickup only, near their route, no tip or delivery fee |
| Group | Five or more people | Larger totals, so look for big minimums and catering menus. Give the price per person |

<!-- calculator -->

## Steps

Start with the apps that are already connected and use their tools directly. `references/reaching-the-apps.md` covers what to look for, apps that are not connected, and how to behave in someone's account.

<!-- finding-deals -->

What counts as a deal, how offers mislead and how to bring a price down are in `references/real-deal-rules.md`. Read it before you shortlist.

## The answer

Lead with one pick. Then a short table, best first, with only orders that were checked.

> **Best deal: [items] from [restaurant], [pickup or delivery] on [app], $X.** The same food is $Y at the restaurant, so you save $Z. Use the offer "[name]".
>
> | Order | App total | Restaurant total | You save |
> |---|---|---|---|

After the table, in a few lines:

- **Close calls**: what would turn them into deals, such as pickup or one fee they can check.
- **Not deals**: big discounts that still cost more. This is often the most useful part, so name them.
- **What you could not check**: apps, fees or in-store prices that were missing, and when the offer ends if you know.

Say how many restaurants and which apps you looked at. If nothing beats the restaurant, say that first and give the cheapest sensible option anyway.

Offer one next step: set up the order for them to confirm, make a meal plan from the deals, or repeat this search on a schedule.
