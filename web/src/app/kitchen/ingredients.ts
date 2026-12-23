// Reading ingredients out of pasted text, and guessing their aisle.
import type { Aisle, Ingredient, Recipe } from './api'

const NUMBER = String.raw`\d+\s+\d+\/\d+|\d+\/\d+|\d*\s*[½⅓⅔¼¾]|\d*\.?\d+`
const UNIT = 'cups?|tbsp|tablespoons?|tsp|teaspoons?|oz|ounces?|lbs?|pounds?|g|grams?|kg|ml|l|liters?|quarts?|pints?|gallons?|cloves?|cans?|jars?|bottles?|bunch(?:es)?|sticks?|slices?|heads?|packages?|pkg|pinch(?:es)?|dash(?:es)?'
const LINE = new RegExp(String.raw`^(${NUMBER})\s*(?:(${UNIT})\.?(?=\s))?\s*(?:of\s+)?(.+)$`, 'i')

// "- 1 1/2 cups flour, sifted" -> { amount: "1 1/2 cups", name: "flour, sifted" }
// A line with no number in front is all name ("salt to taste").
export function parseIngredientLine(line: string): { amount: string; name: string } {
  const text = line.replace(/^[\s\-–•*▢☐]+/, '').trim()
  const match = text.match(LINE)
  if (!match) return { amount: '', name: text }
  const [, number, unit, name] = match
  return { amount: unit ? `${number.trim()} ${unit}` : number.trim(), name: name.trim() }
}

// The aisle each ingredient was given in the recipes we already have, so the
// same ingredient does not need to be sorted twice.
export function knownAisles(recipes: Recipe[]) {
  const aisles = new Map<string, Aisle>()
  for (const recipe of recipes) {
    for (const ingredient of recipe.ingredients) {
      if (ingredient.aisle !== 'Other') aisles.set(ingredient.name.trim().toLowerCase(), ingredient.aisle)
    }
  }
  return aisles
}

// Several lines of pasted text, as ingredients.
export function parseIngredients(text: string, aisles: Map<string, Aisle>): Ingredient[] {
  return text.split('\n').map((line) => line.trim()).filter(Boolean).map((line) => {
    const { amount, name } = parseIngredientLine(line)
    return { amount, name, aisle: aisles.get(name.toLowerCase()) || 'Other' }
  })
}
