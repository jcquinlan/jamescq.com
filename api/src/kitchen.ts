// Kitchen: recipes, the weekly meal plan and the grocery list, under
// /api/kitchen. index.ts puts requireAuth in front of every route here.
//
// Nothing is scoped to a user: whoever can sign in shares one kitchen.

import { Hono } from 'hono'
import type { Sql } from 'postgres'
import { z } from 'zod'
import { parseBody } from './schemas'
import { buildGroceryList, itemKey, type Ingredient } from './kitchen-helpers'

// The order of the grocery list. web/src/app/kitchen/api.ts has the same list.
export const AISLES = [
  'Produce', 'Meat & fish', 'Dairy & eggs', 'Bakery', 'Pantry', 'Frozen', 'Drinks', 'Household', 'Other',
] as const

const day = z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'Expected a date, YYYY-MM-DD')
  .refine((d) => !Number.isNaN(Date.parse(d)), 'Not a real date')

const IngredientSchema = z.object({
  amount: z.string().trim().max(50),
  name: z.string().trim().min(1).max(120),
  aisle: z.enum(AISLES),
})

const RecipeSchema = z.object({
  title: z.string().trim().min(1).max(255),
  // Shown as a link, so only web addresses: "javascript:..." would run on click.
  source_url: z.string().trim().max(2000).regex(/^https?:\/\//i, 'Must start with http:// or https://').nullable(),
  servings: z.number().int().min(1).max(100).nullable(),
  minutes: z.number().int().min(1).max(10000).nullable(),
  tags: z.array(z.string().trim().toLowerCase().min(1).max(30)).max(20),
  ingredients: z.array(IngredientSchema).max(200),
  steps: z.string().max(20000),
  notes: z.string().max(20000),
})

const MealSchema = z.union([
  z.object({ day, recipe_id: z.number().int() }),
  z.object({ day, note: z.string().trim().min(1).max(255) }),
])

const ExtraSchema = IngredientSchema.extend({ week: day })

const CheckSchema = z.object({
  week: day,
  key: z.string().min(1).max(120),
  checked: z.boolean(),
})

const RECIPE_COLUMNS = ['id', 'title', 'source_url', 'servings', 'minutes', 'tags', 'ingredients', 'steps', 'notes']

export function kitchenRoutes(sql: Sql) {
  const app = new Hono()

  // The JSON body, checked against a schema; or the 400 to answer with.
  async function body<T>(c: { req: { json: () => Promise<unknown> } }, schema: z.ZodType<T>) {
    let json: unknown
    try { json = await c.req.json() } catch { return { error: 'Invalid JSON body' } }
    const parsed = parseBody(schema, json)
    return parsed.success ? { data: parsed.data } : { error: parsed.error }
  }

  const id = (param: string) => (/^\d+$/.test(param) ? Number(param) : null)

  // ─── Recipes ───────────────────────────────────────────────────────────────

  // Every recipe, with the last day it was on the plan.
  app.get('/recipes', async (c) => {
    const recipes = await sql`
      SELECT ${sql(RECIPE_COLUMNS.map((col) => `r.${col}`))},
             (SELECT MAX(day)::text FROM kitchen.meals m
               WHERE m.recipe_id = r.id AND m.day <= CURRENT_DATE) AS last_made
      FROM kitchen.recipes r
      ORDER BY r.title`
    return c.json({ recipes })
  })

  app.get('/recipes/:id', async (c) => {
    const recipes = await sql`
      SELECT ${sql(RECIPE_COLUMNS)} FROM kitchen.recipes WHERE id = ${id(c.req.param('id'))}`
    if (recipes.length === 0) return c.json({ error: 'Recipe not found' }, 404)
    return c.json({ recipe: recipes[0] })
  })

  app.post('/recipes', async (c) => {
    const { data, error } = await body(c, RecipeSchema)
    if (!data) return c.json({ error }, 400)
    const recipes = await sql`
      INSERT INTO kitchen.recipes ${sql({ ...data, ingredients: sql.json(data.ingredients) })}
      RETURNING ${sql(RECIPE_COLUMNS)}`
    return c.json({ recipe: recipes[0] }, 201)
  })

  app.put('/recipes/:id', async (c) => {
    const { data, error } = await body(c, RecipeSchema)
    if (!data) return c.json({ error }, 400)
    const recipes = await sql`
      UPDATE kitchen.recipes SET ${sql({ ...data, ingredients: sql.json(data.ingredients) })}
      WHERE id = ${id(c.req.param('id'))}
      RETURNING ${sql(RECIPE_COLUMNS)}`
    if (recipes.length === 0) return c.json({ error: 'Recipe not found' }, 404)
    return c.json({ recipe: recipes[0] })
  })

  // Also takes the recipe off every day it was planned for (ON DELETE CASCADE).
  app.delete('/recipes/:id', async (c) => {
    const deleted = await sql`
      DELETE FROM kitchen.recipes WHERE id = ${id(c.req.param('id'))} RETURNING id`
    if (deleted.length === 0) return c.json({ error: 'Recipe not found' }, 404)
    return c.json({ success: true })
  })

  // ─── The week's plan ───────────────────────────────────────────────────────

  // The seven days starting at ?week=YYYY-MM-DD.
  app.get('/meals', async (c) => {
    const week = day.safeParse(c.req.query('week'))
    if (!week.success) return c.json({ error: 'week: Expected a date, YYYY-MM-DD' }, 400)
    const meals = await sql`
      SELECT m.id, m.day::text AS day, m.recipe_id, m.note, r.title
      FROM kitchen.meals m LEFT JOIN kitchen.recipes r ON r.id = m.recipe_id
      WHERE m.day >= ${week.data}::date AND m.day < ${week.data}::date + 7
      ORDER BY m.day, m.id`
    return c.json({ meals })
  })

  app.post('/meals', async (c) => {
    const { data, error } = await body(c, MealSchema)
    if (!data) return c.json({ error }, 400)
    if ('recipe_id' in data) {
      const found = await sql`SELECT 1 FROM kitchen.recipes WHERE id = ${data.recipe_id}`
      if (found.length === 0) return c.json({ error: 'Recipe not found' }, 404)
    }
    const meals = await sql`
      INSERT INTO kitchen.meals ${sql(data)} RETURNING id, day::text AS day, recipe_id, note`
    return c.json({ meal: meals[0] }, 201)
  })

  app.delete('/meals/:id', async (c) => {
    const deleted = await sql`
      DELETE FROM kitchen.meals WHERE id = ${id(c.req.param('id'))} RETURNING id`
    if (deleted.length === 0) return c.json({ error: 'Meal not found' }, 404)
    return c.json({ success: true })
  })

  // ─── The week's grocery list ───────────────────────────────────────────────

  // Worked out on every request from the week's meals, so it never goes stale
  // when the plan or a recipe changes.
  app.get('/groceries', async (c) => {
    const week = day.safeParse(c.req.query('week'))
    if (!week.success) return c.json({ error: 'week: Expected a date, YYYY-MM-DD' }, 400)
    const [planned, extras, checks] = await Promise.all([
      sql<{ title: string; ingredients: Ingredient[] }[]>`
        SELECT r.title, r.ingredients
        FROM kitchen.meals m JOIN kitchen.recipes r ON r.id = m.recipe_id
        WHERE m.day >= ${week.data}::date AND m.day < ${week.data}::date + 7
        ORDER BY m.day, m.id`,
      sql<({ id: number } & Ingredient)[]>`
        SELECT id, name, amount, aisle FROM kitchen.grocery_extras
        WHERE week = ${week.data} ORDER BY id`,
      sql<{ key: string }[]>`SELECT key FROM kitchen.grocery_checks WHERE week = ${week.data}`,
    ])
    return c.json({ items: buildGroceryList(planned, extras, checks.map((row) => row.key)) })
  })

  // Something to buy that no recipe asks for.
  app.post('/groceries', async (c) => {
    const { data, error } = await body(c, ExtraSchema)
    if (!data) return c.json({ error }, 400)
    await sql`INSERT INTO kitchen.grocery_extras ${sql(data)}`
    return c.json({ success: true }, 201)
  })

  app.delete('/groceries/:id', async (c) => {
    const deleted = await sql`
      DELETE FROM kitchen.grocery_extras WHERE id = ${id(c.req.param('id'))} RETURNING id`
    if (deleted.length === 0) return c.json({ error: 'Item not found' }, 404)
    return c.json({ success: true })
  })

  // Tick an item off, or put it back.
  app.put('/groceries/check', async (c) => {
    const { data, error } = await body(c, CheckSchema)
    if (!data) return c.json({ error }, 400)
    const key = itemKey(data.key)
    if (data.checked) {
      await sql`INSERT INTO kitchen.grocery_checks (week, key) VALUES (${data.week}, ${key})
                ON CONFLICT DO NOTHING`
    } else {
      await sql`DELETE FROM kitchen.grocery_checks WHERE week = ${data.week} AND key = ${key}`
    }
    return c.json({ success: true })
  })

  return app
}
