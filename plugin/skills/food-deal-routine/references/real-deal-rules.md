# What counts as a real deal

An app order is a real deal only when the **whole app bill** is lower than the **whole bill for the same food bought at the restaurant**.

- App bill: food at app prices, minus offers, plus service fee, delivery fee, small order fee, any other fee, tax and the driver tip this person normally leaves.
- Restaurant bill: the same items and sizes at the same branch, plus tax, plus any tip they would leave there. If the restaurant has an in-store special or lunch price this person would get, use that price.

The size of a discount says nothing by itself. A 40% offer on a menu marked up 30% can still cost more than walking in.

## How offers mislead

| What the app shows | What to check |
|---|---|
| "40% off" | The cap. 40% off up to $10 stops growing at $25 of food |
| "Buy one, get one" | It needs two. It is worth half the price of the pair, and nothing if they only want one |
| "$10 off $40" | Whether they would spend $40 anyway. Buying more to save more is not a deal |
| "Free delivery" | Service and small order fees often remain |
| A crossed-out price | Compare with the restaurant's own price, not the crossed-out one |
| "New customers", "Members only", "Select items" | Whether this person and these items qualify |
| Low food total | Service fees are often worked out before the discount, so they do not shrink with it |

## How to get the price down

Try these in order. They change the answer most often.

1. **Pickup instead of delivery.** It usually removes the delivery fee and the driver tip. Check that the offer also works for pickup.
2. **Hit the sweet spot of the offer.** For a percentage with a cap, the best food total is the cap divided by the percentage: 40% up to $16 is best at $40. For money off, stay just above the minimum.
3. **Pick the dishes with the smallest markup.** Markup differs by dish on the same menu.
4. **Same restaurant, other app.** Prices, fees and offers differ.
5. **Memberships they already have.** Some bank cards and subscriptions include one. Ask before suggesting they pay for one.
6. **Credits and gift cards they already hold.**
7. **Order for two meals** if the food keeps and they want it again.

Never make a deal work by lowering the driver tip. The driver should not pay for the discount.

## Where in-store prices come from

Best first: the restaurant's own website or ordering page for that branch, a photo of the menu or a receipt, a phone call, the person's memory of a recent visit (say it is from memory). Chains charge different prices by branch, so match the address.

Do not use delivery apps, coupon sites, old review photos or your own memory of prices. If you cannot find a price, leave it out. The check then gives the in-store price at which the order breaks even, which the person can compare with what they know.

## Doing the math

Use the first of these that you have:

1. The **Real Deal Meals connector**: `check_deals`, `best_order`, `make_meal_plan`, `change_meal_plan`.
2. If this skill has a `scripts` folder and you can run code: `node scripts/deals.js check_deals < orders.json`. It takes the same inputs. Add `--inputs` after the tool name to see them.
3. By hand, using the two bills above. Write out every line for both sides. Work out app tax on the food price after the offer, unless the checkout shows a different amount.

The tools matter because fees, caps and tax interact, and a mental estimate often calls a losing order a deal. Leave unknown numbers out instead of guessing or sending 0.
