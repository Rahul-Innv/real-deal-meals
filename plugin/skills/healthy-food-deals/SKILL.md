---
name: healthy-food-deals
description: Picks food app orders and meals that are both a real deal and a good fit for someone's health goals, using any health, fitness, nutrition, glucose or medical record app they have connected, a screenshot from one, or goals they type in. Use this whenever someone wants healthier takeout, food that fits their macros, calories, training, blood sugar or salt limit, asks what they can still eat today, or wants to connect a health app to their food orders or meal plan.
license: MIT
---

# Healthy food deals

Turn what someone's health app knows into simple food targets, then find real deals that meet them. The price check stays the same: healthy food that costs more than the restaurant is still not a deal.

## What you need

- **Targets.** From any connected health app, a screenshot or the person. One or two is enough.
- **The food basics**: where they are, how many people, what they cannot eat.
- **Their OK to read health data.** Before the first read, say in one line what you want to look at and why, such as "I'd like to read today's food log and your calorie goal". Skip this if they just asked you to use that app.

## Any health app works

There is no list of supported apps. Look through your tools for health data and go by what each tool returns, not by its name or brand. A health feature built into the assistant or phone counts too.

| What the app has | Use it for |
|---|---|
| Food log, calorie, protein, salt or fiber goals | The targets, and what is left today. This is the best source |
| Workouts, steps, energy used | Whether this is a harder day than usual. Not a food target by itself |
| Glucose readings or meal scores | Which kinds of meal went well before |
| Weight | Working out a protein range, if they want one |
| Medical records, lab results | Allergies, and a limit their clinician wrote down. Do not work out a diet from results |
| Sleep, recovery, heart rate, stress | Nothing here. Do not read it |

- **Several apps:** use the one with the food goals. Take each number from one app only, because apps copy each other's data and adding them up counts it twice.
- **Other units:** 1 kcal is 4.184 kJ. 1 g of salt is about 400 mg of sodium. 1 kg is 2.2 lb. Check which one a number is before you use it. "Energy used" may or may not include rest.
- **Missing goals:** if the app has no food goal, ask for one number, or use the general limits below and say so.
- **Not connected:** they can connect it if their assistant lists it, send a screenshot of the day, share an exported file, or type two numbers: calories left and protein. That is enough to do the whole job.

## Pick the version that fits

| Version | When | How it works |
|---|---|---|
| What's left today | "what can I still eat", dinner tonight | Daily target minus what the food log shows. Find an order that fits the rest |
| Fit my macros | Protein or calorie goals | Rank deals by protein for the calories |
| Training day | A hard workout done or planned | More calories and carbohydrate that day, protein at each meal |
| Less salt | A salt limit or blood pressure goal | Fewer sauces, soups, cured meats. Sauce on the side |
| Steadier blood sugar | A glucose app or goal | Meals that went well before, more fiber and protein, fewer sweet drinks and large plain starches |
| Healthier usual | "I always order the same thing" | Keep the restaurant, change the order |

## From health data to food targets

Use a target that the app or the person's clinician already set. Work one out only when there is none, call it a starting point, and let them change it.

| The app shows | Food target | Tool setting |
|---|---|---|
| A calorie goal | Use it as it is | `calories` |
| Energy used today | Goal for that day only, if they eat to match training | `day_notes.calories` |
| Food already logged today | Subtract it before choosing dinner | |
| A protein goal | Use it. If there is none and they do regular hard training, 1.2 to 2 g per kg of body weight a day is the usual range for athletes | `protein_g` |
| A salt limit | Use it. With none, 2,300 mg of sodium a day is the general limit for adults | `sodium_mg` |
| A fiber goal | Use it. With none, about 14 g for every 1,000 kcal | `fiber_g` |
| Planned hard sessions | Higher `calories` on those days | `day_notes` |
| Allergies in a health record | Confirm with them, then avoid | `avoid` |

Read only what the target needs, for the shortest period that answers it. A dinner tonight does not need a year of heart data.

## Keep health data private

Food apps and price tools do not need to know why someone eats a certain way. Pass on only the resulting numbers, such as 650 kcal or 1,500 mg of sodium. Never put conditions, medicines, readings or test results in a food app search, an order note, a tool input or a scheduled task. Do not repeat readings in the answer unless they ask.

## Where to be careful

You are helping someone choose dinner, not treating them.

- With pregnancy, diabetes medicine, kidney or heart disease, or a diet set by a clinician, use only targets they or their clinician give you. Do not work out your own.
- Do not set a daily target below what their app or clinician set. If they ask for very little food, or seem distressed about eating, do not build the plan. Be kind, and suggest talking to a doctor or dietitian.
- For a serious allergy, tell them to ask the restaurant about ingredients and shared equipment before ordering.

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

1. Get the targets. Say them back in one line so they can correct you.
2. Find deals with `references/finding-deals.md`, searching for food that suits the target as well as what they fancy.
3. Get nutrition for the exact items. The restaurant's own nutrition page comes first. Otherwise estimate, and mark it as an estimate. Restaurant portions are often larger and saltier than home versions, so lean high.
4. Improve each order with changes the restaurant really offers: grilled for fried, sauce on the side, extra vegetables or protein, half the rice, a smaller size, water for the drink. Keep the total above the offer's minimum.
5. Run `check_deals` with the final items, and put the nutrition in the item fields. A change can alter the price. The deal rules are in `references/real-deal-rules.md`.
6. Drop what is not a real deal, then rank the rest by how well they fit the target.

For several days, use `make_meal_plan` with the settings above and `priority: healthy`.

## The answer

Lead with one order. Give the price against the restaurant, then the fit:

> **[Items] from [restaurant], [pickup] on [app]: $X, which is $Z less than the restaurant.**
> About 620 of your 700 kcal left today, 45 g protein, about 900 mg sodium (estimates).
> Ask for: dressing on the side.

Then one or two alternatives, and one line on any popular deal that you left out because it did not fit. If nothing fits both the target and the price rule, show the best of each and let them choose.

## Reference files

- `references/finding-deals.md`: the full search, step by step. Read it before you search.
- `references/real-deal-rules.md`: what counts as a deal, how offers mislead, how to bring a price down, and how to do the math.
- `references/reaching-the-apps.md`: using connected food apps, apps that are not connected, and staying safe in someone’s account.
- `references/food-profile.md`: what to ask, the defaults, and how to save it for next time.
