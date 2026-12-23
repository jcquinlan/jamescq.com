-- The first recipes in the kitchen, loaded once.
--
-- Recipes are data, and normally go in through the site. These were asked for
-- as a list of links, and a migration is the only way into the live database
-- from outside it. kitchen.seeds remembers that this file has run, so a recipe
-- deleted on the site does not come back with the next deploy.
--
-- Steps are written in our own words; each recipe links to where it is from.

CREATE TABLE IF NOT EXISTS kitchen.seeds (
    name TEXT PRIMARY KEY,
    ran_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT CURRENT_TIMESTAMP
);

DO $seed$
BEGIN
  IF EXISTS (SELECT 1 FROM kitchen.seeds WHERE name = '11-kitchen-first-recipes') THEN
    RETURN;
  END IF;

  INSERT INTO kitchen.recipes (title, source_url, servings, minutes, tags, ingredients, steps, notes) VALUES
  (
    'Roasted sweet potato and black bean burrito bowls',
    'https://www.shelikesfood.com/sweet-potato-and-black-bean-burrito-bowls/',
    4, 55, '{vegan,bowls}',
    $json$[
      {"amount": "1 large", "name": "sweet potato", "aisle": "Produce"},
      {"amount": "1 cup", "name": "green bell pepper, diced small", "aisle": "Produce"},
      {"amount": "1/3 cup", "name": "onion, diced", "aisle": "Produce"},
      {"amount": "1", "name": "jalapeño (optional)", "aisle": "Produce"},
      {"amount": "3 cloves", "name": "garlic", "aisle": "Produce"},
      {"amount": "1", "name": "lime", "aisle": "Produce"},
      {"amount": "1 bunch", "name": "cilantro", "aisle": "Produce"},
      {"amount": "2 cans", "name": "black beans (15 oz)", "aisle": "Pantry"},
      {"amount": "2 cups", "name": "cooked rice", "aisle": "Pantry"},
      {"amount": "5 tsp", "name": "olive oil", "aisle": "Pantry"},
      {"amount": "3 tsp", "name": "ground cumin", "aisle": "Pantry"},
      {"amount": "2 tsp", "name": "paprika", "aisle": "Pantry"},
      {"amount": "1 tsp", "name": "smoked paprika", "aisle": "Pantry"},
      {"amount": "1 tsp", "name": "granulated garlic", "aisle": "Pantry"},
      {"amount": "", "name": "salt and pepper", "aisle": "Pantry"}
    ]$json$,
    E'Heat the oven to 425°F. Cut the sweet potato into bite-size pieces and toss on a sheet pan with 3 tsp of the oil, 1 tsp cumin, the granulated garlic, 1 tsp paprika and 1/2 tsp smoked paprika. Roast until tender, 30 to 35 minutes.\n'
    'For the beans, soften the onion and green pepper in the rest of the oil over medium heat, 3 to 5 minutes. Add the minced garlic and jalapeño for a minute.\n'
    'Add both cans of beans with their liquid, 2 tsp cumin, 1 tsp paprika, 1/2 tsp smoked paprika, salt and pepper. Mash to the texture you like.\n'
    'Stir the juice of half the lime, a handful of chopped cilantro and salt into the rice.\n'
    'Build bowls of rice, beans and sweet potato, and add toppings.',
    'Do not drain the beans. The original tops the bowls with guacamole and salsa, with tortilla chips on the side.'
  ),
  (
    'Garlic-almond tofu lettuce cups with ginger rice and dates',
    'https://www.purplecarrot.com/recipe/taiwanese-tofu-lettuce-cups-with-dates-gingered-jasmine-rice',
    2, 30, '{vegan}',
    $json$[
      {"amount": "1 oz", "name": "ginger", "aisle": "Produce"},
      {"amount": "2 cloves", "name": "garlic", "aisle": "Produce"},
      {"amount": "1", "name": "scallion", "aisle": "Produce"},
      {"amount": "1", "name": "romaine lettuce heart", "aisle": "Produce"},
      {"amount": "1 bunch", "name": "cilantro", "aisle": "Produce"},
      {"amount": "2 oz", "name": "dates", "aisle": "Produce"},
      {"amount": "10 oz", "name": "extra firm tofu", "aisle": "Dairy & eggs"},
      {"amount": "8.8 oz", "name": "precooked brown rice", "aisle": "Pantry"},
      {"amount": "2 tbsp", "name": "sliced almonds", "aisle": "Pantry"},
      {"amount": "4 tbsp", "name": "mirin", "aisle": "Pantry"},
      {"amount": "3 tsp", "name": "low-sodium tamari", "aisle": "Pantry"},
      {"amount": "3 tbsp", "name": "vegetable oil", "aisle": "Pantry"},
      {"amount": "", "name": "salt and pepper", "aisle": "Pantry"}
    ]$json$,
    E'Cook the rice with the minced ginger.\n'
    'Pat the tofu dry, crumble it, and crisp it in oil.\n'
    'Make the garlic-almond sauce with the garlic, scallion, almonds, dates, mirin and tamari.\n'
    'Serve the tofu in the lettuce leaves with the rice, topped with cilantro.',
    'The source page only gave the headings of the steps to a reader that is not signed in, so these steps are an outline. Follow the link for the full method.'
  ),
  (
    'Crispy black bean tacos with cilantro lime sauce',
    'https://pinchofyum.com/crispy-black-bean-tacos-with-cilantro-lime-sauce',
    4, 25, '{vegetarian,tacos,weeknight}',
    $json$[
      {"amount": "1 can", "name": "black beans (14 oz)", "aisle": "Pantry"},
      {"amount": "1/4 cup", "name": "salsa", "aisle": "Pantry"},
      {"amount": "1 tbsp", "name": "taco seasoning", "aisle": "Pantry"},
      {"amount": "8", "name": "small flour tortillas", "aisle": "Bakery"},
      {"amount": "1/2 cup", "name": "olive oil", "aisle": "Pantry"},
      {"amount": "1/4 cup", "name": "avocado oil", "aisle": "Pantry"},
      {"amount": "1/2 cup", "name": "green onions, chopped", "aisle": "Produce"},
      {"amount": "1 bunch", "name": "cilantro", "aisle": "Produce"},
      {"amount": "2 cloves", "name": "garlic", "aisle": "Produce"},
      {"amount": "2", "name": "lime", "aisle": "Produce"},
      {"amount": "1/2 cup", "name": "sour cream", "aisle": "Dairy & eggs"},
      {"amount": "1/2 tsp", "name": "salt", "aisle": "Pantry"}
    ]$json$,
    E'For the sauce, blend the avocado oil, 1/4 cup water, green onions, 1/2 cup cilantro leaves, garlic, salt, the juice of both limes and the sour cream until fairly smooth.\n'
    'Blend the rinsed and drained beans with the salsa and taco seasoning. Cook in a skillet with a little oil for about 5 minutes.\n'
    'Spread a few tablespoons of filling on each tortilla and fold it in half. It makes 6 to 8.\n'
    'Fry the tacos in oil over medium heat until crisp and golden on both sides. Serve with the sauce for dipping.',
    'Butter works for frying in place of the olive oil. Use avocado in place of the sour cream to make it vegan.'
  );

  INSERT INTO kitchen.seeds (name) VALUES ('11-kitchen-first-recipes');
END
$seed$;
