import { useEffect, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { AISLES, createRecipe, deleteRecipe, getRecipes, updateRecipe, useLoad, type Aisle, type Ingredient } from './api'
import { knownAisles, parseIngredients } from './ingredients'
import { KitchenNav } from './KitchenNav'
import styles from './Kitchen.module.css'

const BLANK: Ingredient = { amount: '', name: '', aisle: 'Other' }

// Writing down a new recipe, or changing one. Nothing is saved until Save.
export default function RecipeEditPage() {
  const params = useParams()
  const id = params.id ? Number(params.id) : null   // null for a new recipe
  const navigate = useNavigate()
  // Every recipe, not just this one: the others tell us which aisle an
  // ingredient belongs in.
  const { data: recipes, error: loadError } = useLoad(getRecipes, [])
  const [error, setError] = useState<string | null>(null)
  const [saving, setSaving] = useState(false)

  const [title, setTitle] = useState('')
  const [sourceUrl, setSourceUrl] = useState('')
  const [servings, setServings] = useState('')
  const [minutes, setMinutes] = useState('')
  const [tags, setTags] = useState('')
  const [ingredients, setIngredients] = useState<Ingredient[]>([BLANK])
  const [steps, setSteps] = useState('')
  const [notes, setNotes] = useState('')

  // Fill the form in once, when the recipe arrives.
  const recipe = id ? recipes?.find((r) => r.id === id) : undefined
  useEffect(() => {
    if (!recipe) return
    setTitle(recipe.title)
    setSourceUrl(recipe.source_url || '')
    setServings(recipe.servings?.toString() || '')
    setMinutes(recipe.minutes?.toString() || '')
    setTags(recipe.tags.join(', '))
    setIngredients([...recipe.ingredients, BLANK])
    setSteps(recipe.steps)
    setNotes(recipe.notes)
  }, [recipe?.id])

  const aisles = knownAisles(recipes || [])

  const setIngredient = (index: number, change: Partial<Ingredient>) => {
    const next = ingredients.map((ingredient, i) => (i === index ? { ...ingredient, ...change } : ingredient))
    // Always one empty row at the end, to type the next one into.
    setIngredients(next[next.length - 1].name.trim() ? [...next, BLANK] : next)
  }

  // A whole list pasted into one name field becomes one row per line.
  const paste = (index: number, e: React.ClipboardEvent) => {
    const text = e.clipboardData.getData('text')
    if (!text.includes('\n')) return
    e.preventDefault()
    setIngredients([
      ...ingredients.slice(0, index),
      ...parseIngredients(text, aisles),
      ...ingredients.slice(index + 1).filter((ingredient) => ingredient.name.trim()),
      BLANK,
    ])
  }

  // An ingredient we have used before goes in the aisle it had then.
  const guessAisle = (index: number) => {
    const known = aisles.get(ingredients[index].name.trim().toLowerCase())
    if (known && ingredients[index].aisle === 'Other') setIngredient(index, { aisle: known })
  }

  const save = async (e: React.FormEvent) => {
    e.preventDefault()
    const fields = {
      title,
      source_url: sourceUrl.trim() || null,
      servings: servings ? Number(servings) : null,
      minutes: minutes ? Number(minutes) : null,
      tags: tags.split(',').map((tag) => tag.trim()).filter(Boolean),
      ingredients: ingredients.filter((ingredient) => ingredient.name.trim()),
      steps,
      notes,
    }
    setSaving(true)
    setError(null)
    try {
      const saved = id ? await updateRecipe(id, fields) : await createRecipe(fields)
      navigate(`/kitchen/recipes/${saved.id}`)
    } catch (err) {
      setError(err instanceof Error ? err.message : String(err))
      setSaving(false)
    }
  }

  const remove = async () => {
    if (!confirm(`Delete “${title}”? It also comes off every day it was planned for.`)) return
    try {
      await deleteRecipe(id!)
      navigate('/kitchen/recipes')
    } catch (err) {
      setError(err instanceof Error ? err.message : String(err))
    }
  }

  const missing = id && recipes && !recipe
  if (id && !recipe) {
    return (
      <>
        <KitchenNav />
        {loadError && <p className={styles.error} role="alert">{loadError}</p>}
        {missing && <p className={styles.error} role="alert">Recipe not found.</p>}
      </>
    )
  }

  return (
    <>
      <KitchenNav />
      <form onSubmit={save} className={styles.recipeForm}>
        <input
          className={styles.titleInput}
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          placeholder="Name of the recipe"
          aria-label="Name of the recipe"
          maxLength={255}
          required
          autoFocus={!id}
        />

        <div className={styles.facts}>
          <label className={styles.field}>
            Serves
            <input className={styles.input} type="number" min={1} max={100} value={servings} onChange={(e) => setServings(e.target.value)} />
          </label>
          <label className={styles.field}>
            Minutes
            <input className={styles.input} type="number" min={1} max={10000} value={minutes} onChange={(e) => setMinutes(e.target.value)} />
          </label>
          <label className={styles.field}>
            Tags, with commas between
            <input className={styles.input} value={tags} onChange={(e) => setTags(e.target.value)} placeholder="weeknight, vegetarian" />
          </label>
        </div>

        <label className={styles.field}>
          Where it is from
          <input className={styles.input} type="url" value={sourceUrl} onChange={(e) => setSourceUrl(e.target.value)} placeholder="https://" maxLength={2000} />
        </label>

        <fieldset className={styles.fieldset}>
          <legend className={styles.sectionTitle}>Ingredients</legend>
          <p className={styles.hint}>Paste a whole list into a name and it is split into rows. The aisle is where it goes on the grocery list.</p>
          {ingredients.map((ingredient, i) => (
            <div key={i} className={styles.ingredientRow}>
              <input
                className={styles.input}
                value={ingredient.amount}
                onChange={(e) => setIngredient(i, { amount: e.target.value })}
                // Examples only in the empty row; beside a name they read as amounts.
                placeholder={ingredient.name ? undefined : '2 cups'}
                aria-label={`Amount of ingredient ${i + 1}`}
                maxLength={50}
              />
              <input
                className={styles.input}
                value={ingredient.name}
                onChange={(e) => setIngredient(i, { name: e.target.value })}
                onPaste={(e) => paste(i, e)}
                onBlur={() => guessAisle(i)}
                placeholder="flour"
                aria-label={`Name of ingredient ${i + 1}`}
                maxLength={120}
              />
              <select
                className={styles.input}
                value={ingredient.aisle}
                onChange={(e) => setIngredient(i, { aisle: e.target.value as Aisle })}
                aria-label={`Aisle of ingredient ${i + 1}`}
              >
                {AISLES.map((aisle) => <option key={aisle}>{aisle}</option>)}
              </select>
              <button
                type="button"
                className={styles.remove}
                aria-label={`Remove ingredient ${i + 1}`}
                title="Remove"
                // The empty last row stays.
                disabled={i === ingredients.length - 1}
                onClick={() => setIngredients(ingredients.filter((_, j) => j !== i))}
              >×</button>
            </div>
          ))}
        </fieldset>

        <label className={styles.field}>
          <span className={styles.sectionTitle}>Steps</span>
          <span className={styles.hint}>One on each line.</span>
          <textarea className={styles.textarea} rows={8} value={steps} onChange={(e) => setSteps(e.target.value)} maxLength={20000} />
        </label>

        <label className={styles.field}>
          <span className={styles.sectionTitle}>Notes</span>
          <textarea className={styles.textarea} rows={3} value={notes} onChange={(e) => setNotes(e.target.value)} maxLength={20000} placeholder="What we changed, what to serve it with" />
        </label>

        {error && <p className={styles.error} role="alert">{error}</p>}

        <div className={styles.formButtons}>
          <button type="submit" className={`slip ${styles.button}`} disabled={saving}>{saving ? 'Saving...' : 'Save'}</button>
          <Link to={id ? `/kitchen/recipes/${id}` : '/kitchen/recipes'} className={styles.quietLink}>Cancel</Link>
          {id && <button type="button" className={styles.delete} onClick={remove}>Delete</button>}
        </div>
      </form>
    </>
  )
}
