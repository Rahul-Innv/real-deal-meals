---
name: meal-plan-from-deals
description: Builds a daily or weekly meal plan that mixes real food app deals with simple home meals, to fit a budget, diet, allergies, health goals and calendar, and returns the days, the orders to place and a grocery list. Use this whenever someone wants a meal plan, weekly menu, meal prep, "what should we eat this week", to cut food spending, or to decide which nights to order in, and also when they want to change a plan, make it healthier or cheaper, or swap a meal.
license: MIT
---

# Meal plan from real deals

A good plan is one they will follow: food they like, takeout on the nights they need it, and a total they can afford. Real deals fill some meals and quick home cooking fills the rest.

## What goes in

Ask for the first three if you do not have them, plus anything the version below needs. Fill in the rest with the defaults and tell them what you assumed.

| Input | Default | Tool setting |
|---|---|---|
| Allergies and foods to avoid | Must ask | `avoid` |
| How many people | Must ask | `people` |
| Where they are | Must ask, if the plan has takeout | used to search |
| Which days | The next 7 | `days`, `start_date` |
| Which meals | Breakfast, lunch, dinner | `meals` |
| What matters most | Balanced | `priority`: cheap, balanced or healthy |
| Budget for the plan | None | `budget` |
| How much takeout | Each real deal once | `takeout_meals` |
| Busy days, meals out | None | `day_notes`: `takeout`, `skip` |
| Diet, calories, protein | Any, 2,000, none | `diet`, `calories`, `protein_g` |
| Limits on salt, goal for fiber | None | `sodium_mg`, `fiber_g` |
| Meals they like to cook | 21 built-in meals | `home_meals` |

## Pick a ready-made version

Match what they said to a version in `references/ready-made-plans.md`: full week, busy nights, work lunches, tight budget, high protein, family, one day, or healthier week. Each one gives the settings to use. If nothing fits, start from the full week and change it.

## Connect the dots

Use what they already have connected. Each one is optional. Say what you would like to read and why, and carry on without it if they say no.

- **Food apps**: where the deals come from.
- **Calendar**: read the evenings in the plan. Late meetings and activities become `takeout: true`. Dinners out become `skip`. Read only the dates in the plan, and do not repeat event details in the plan.
- **Health or fitness app**: daily calories, protein or salt targets and training days. If the healthy-food-deals skill is available, use it for this step.
- **Grocery app**: offer to put the grocery list in a cart at the end. Do it only if they say yes, and leave checkout to them.

## Use the calculator

Do the price math with `scripts/deals.js` in this skill's folder, for every order, even when it looks easy. It handles offer caps, minimums, tax, tips and missing numbers the same way every time. Mental math often calls a losing order a deal.

```
node <this skill's folder>/scripts/deals.js check_deals <<'JSON'
{"orders":[{"app":"Uber Eats","restaurant":"Thai Kitchen","mode":"pickup",
  "items":[{"name":"Pad thai","quantity":2,"app_price":14.69,"store_price":13.99}],
  "offers":[{"type":"percent_off","value":20,"minimum_order":20,"max_discount":6}],
  "fees":{"service_fee":0,"tax_percent":8.25}}]}
JSON
```

- Leave out any number you do not know. Do not guess it or send 0. The result says what is missing.
- Names for `fees`: `service_fee`, `delivery_fee`, `small_order_fee`, `other_fees`, `tax` (money) or `tax_percent`, `driver_tip`, `checkout_total`. A misspelled name is refused.
- Compare several orders in one run by adding them to `orders`.
- `best_order`, `make_meal_plan` and `change_meal_plan` work the same way. Add `--inputs` after a name to see its fields.
- If the Real Deal Meals connector is on, use its tools with the same names instead.
- If you cannot run code here, write out both bills line by line, as `references/real-deal-rules.md` shows.

## Steps

1. Settle the inputs in one message. If they say "just do it", ask only about allergies, people and place.
2. Find deals with `references/finding-deals.md`, and search as widely as it says: several kinds of food on every app, not one general search. A week needs good offers from different places, and the best ones are often from places the first search leaves out. For a plan, look for food that keeps: bowls, curries, roast chicken, trays. A deal that gives two meals is worth more here. You need about as many good orders as takeout meals, plus two spare.
3. Check them with `check_deals`. Only real deals go in the plan.
4. Run `make_meal_plan` with the settings above, even for a few days. It adds up the cost, each day's calories and one grocery list, and keeps allergens out. For each deal give `servings` (how many meals it makes for one person), nutrition estimates and `contains` for allergens. If you cannot run it, build the plan by hand: put the deals on the right nights, fill the rest with simple home meals they would eat, then add up the cost and each day's calories. Put a price beside every line of the grocery list and add the lines up. That sum is the cost of the home meals, so the list, the table and the total must agree.
5. Read the result as they would. Is takeout on the right nights? Is the same thing on twice in a row? Is a day far off its target? Fix it with `change_meal_plan` before you show it.
6. Show it, then ask what they would swap. Keep the plan data so you can change it. Do not show it to them.

## The answer

1. One line: total cost, number of takeout meals, and what the takeout saves against the restaurant.
2. The week as a table, one row a day. Mark takeout meals with the app and restaurant.
3. Orders to place: day, items, app, offer, price, and "check the offer is still live".
4. Grocery list, grouped by part of the store.
5. What you assumed, in one or two lines.

Offers change. Tell them which orders depend on an offer that could end, and which home meal to use instead.

If they want this every week, offer to set it up as a routine. It is their choice.

## Reference files

- `references/finding-deals.md`: the full search, step by step. Read it before you search.
- `references/real-deal-rules.md`: what counts as a deal, how offers mislead, how to bring a price down, and how to do the math.
- `references/reaching-the-apps.md`: using connected food apps, apps that are not connected, and staying safe in someone’s account.
- `references/food-profile.md`: what to ask, the defaults, and how to save it for next time.
- `references/ready-made-plans.md`: the plan versions and their settings.
