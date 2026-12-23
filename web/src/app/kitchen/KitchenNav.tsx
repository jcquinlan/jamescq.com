import { Link, NavLink } from 'react-router-dom'
import { addDays, formatWeek, mondayOf, today } from './week'
import styles from './Kitchen.module.css'

// The kitchen's three pages. This week's meals and its groceries are about
// one week, so moving between them keeps the week.
export function KitchenNav({ week }: { week?: string }) {
  const query = week && week !== mondayOf(today()) ? `?week=${week}` : ''
  return (
    <nav className={styles.tabs} aria-label="Kitchen">
      <NavLink to={`/kitchen${query}`} end>Meals</NavLink>
      <NavLink to={`/kitchen/groceries${query}`}>Groceries</NavLink>
      <NavLink to="/kitchen/recipes">Recipes</NavLink>
    </nav>
  )
}

// The page's heading: which week, with a way to the ones on either side.
export function WeekHeading({ week, title }: { week: string; title: string }) {
  const thisWeek = mondayOf(today())
  return (
    <div className={styles.top}>
      <h1 className={styles.heading}>
        {title} <span className={styles.week}>{formatWeek(week)}</span>
      </h1>
      <div className={styles.weekButtons}>
        {week !== thisWeek && <Link to="?" className={styles.quietLink}>This week</Link>}
        <Link to={`?week=${addDays(week, -7)}`} className={`slip ${styles.square}`} aria-label="Week before" title="Week before">←</Link>
        <Link to={`?week=${addDays(week, 7)}`} className={`slip ${styles.square}`} aria-label="Week after" title="Week after">→</Link>
      </div>
    </div>
  )
}
