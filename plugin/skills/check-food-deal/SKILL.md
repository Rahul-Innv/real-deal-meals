---
name: check-food-deal
description: Tells someone whether a food order, offer or membership is really a good deal, by comparing the full app bill with what the same food costs at the restaurant. Use this whenever someone shares a cart, checkout screen, receipt, promo code or screenshot from Uber Eats, DoorDash, Grubhub or a similar app, asks "is this a good deal", "is it cheaper to just go there", "am I overpaying", or whether DashPass, Uber One or Grubhub+ is worth it, and before you call any food offer a good deal yourself.
license: MIT
---

# Check a food deal

Someone has an order or an offer in front of them. Give a straight answer, with both totals, and the easiest way to improve it.

## Pick the version that fits

| They bring | You need | You answer |
|---|---|---|
| **One order**: a cart, checkout screen or receipt | Items, app prices, offer, fees, tax, tip, in-store prices | Deal or not, by how much |
| **One offer**: "40% off up to $15" | The offer terms and the restaurant's prices | The best food total for it, and what to order. Use `best_order` |
| **Past orders**: "am I overpaying" | Order history from the connected apps, in-store prices for the usual dishes | What they paid above in-store, the usual reason, and what to change |
| **A membership**: DashPass, Uber One, Grubhub+ | Monthly price, orders a month, usual fees with and without it | Whether it saves more than it costs. Check first whether a card or subscription already gives it to them |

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

## Steps for one order

1. **Read what they gave you.** Copy numbers exactly. If a screenshot cuts something off, say what is missing.
2. **Fill gaps from the connected app** if there is one: item prices, fees, offer terms. `references/reaching-the-apps.md` explains how.
3. **Get in-store prices** for the same items and branch from the restaurant's own site, a menu photo or the person.
4. **Run `check_deals`** with the calculator, even for one simple order. Take the totals in your answer from its result.
5. **Try the easy fixes** before you answer: pickup, a different dish, another app. Look up the same restaurant in every other food app they have connected, and compare its prices and offers. The tool lists the changes that help.

If in-store prices cannot be found, do not guess, do not make up example prices, markups or usual fees, and do not give up. Give the break-even: "This is a deal only if the same food costs more than $X at the restaurant." They can often answer that from memory. Do this in your first reply, even if you also need to ask where they are or for a screenshot: the answer first, the questions under it.

If only a fee is missing, turn it around the same way: "It stays a deal as long as fees are under $X."

The rules, the ways offers mislead and the ways to bring a price down are in `references/real-deal-rules.md`.

## The answer

First line: the verdict and the difference. Use one of these.

- **Real deal: $X less than the restaurant.**
- **About the same** as the restaurant. If it is delivery, add that they get it for nearly nothing.
- **Not a deal: $X more than the restaurant.** Then say what the extra buys, such as not having to go out. That can be a fine choice, and it is theirs to make.
- **Can't tell yet.** Then the one number that would settle it.

Then the two totals side by side, what the menu markup is, and the best single change with its new total. Keep it under ten lines for one order.

For past orders, add up the difference over the period and name the two or three habits that cost the most. Be matter-of-fact about it. For a membership, show the monthly cost, the fees it would have removed and the number of orders at which it pays for itself.

## Reference files

- `references/real-deal-rules.md`: what counts as a deal, how offers mislead, how to bring a price down, and how to do the math.
- `references/reaching-the-apps.md`: using connected food apps, apps that are not connected, and staying safe in someone’s account.
- `references/food-profile.md`: what to ask, the defaults, and how to save it for next time.
