# Ready-made plans

Settings are for `make_meal_plan`. Change anything the person asks for. Calories are per person per day.

## Full week
For: "plan my week".
`days: 7`, `meals: breakfast, lunch, dinner`, `priority: balanced`. Two to four takeout meals.

## Busy nights
For: people who order when they get home late.
Full week, plus `day_notes` with `takeout: true` on the late evenings and `skip` for meals out. Set `takeout_meals` to the number of late evenings. Take the evenings from their calendar if it is connected, or ask "which nights are you busy?"

## Work lunches
For: people who buy lunch every day.
`days: 5`, `meals: lunch`, `start_date` on Monday. Look for lunch specials and pickup near work. Also compare with what they spend on lunch now.

## Tight budget
For: "I need to spend less on food".
`priority: cheap`, with their `budget`. If they have none, make the plan without one and offer a cheaper version. Zero or one takeout meal is fine. If no deal beats cooking, say so.

## High protein or training
For: strength training, long runs, building muscle.
`priority: healthy`, `protein_g` and `calories` from them or their app, and `day_notes` with higher `calories` on hard training days. Look for grilled meat or fish, bowls and double protein.

## Family week
For: households with children.
`people` set to adults plus children, counting young children as a half and rounding up. Look for family meals, trays, pizza and rotisserie chicken. Put takeout on the busiest evening. Keep two or three meals the children already eat in `home_meals`.

## One day
For: "what should I eat today".
`days: 1`. Leave out meals they have already eaten with `skip`. One takeout meal at most.

## Healthier week
For: "make it healthier", or eating to a health goal.
`priority: healthy`. Use `sodium_mg` and `fiber_g` if they have targets. To change an existing plan, call `change_meal_plan` with `priority: healthy` and `keep` for the meals they like. Restaurant food is usually the saltiest part of the week, so choose the takeout with care.
