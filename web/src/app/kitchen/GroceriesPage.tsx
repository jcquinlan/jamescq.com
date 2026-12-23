import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { AISLES, addGrocery, checkGrocery, getGroceries, removeGrocery, useLoad, type Aisle, type GroceryItem } from './api'
import { formatWeek, useWeek } from './week'
import { KitchenNav, WeekHeading } from './KitchenNav'
import styles from './Kitchen.module.css'

// How often the list is fetched again while it is open, so that two phones in
// the same shop see each other's ticks.
const REFRESH_MS = 15_000

// The week's list as plain text, to paste into a message.
function asText(week: string, items: GroceryItem[]) {
  const lines = [`Groceries, ${formatWeek(week)}`]
  for (const aisle of AISLES) {
    const inAisle = items.filter((item) => item.aisle === aisle && !item.checked)
    if (inAisle.length === 0) continue
    lines.push('', aisle)
    for (const item of inAisle) lines.push(`- ${item.name}${item.amount ? ` (${item.amount})` : ''}`)
  }
  return lines.join('\n')
}

// Everything to buy for one week: what its meals need, plus anything added by
// hand. The list is worked out by the API each time it is asked for.
export default function GroceriesPage() {
  const week = useWeek()
  const { data: items, setData, error, reload, run } = useLoad(() => getGroceries(week), [week])
  const [copied, setCopied] = useState(false)

  useEffect(() => {
    const timer = setInterval(reload, REFRESH_MS)
    addEventListener('focus', reload)
    return () => {
      clearInterval(timer)
      removeEventListener('focus', reload)
    }
  }, [reload])

  // Shown ticked at once; the reload after it puts things right if it failed.
  const check = (item: GroceryItem, checked: boolean) => {
    setData(items!.map((i) => (i.key === item.key ? { ...i, checked } : i)))
    run(checkGrocery(week, item.key, checked))
  }

  const copy = async () => {
    await navigator.clipboard.writeText(asText(week, items!))
    setCopied(true)
    setTimeout(() => setCopied(false), 2000)
  }

  const left = items?.filter((item) => !item.checked).length

  return (
    <>
      <KitchenNav week={week} />
      <WeekHeading week={week} title="Groceries" />
      {error && <p className={styles.error} role="alert">{error}</p>}

      {items && (
        <>
          {items.length === 0
            ? (
              <p className={styles.quiet}>
                Nothing to buy yet. <Link to={`/kitchen?week=${week}`}>Plan some meals</Link>, or add things below.
              </p>
            )
            : (
              <p className={styles.summary}>
                <span>{left === 0 ? 'All done.' : `${left} of ${items.length} left to get`}</span>
                <button type="button" className={`slip ${styles.button}`} onClick={copy} disabled={left === 0}>
                  {copied ? 'Copied' : 'Copy list'}
                </button>
              </p>
            )}

          {AISLES.filter((aisle) => items.some((item) => item.aisle === aisle)).map((aisle) => (
            <section key={aisle} className={styles.aisle}>
              <h2 className={styles.aisleName}>{aisle}</h2>
              <ul className={styles.groceries}>
                {items.filter((item) => item.aisle === aisle).map((item) => (
                  <li key={item.key}>
                    <label className={item.checked ? styles.got : undefined}>
                      <input type="checkbox" checked={item.checked} onChange={(e) => check(item, e.target.checked)} />
                      <span>
                        <span className={styles.itemName}>{item.name}</span>
                        {item.amount && <span className={styles.amount}> {item.amount}</span>}
                        {item.recipes.length > 0 && <span className={styles.forRecipes}>{item.recipes.join(', ')}</span>}
                      </span>
                    </label>
                    {/* Only what was added by hand can be removed here; the rest follows the plan. */}
                    {item.extra_ids.length > 0 && (
                      <button
                        type="button"
                        className={styles.remove}
                        aria-label={`Remove ${item.name}`}
                        title={item.recipes.length > 0 ? 'Remove what was added by hand' : 'Remove'}
                        onClick={() => run(Promise.all(item.extra_ids.map(removeGrocery)))}
                      >×</button>
                    )}
                  </li>
                ))}
              </ul>
            </section>
          ))}

          <AddGrocery onAdd={(item) => run(addGrocery({ ...item, week }))} />
        </>
      )}
    </>
  )
}

function AddGrocery({ onAdd }: { onAdd: (item: { name: string; amount: string; aisle: Aisle }) => void }) {
  const [name, setName] = useState('')
  const [amount, setAmount] = useState('')
  const [aisle, setAisle] = useState<Aisle>('Other')

  const submit = (e: React.FormEvent) => {
    e.preventDefault()
    if (!name.trim()) return
    onAdd({ name, amount, aisle })
    setName('')
    setAmount('')
  }

  return (
    <form onSubmit={submit} className={styles.addGrocery}>
      <h2 className={styles.aisleName}>Something else</h2>
      <div className={styles.addGroceryFields}>
        <input className={styles.input} value={name} onChange={(e) => setName(e.target.value)} placeholder="Paper towels" aria-label="Item" maxLength={120} required />
        <input className={styles.input} value={amount} onChange={(e) => setAmount(e.target.value)} placeholder="How much" aria-label="Amount" maxLength={50} />
        <select className={styles.input} value={aisle} onChange={(e) => setAisle(e.target.value as Aisle)} aria-label="Aisle">
          {AISLES.map((a) => <option key={a}>{a}</option>)}
        </select>
        <button type="submit" className={`slip ${styles.button}`}>Add</button>
      </div>
    </form>
  )
}
