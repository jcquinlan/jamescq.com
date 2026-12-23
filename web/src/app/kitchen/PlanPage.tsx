import { useState } from 'react'
import { Link } from 'react-router-dom'
import { addMeal, getMeals, getRecipes, removeMeal, useLoad, type Recipe } from './api'
import { formatDay, today, useWeek, weekDays } from './week'
import { KitchenNav, WeekHeading } from './KitchenNav'
import styles from './Kitchen.module.css'

// What we are eating each day of one week.
export default function PlanPage() {
  const week = useWeek()
  const meals = useLoad(() => getMeals(week), [week])
  const recipes = useLoad(getRecipes, [])
  const error = meals.error || recipes.error

  return (
    <>
      <KitchenNav week={week} />
      <WeekHeading week={week} title="Meals" />
      {error && <p className={styles.error} role="alert">{error}</p>}

      {/* What the fields below suggest while typing. */}
      <datalist id="recipe-titles">
        {recipes.data?.map((recipe) => <option key={recipe.id} value={recipe.title} />)}
      </datalist>

      {meals.data && weekDays(week).map((day) => (
        <section key={day} className={styles.day} aria-current={day === today() ? 'date' : undefined}>
          <h2 className={styles.dayName}>
            {formatDay(day, { weekday: 'long' })}
            <span>{formatDay(day, { month: 'short', day: 'numeric' })}</span>
          </h2>
          <div>
            <ul className={styles.meals}>
              {meals.data!.filter((meal) => meal.day === day).map((meal) => (
                <li key={meal.id}>
                  {meal.recipe_id
                    ? <Link to={`/kitchen/recipes/${meal.recipe_id}`}>{meal.title}</Link>
                    : <span>{meal.note}</span>}
                  <button
                    type="button"
                    className={styles.remove}
                    aria-label={`Take ${meal.title || meal.note} off ${formatDay(day, { weekday: 'long' })}`}
                    title="Take off the plan"
                    onClick={() => meals.run(removeMeal(meal.id))}
                  >×</button>
                </li>
              ))}
            </ul>
            <AddMeal
              day={day}
              recipes={recipes.data || []}
              onAdd={(meal) => meals.run(addMeal(meal))}
            />
          </div>
        </section>
      ))}

      {meals.data && (
        <p className={styles.after}>
          <Link to={`/kitchen/groceries?week=${week}`}>The grocery list for this week</Link>
        </p>
      )}
    </>
  )
}

// One field per day. Typing a recipe's name plans that recipe; anything else
// ("leftovers", "out with friends") is kept as a note.
function AddMeal({ day, recipes, onAdd }: {
  day: string
  recipes: Recipe[]
  onAdd: (meal: { day: string; recipe_id: number } | { day: string; note: string }) => void
}) {
  const [text, setText] = useState('')

  const submit = (e: React.FormEvent) => {
    e.preventDefault()
    const typed = text.trim()
    if (!typed) return
    const recipe = recipes.find((r) => r.title.toLowerCase() === typed.toLowerCase())
    onAdd(recipe ? { day, recipe_id: recipe.id } : { day, note: typed })
    setText('')
  }

  return (
    <form onSubmit={submit} className={styles.addMeal}>
      <input
        className={styles.input}
        list="recipe-titles"
        value={text}
        onChange={(e) => setText(e.target.value)}
        placeholder="Add a recipe or a note"
        aria-label={`Add a meal on ${formatDay(day, { weekday: 'long' })}`}
        maxLength={255}
      />
      {text.trim() && <button type="submit" className={`slip ${styles.button}`}>Add</button>}
    </form>
  )
}
