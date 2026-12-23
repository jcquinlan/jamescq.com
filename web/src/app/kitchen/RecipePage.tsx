import { useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { addMeal, getRecipe, useLoad } from './api'
import { formatDay, mondayOf, today } from './week'
import { KitchenNav } from './KitchenNav'
import { recipeFacts } from './RecipesPage'
import styles from './Kitchen.module.css'

// "https://www.example.com/tacos" -> "example.com"
function siteOf(url: string) {
  try {
    return new URL(url).hostname.replace(/^www\./, '')
  } catch {
    return 'the source'   // not an address the browser can read; still a link
  }
}

// One recipe, laid out to cook from.
export default function RecipePage() {
  const id = Number(useParams().id)
  const { data: recipe, error, run } = useLoad(() => getRecipe(id), [id])
  const [day, setDay] = useState(today())
  const [plannedFor, setPlannedFor] = useState<string | null>(null)

  const plan = (e: React.FormEvent) => {
    e.preventDefault()
    setPlannedFor(null)
    run(addMeal({ day, recipe_id: id }).then(() => setPlannedFor(day)))
  }

  if (!recipe) {
    return (
      <>
        <KitchenNav />
        {error && <p className={styles.error} role="alert">{error}</p>}
      </>
    )
  }

  const steps = recipe.steps.split('\n').map((step) => step.trim()).filter(Boolean)
  const facts = recipeFacts(recipe)

  return (
    <>
      <KitchenNav />
      <div className={styles.top}>
        <h1 className={styles.heading}>{recipe.title}</h1>
        <Link to={`/kitchen/recipes/${id}/edit`} className={`slip ${styles.button}`}>Edit</Link>
      </div>
      {error && <p className={styles.error} role="alert">{error}</p>}

      <p className={styles.quiet}>
        {[facts, recipe.tags.join(', ')].filter(Boolean).join(' · ')}
        {recipe.source_url && (
          <>
            {(facts || recipe.tags.length > 0) && ' · '}
            <a href={recipe.source_url} target="_blank" rel="noopener noreferrer">
              from {siteOf(recipe.source_url)}
            </a>
          </>
        )}
      </p>

      <form onSubmit={plan} className={styles.planIt}>
        <label>
          Cook it on
          <input type="date" className={styles.input} value={day} onChange={(e) => setDay(e.target.value)} required />
        </label>
        <button type="submit" className={`slip ${styles.button}`}>Add to the plan</button>
        {plannedFor && (
          <span role="status">
            On the plan for <Link to={`/kitchen?week=${mondayOf(plannedFor)}`}>{formatDay(plannedFor, { weekday: 'long', month: 'short', day: 'numeric' })}</Link>.
          </span>
        )}
      </form>

      {recipe.ingredients.length > 0 && (
        <section className={styles.section}>
          <h2 className={styles.sectionTitle}>Ingredients</h2>
          <ul className={styles.ingredients}>
            {recipe.ingredients.map((ingredient, i) => (
              <li key={i}><span className={styles.amount}>{ingredient.amount}</span> {ingredient.name}</li>
            ))}
          </ul>
        </section>
      )}

      {steps.length > 0 && (
        <section className={styles.section}>
          <h2 className={styles.sectionTitle}>Steps</h2>
          <ol className={styles.steps}>
            {steps.map((step, i) => <li key={i}>{step}</li>)}
          </ol>
        </section>
      )}

      {recipe.notes.trim() && (
        <section className={styles.section}>
          <h2 className={styles.sectionTitle}>Notes</h2>
          <p className={styles.notes}>{recipe.notes}</p>
        </section>
      )}
    </>
  )
}
