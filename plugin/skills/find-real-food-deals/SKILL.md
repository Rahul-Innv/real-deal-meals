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

## Steps

Start with the apps that are already connected and use their tools directly. `references/reaching-the-apps.md` covers what to look for, apps that are not connected, and how to behave in someone's account.

1. **Set the address** on each app, then open its offers or deals list. That list is ranked by the app, so do not stop there.
2. **Search many ways.** A search returns a short list picked by the app, so one general search such as "dinner" misses most of the places nearby. On every app:
   - If they named a food, search it, two close cousins of it, and places known for it.
   - If they are open to anything, search at least six kinds of food one by one, such as pizza, burgers, Mexican, Indian, Chinese, Thai, Japanese, sandwiches and salads.
   - Search places they already like by name.
   - Look at page two, and at both delivery and pickup.

   Keep a list of the places you find. Stop when new searches bring back only places you have seen, or when you have about 10 with offers on that app. Offers hide in the places that did not come up first.
3. **Read the small print** of each offer: minimum, cap, which items, members or new customers only, one use only, end time. Drop what this person cannot use.
4. **Look up the same restaurants on the other apps.** The same dish often has another price and another offer there.
5. **Shortlist 8 to 12** and build the order this person would really want at each, for the right number of people. Put each order at the sweet spot of its offer.
6. **Get the real fees** from a cart or checkout preview, for both delivery and pickup.
7. **Get in-store prices** for those exact items at that branch.
8. **Check them all together** with `check_deals`, up to 20 in one call. Then run `best_order` on the best two or three restaurants, since a different mix of dishes often saves more.

Run searches and menu reads side by side where you can. Do the quick version, one or two searches per app and a shortlist of three to five, only when they are in a hurry.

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

## Reference files

- `references/real-deal-rules.md`: what counts as a deal, how offers mislead, how to bring a price down, and how to do the math.
- `references/reaching-the-apps.md`: using connected food apps, apps that are not connected, and staying safe in someone’s account.
- `references/food-profile.md`: what to ask, the defaults, and how to save it for next time.
