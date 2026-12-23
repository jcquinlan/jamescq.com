-- Kitchen: recipes, the weekly meal plan and the grocery list.
--
-- Everything here is shared by everyone who can sign in (one household), so
-- no table has a user_id.

CREATE SCHEMA IF NOT EXISTS kitchen;

CREATE TABLE IF NOT EXISTS kitchen.recipes (
    id SERIAL PRIMARY KEY,
    title VARCHAR(255) NOT NULL,
    source_url TEXT,
    servings INTEGER,
    minutes INTEGER,
    tags TEXT[] NOT NULL DEFAULT '{}',
    -- [{ "amount": "2 cups", "name": "flour", "aisle": "Pantry" }, ...]
    -- A recipe is always read and saved whole, so its ingredients live in it.
    ingredients JSONB NOT NULL DEFAULT '[]',
    -- One step per line.
    steps TEXT NOT NULL DEFAULT '',
    notes TEXT NOT NULL DEFAULT '',
    created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT CURRENT_TIMESTAMP
);

-- One thing to eat on one day: a recipe, or a note such as "leftovers".
CREATE TABLE IF NOT EXISTS kitchen.meals (
    id SERIAL PRIMARY KEY,
    day DATE NOT NULL,
    recipe_id INTEGER REFERENCES kitchen.recipes(id) ON DELETE CASCADE,
    note VARCHAR(255),
    created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT meal_is_recipe_or_note CHECK ((recipe_id IS NULL) <> (note IS NULL))
);

CREATE INDEX IF NOT EXISTS idx_meals_day ON kitchen.meals(day);

-- The grocery list of a week is worked out from that week's meals. These two
-- tables hold what cannot be worked out: things added by hand, and what has
-- been ticked off. "week" is the Monday the week starts on.
CREATE TABLE IF NOT EXISTS kitchen.grocery_extras (
    id SERIAL PRIMARY KEY,
    week DATE NOT NULL,
    name VARCHAR(120) NOT NULL,
    amount VARCHAR(50) NOT NULL DEFAULT '',
    aisle VARCHAR(30) NOT NULL DEFAULT 'Other'
);

CREATE INDEX IF NOT EXISTS idx_grocery_extras_week ON kitchen.grocery_extras(week);

-- "key" is the item's name in lower case, which is what the list is merged by.
CREATE TABLE IF NOT EXISTS kitchen.grocery_checks (
    week DATE NOT NULL,
    key VARCHAR(120) NOT NULL,
    PRIMARY KEY (week, key)
);
