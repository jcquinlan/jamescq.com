import { useState } from 'react'
import { Link } from 'react-router-dom'
import { getRecipes, useLoad, type Recipe } from './api'
import { formatDay } from './week'
import { KitchenNav } from './KitchenNav'
import styles from './Kitchen.module.css'

// "30 min · serves 4 · last made Dec 12"
export function recipeFacts(recipe: Recipe) {
  return [
    recipe.minutes && `${recipe.minutes} min`,
    recipe.servings && `serves ${recipe.servings}`,
    recipe.last_made && `last made ${formatDay(recipe.last_made, { month: 'short', day: 'numeric' })}`,
  ].filter(Boolean).join(' · ')
}

// Every recipe we have kept, with a search over names, tags and ingredients.
export default function RecipesPage() {
  const { data: recipes, error } = useLoad(getRecipes, [])
  const [search, setSearch] = useState('')

  const words = search.toLowerCase().split(/\s+/).filter(Boolean)
  const found = recipes?.filter((recipe) => {
    const text = [recipe.title, ...recipe.tags, ...recipe.ingredients.map((i) => i.name)].join(' ').toLowerCase()
    return words.every((word) => text.includes(word))
  })
  const tags = [...new Set(recipes?.flatMap((recipe) => recipe.tags))].sort()

  return (
    <>
      <KitchenNav />
      <div className={styles.top}>
        <h1 className={styles.heading}>Recipes</h1>
        <Link to="/kitchen/recipes/new" className={`slip ${styles.button}`}>New recipe</Link>
      </div>
      {error && <p className={styles.error} role="alert">{error}</p>}

      {recipes && recipes.length === 0 && (
        <p className={styles.quiet}>No recipes yet. Add the first one you both like.</p>
      )}

      {recipes && recipes.length > 0 && (
        <>
          <input
            type="search"
            className={styles.input}
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search by name, tag or ingredient"
            aria-label="Search recipes"
          />
          {tags.length > 0 && (
            <p className={styles.tags}>
              {tags.map((tag) => (
                <button
                  key={tag}
                  type="button"
                  className={styles.tag}
                  aria-pressed={search === tag}
                  onClick={() => setSearch(search === tag ? '' : tag)}
                >{tag}</button>
              ))}
            </p>
          )}

          <ul className={styles.recipes}>
            {found!.map((recipe) => (
              <li key={recipe.id}>
                <h2><Link to={`/kitchen/recipes/${recipe.id}`}>{recipe.title}</Link></h2>
                <p>{[recipeFacts(recipe), recipe.tags.join(', ')].filter(Boolean).join(' · ')}</p>
              </li>
            ))}
          </ul>
          {found!.length === 0 && <p className={styles.quiet}>No recipe matches “{search}”.</p>}
        </>
      )}
    </>
  )
}
