// Days and weeks. A day is always a 'YYYY-MM-DD' string, in the browser's own
// time zone; a week is named by its Monday.
import { useSearchParams } from 'react-router-dom'

const toDate = (day: string) => {
  const [y, m, d] = day.split('-').map(Number)
  return new Date(y, m - 1, d)
}
const toDay = (date: Date) =>
  `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`

export const today = () => toDay(new Date())

export function addDays(day: string, count: number) {
  const date = toDate(day)
  date.setDate(date.getDate() + count)
  return toDay(date)
}

export function mondayOf(day: string) {
  const date = toDate(day)
  return addDays(day, -((date.getDay() + 6) % 7))
}

export const weekDays = (week: string) => Array.from({ length: 7 }, (_, i) => addDays(week, i))

// formatDay('2026-12-21', { weekday: 'short' }) -> "Mon"
export const formatDay = (day: string, options: Intl.DateTimeFormatOptions) =>
  toDate(day).toLocaleDateString('en-US', options)

// "Dec 21 – 27", or "Dec 28 – Jan 3" across a month's end.
export function formatWeek(week: string) {
  const end = addDays(week, 6)
  const sameMonth = week.slice(0, 7) === end.slice(0, 7)
  return `${formatDay(week, { month: 'short', day: 'numeric' })} – ${formatDay(end, sameMonth ? { day: 'numeric' } : { month: 'short', day: 'numeric' })}`
}

// The week being looked at: ?week=YYYY-MM-DD in the address, else this week.
export function useWeek() {
  const [params] = useSearchParams()
  const asked = params.get('week') || ''
  return /^\d{4}-\d{2}-\d{2}$/.test(asked) && !Number.isNaN(toDate(asked).getTime())
    ? mondayOf(asked)
    : mondayOf(today())
}
