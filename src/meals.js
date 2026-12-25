// Built-in home meals, one portion each. Nutrition and cost are rough US estimates.
// [name, slots, diet, cost, kcal, protein g, fiber g, sodium mg, contains, ingredients]
(() => {
  const B = 'breakfast', L = 'lunch', D = 'dinner', S = 'snack';
  const rows = [
    ['Oats with banana and peanut butter', [B], 'vegetarian', 1.2, 550, 21, 10, 190, ['dairy', 'milk', 'nuts', 'peanut', 'gluten'], [['Rolled oats', 60, 'g'], ['Bananas', 1, ''], ['Peanut butter', 1, 'tbsp'], ['Milk', 240, 'ml']]],
    ['Greek yogurt, berries and granola', [B, S], 'vegetarian', 2.6, 440, 26, 7, 140, ['dairy', 'milk', 'gluten', 'nuts'], [['Greek yogurt', 200, 'g'], ['Frozen berries', 140, 'g'], ['Granola', 45, 'g']]],
    ['Eggs on toast with spinach', [B, L], 'vegetarian', 1.6, 400, 22, 6, 520, ['egg', 'gluten', 'wheat'], [['Eggs', 2, ''], ['Whole wheat bread', 2, 'slices'], ['Spinach', 60, 'g'], ['Olive oil', 1, 'tsp']]],
    ['Tofu scramble with potatoes', [B, D], 'vegan', 2.2, 500, 25, 7, 400, ['soy'], [['Firm tofu', 150, 'g'], ['Potatoes', 200, 'g'], ['Bell peppers', 0.5, ''], ['Olive oil', 1, 'tbsp']]],
    ['Berry oat smoothie', [B, S], 'vegetarian', 2.2, 380, 24, 8, 160, ['dairy', 'milk', 'gluten'], [['Milk', 240, 'ml'], ['Frozen berries', 140, 'g'], ['Greek yogurt', 100, 'g'], ['Rolled oats', 30, 'g']]],
    ['Black bean tacos', [L, D], 'vegan', 1.9, 480, 20, 21, 620, [], [['Corn tortillas', 3, ''], ['Canned black beans', 180, 'g'], ['Cabbage', 60, 'g'], ['Avocados', 0.25, ''], ['Salsa', 3, 'tbsp']]],
    ['Chicken, rice and broccoli', [L, D], 'any', 3.1, 640, 45, 6, 480, ['soy', 'gluten', 'wheat'], [['Chicken breast', 150, 'g'], ['Rice', 75, 'g'], ['Broccoli', 200, 'g'], ['Olive oil', 1, 'tbsp'], ['Soy sauce', 1, 'tsp']]],
    ['Lentil soup with bread', [L, D], 'vegan', 1.5, 540, 27, 16, 650, ['gluten', 'wheat'], [['Dry lentils', 90, 'g'], ['Carrots', 80, 'g'], ['Onions', 0.5, ''], ['Whole wheat bread', 1, 'slices'], ['Olive oil', 2, 'tsp']]],
    ['Tuna and white bean salad', [L], 'pescatarian', 2.8, 430, 36, 9, 640, ['fish'], [['Canned tuna', 1, 'cans'], ['Canned white beans', 130, 'g'], ['Salad greens', 80, 'g'], ['Tomatoes', 1, ''], ['Olive oil', 1, 'tbsp']]],
    ['Chickpea curry with rice', [L, D], 'vegan', 2.1, 600, 18, 12, 620, ['coconut'], [['Canned chickpeas', 130, 'g'], ['Light coconut milk', 100, 'ml'], ['Canned tomatoes', 120, 'g'], ['Onions', 0.5, ''], ['Rice', 65, 'g']]],
    ['Turkey chili', [L, D], 'any', 3, 500, 42, 11, 780, ['dairy', 'milk', 'cheese'], [['Ground turkey', 120, 'g'], ['Canned kidney beans', 130, 'g'], ['Canned tomatoes', 150, 'g'], ['Onions', 0.5, ''], ['Cheddar', 25, 'g']]],
    ['Salmon, potatoes and green beans', [D], 'pescatarian', 5.5, 590, 39, 9, 350, ['fish'], [['Salmon', 150, 'g'], ['Potatoes', 250, 'g'], ['Green beans', 150, 'g'], ['Olive oil', 1, 'tsp']]],
    ['Pasta with tomato, white beans and spinach', [L, D], 'vegan', 1.9, 540, 23, 14, 680, ['gluten', 'wheat'], [['Pasta', 85, 'g'], ['Tomato sauce', 120, 'g'], ['Canned white beans', 130, 'g'], ['Spinach', 60, 'g']]],
    ['Egg fried rice with vegetables', [L, D], 'vegetarian', 1.8, 650, 22, 7, 860, ['egg', 'soy', 'gluten', 'wheat'], [['Eggs', 2, ''], ['Rice', 75, 'g'], ['Frozen mixed vegetables', 150, 'g'], ['Soy sauce', 1, 'tbsp'], ['Olive oil', 1, 'tbsp']]],
    ['Chicken and hummus wrap', [L], 'any', 3.2, 500, 41, 9, 680, ['gluten', 'wheat', 'sesame'], [['Chicken breast', 130, 'g'], ['Whole wheat tortillas', 1, ''], ['Hummus', 3, 'tbsp'], ['Salad greens', 40, 'g']]],
    ['Dal with rice', [L, D], 'vegetarian', 1.4, 590, 25, 11, 560, ['dairy', 'milk', 'ghee'], [['Red lentils', 80, 'g'], ['Rice', 65, 'g'], ['Onions', 0.5, ''], ['Tomatoes', 1, ''], ['Ghee', 1, 'tsp']]],
    ['Beef and bean burrito bowl', [L, D], 'any', 3.4, 560, 35, 9, 640, [], [['Lean ground beef', 110, 'g'], ['Rice', 60, 'g'], ['Canned black beans', 90, 'g'], ['Salsa', 3, 'tbsp'], ['Salad greens', 40, 'g']]],
    ['Apple and peanut butter', [S], 'vegan', 0.9, 290, 7, 7, 140, ['nuts', 'peanut'], [['Apples', 1, ''], ['Peanut butter', 2, 'tbsp']]],
    ['Cottage cheese with fruit', [S, B], 'vegetarian', 1.9, 240, 25, 3, 690, ['dairy', 'milk'], [['Cottage cheese', 200, 'g'], ['Frozen berries', 100, 'g']]],
    ['Carrots and hummus', [S], 'vegan', 1.1, 200, 6, 7, 310, ['sesame'], [['Carrots', 120, 'g'], ['Hummus', 4, 'tbsp']]],
    ['Almonds and an orange', [S], 'vegan', 1.1, 230, 7, 7, 0, ['nuts', 'almond'], [['Almonds', 28, 'g'], ['Oranges', 1, '']]],
  ];
  globalThis.HOME_MEALS = rows.map(([name, slots, diet, cost, kcal, protein, fiber, sodium, contains, ing], i) =>
    ({ id: 'home-' + i, kind: 'home', name, slots, diet, cost, kcal, protein, fiber, sodium, contains, ing }));
})();
