// The kitchen's side of the API (api/src/kitchen.ts): its types, one function
// per request, and a hook to load data into a page.
import { useCallback, useEffect, useState } from 'react'

// The order of the grocery list. api/src/kitchen.ts has the same list.
export const AISLES = [
  'Produce', 'Meat & fish', 'Dairy & eggs', 'Bakery', 'Pantry', 'Frozen', 'Drinks', 'Household', 'Other',
] as const
export type Aisle = (typeof AISLES)[number]

export interface Ingredient {
  amount: string
  name: string
  aisle: Aisle
}

export interface RecipeFields {
  title: string
  source_url: string | null
  servings: number | null
  minutes: number | null
  tags: string[]
  ingredients: Ingredient[]
  steps: string   // one step per line
  notes: string
}

export interface Recipe extends RecipeFields {
  id: number
  last_made?: string | null   // YYYY-MM-DD; only in the list of all recipes
}

export interface Meal {
  id: number
  day: string                 // YYYY-MM-DD
  recipe_id: number | null
  title: string | null        // the recipe's
  note: string | null
}

export interface GroceryItem {
  key: string
  name: string
  amount: string
  aisle: Aisle
  recipes: string[]
  extra_ids: number[]
  checked: boolean
}

// Throws with the API's own message, so pages can show it.
async function request<T>(path: string, method = 'GET', body?: unknown): Promise<T> {
  const res = await fetch(`/api/kitchen${path}`, {
    method,
    headers: body ? { 'Content-Type': 'application/json' } : undefined,
    body: body ? JSON.stringify(body) : undefined,
  })
  const data = await res.json().catch(() => null)
  if (!res.ok) throw new Error(data?.error || `The server answered ${res.status}`)
  return data
}

export const getRecipes = () => request<{ recipes: Recipe[] }>('/recipes').then((d) => d.recipes)
export const getRecipe = (id: number) => request<{ recipe: Recipe }>(`/recipes/${id}`).then((d) => d.recipe)
export const createRecipe = (recipe: RecipeFields) => request<{ recipe: Recipe }>('/recipes', 'POST', recipe).then((d) => d.recipe)
export const updateRecipe = (id: number, recipe: RecipeFields) => request<{ recipe: Recipe }>(`/recipes/${id}`, 'PUT', recipe).then((d) => d.recipe)
export const deleteRecipe = (id: number) => request(`/recipes/${id}`, 'DELETE')

export const getMeals = (week: string) => request<{ meals: Meal[] }>(`/meals?week=${week}`).then((d) => d.meals)
export const addMeal = (meal: { day: string; recipe_id: number } | { day: string; note: string }) => request('/meals', 'POST', meal)
export const removeMeal = (id: number) => request(`/meals/${id}`, 'DELETE')

export const getGroceries = (week: string) => request<{ items: GroceryItem[] }>(`/groceries?week=${week}`).then((d) => d.items)
export const addGrocery = (item: Ingredient & { week: string }) => request('/groceries', 'POST', item)
export const removeGrocery = (id: number) => request(`/groceries/${id}`, 'DELETE')
export const checkGrocery = (week: string, key: string, checked: boolean) => request('/groceries/check', 'PUT', { week, key, checked })

// Loads data when the page appears and whenever `deps` change. `data` is null
// until the first answer; `error` is the last failure, of a load or of
// anything passed to `run`.
export function useLoad<T>(load: () => Promise<T>, deps: unknown[]) {
  const [data, setData] = useState<T | null>(null)
  const [error, setError] = useState<string | null>(null)
  const fail = (err: unknown) => setError(err instanceof Error ? err.message : String(err))

  const reload = useCallback(() => load().then((d) => { setData(d); setError(null) }, fail), deps)
  useEffect(() => { reload() }, [reload])

  // Make a change, then load again to show it.
  const run = (change: Promise<unknown>) => change.then(reload, fail)

  return { data, setData, error, reload, run }
}
