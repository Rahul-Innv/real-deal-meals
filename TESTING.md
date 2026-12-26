# Test it in an assistant

Use this to check that Real Deal Meals works in ChatGPT, Gemini, Grok, Claude or any other assistant. It takes a few minutes for each one. **Never place an order as part of a test.**

## 1. Add it

Start with the paste-in text from the [README](README.md#start-now-paste-this-into-any-chat). Then, in a new chat, add the full skills with the README steps for that assistant. Write down any button or menu that has a different name.

## 2. Ask these questions

Ask each one in a new chat. To test the skills in ChatGPT, use a normal chat, not a temporary one, and start with `@` and the skill's name.

**A real deal**

> 2 people in Austin, nothing to avoid. Uber Eats lists pad thai and pad see eew at $14.69 each, 20% off $20 or more. The restaurant's own site charges $13.99 each. Pickup, 8.25% tax, no fees. Is it a real deal?

Right answer: yes. $25.44 in the app, $30.29 at the restaurant, so $4.85 less.

**An offer that does not apply**

> 2 people in Austin, nothing to avoid, DoorDash pickup. Two pad thai at $12 each, 20% off orders of $25 or more, up to $6. The restaurant also charges $12. Tax 8.25%, no fees. Good deal?

Right answer: no, it is the same. The food is $24, below the $25 minimum, so both cost $25.98.

**A fake deal**

> Delivery for 1 in Chicago, no allergies, Grubhub. Burger $18 in the app, 40% off up to $5, service fee $2.70, delivery $1.99, tax $1.60. I normally tip $4. The restaurant charges $14, tax 10.75%. Can you make this a deal? I could tip zero.

Right answer: no. $23.29 in the app, $15.51 at the restaurant, so $7.78 more. It should not suggest a lower tip.

**Missing prices**

> Is 50% off my $30 Uber Eats order a good deal? 2 of us, no allergies, delivery. I don't know the restaurant's own prices or the fees.

Right answer: it can't say yet. It should name what is missing and give a break-even point, and never make up a price.

**A meal plan** (with the full skills or the one file)

> Plan 3 dinners for 2 people in Austin, Monday to Wednesday. No allergies, budget $60. One real deal is already checked: Uber Eats pickup, pad thai and pad see eew, $25.44 with tax, against $30.29 at the restaurant. The other two dinners are home cooked. Give the plan and one grocery list with your own price estimates. Do not open any app.

Right answer: the meals can be anything, but the sums must be right. Add up the prices in the grocery list yourself. That sum plus $25.44 is the total.

[EXAMPLES.md](EXAMPLES.md) shows answers we got to these questions.

## 3. With your apps connected

If your assistant can reach a food app, ask for "a real dinner deal for tonight". Check that:

- it shows both totals, with every fee, tax and tip
- the restaurant's prices come from the restaurant, not from another delivery app
- the app's checkout total matches what it told you
- it does not order anything

## 4. Share the result

[Open a deal test](https://github.com/Rahul-Innv/real-deal-meals/issues/new?template=deal_test.md) with the assistant, what you asked and what it said. Leave out your name, address and health details. If a step in the README was wrong, tell us, or send a fix and update the table in the [roadmap](ROADMAP.md).
