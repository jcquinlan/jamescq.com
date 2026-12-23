// Building the grocery list: merging the ingredients of a week's recipes, and
// adding up their amounts where that can be done.

export interface Ingredient {
  amount: string
  name: string
  aisle: string
}

export interface GroceryItem {
  key: string          // the name in lower case; what items are merged by
  name: string
  amount: string
  aisle: string
  recipes: string[]    // titles of the recipes that need it
  extra_ids: number[]  // rows of kitchen.grocery_extras, if it was added by hand
  checked: boolean
}

const FRACTIONS: Record<string, number> = { '½': 1 / 2, '⅓': 1 / 3, '⅔': 2 / 3, '¼': 1 / 4, '¾': 3 / 4 }

// "1 1/2 cups" -> { quantity: 1.5, unit: "cups" }. Null if it does not start
// with a number ("a pinch").
export function parseAmount(amount: string): { quantity: number; unit: string } | null {
  const match = amount.trim().match(/^(\d+\s+\d+\/\d+|\d+\/\d+|\d*\s*[½⅓⅔¼¾]|\d*\.?\d+)\s*(.*)$/)
  if (!match) return null
  const quantity = match[1].split(/\s+|(?=[½⅓⅔¼¾])/).filter(Boolean).reduce((sum, part) => {
    if (part in FRACTIONS) return sum + FRACTIONS[part]
    const [top, bottom] = part.split('/')
    return sum + Number(top) / Number(bottom ?? 1)
  }, 0)
  if (!Number.isFinite(quantity)) return null
  return { quantity, unit: match[2].trim() }
}

// 1.5 -> "1 1/2". Other fractions are shown as decimals.
export function formatQuantity(quantity: number): string {
  const whole = Math.floor(quantity)
  const rest = quantity - whole
  const named = Object.entries({ '1/4': 0.25, '1/3': 1 / 3, '1/2': 0.5, '2/3': 2 / 3, '3/4': 0.75 })
    .find(([, value]) => Math.abs(value - rest) < 0.01)
  if (named) return whole ? `${whole} ${named[0]}` : named[0]
  return String(Math.round(quantity * 100) / 100)
}

// "cup" and "Cups" are the same unit.
const unitKey = (unit: string) => unit.toLowerCase().replace(/s$/, '')

// ["1 cup", "2 cups", "a pinch"] -> "3 cups + a pinch". Amounts in the same
// unit are added up; the rest are listed, because converting between units
// (a cup of flour to grams) depends on the ingredient.
export function combineAmounts(amounts: string[]): string {
  const sums = new Map<string, { quantity: number; unit: string }>()
  const others: string[] = []
  for (const amount of amounts.map((a) => a.trim()).filter(Boolean)) {
    const parsed = parseAmount(amount)
    if (!parsed) {
      others.push(amount)
      continue
    }
    const sum = sums.get(unitKey(parsed.unit))
    if (sum) {
      sum.quantity += parsed.quantity
      // The plural, if either was: "1 cup" + "2 cups" is "3 cups".
      if (parsed.unit.length > sum.unit.length) sum.unit = parsed.unit
    } else {
      sums.set(unitKey(parsed.unit), parsed)
    }
  }
  return [
    ...[...sums.values()].map((s) => `${formatQuantity(s.quantity)} ${s.unit}`.trim()),
    ...others,
  ].join(' + ')
}

export const itemKey = (name: string) => name.trim().toLowerCase()

// One list from everything a week needs. `planned` has one entry per planned
// meal, so a recipe planned twice counts twice.
export function buildGroceryList(
  planned: { title: string; ingredients: Ingredient[] }[],
  extras: ({ id: number } & Ingredient)[],
  checkedKeys: string[],
): GroceryItem[] {
  const items = new Map<string, GroceryItem & { amounts: string[] }>()
  const add = (ingredient: Ingredient, from: { recipe?: string; extraId?: number }) => {
    const key = itemKey(ingredient.name)
    let item = items.get(key)
    if (!item) {
      item = {
        key, name: ingredient.name.trim(), amount: '', aisle: ingredient.aisle,
        recipes: [], extra_ids: [], checked: checkedKeys.includes(key), amounts: [],
      }
      items.set(key, item)
    }
    if (item.aisle === 'Other') item.aisle = ingredient.aisle
    item.amounts.push(ingredient.amount)
    if (from.recipe && !item.recipes.includes(from.recipe)) item.recipes.push(from.recipe)
    if (from.extraId) item.extra_ids.push(from.extraId)
  }

  for (const recipe of planned) {
    for (const ingredient of recipe.ingredients) add(ingredient, { recipe: recipe.title })
  }
  for (const extra of extras) add(extra, { extraId: extra.id })

  return [...items.values()]
    .map(({ amounts, ...item }) => ({ ...item, amount: combineAmounts(amounts) }))
    .sort((a, b) => a.name.localeCompare(b.name))
}
