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
