import { Link } from 'react-router-dom'
// Rows look the same as the public blog's list (components/PostCard.astro).
import row from '../../../../styles/PostCard.module.css'
import styles from './JournalList.module.css'

export interface JournalEntry {
  id: number
  title: string
  content: string
  is_public: boolean
  created_at: string
  updated_at: string
}

export interface JournalListProps {
  entries: JournalEntry[]
}

const formatDate = (dateStr: string) =>
  new Date(dateStr).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })

// The opening words of a post, with its Markdown marks taken out.
function preview(text: string, length: number) {
  const plain = text
    .replace(/^#{1,6}\s+/gm, '')       // headings
    .replace(/(\*\*|__)(.*?)\1/g, '$2') // bold
    .replace(/(\*|_)(.*?)\1/g, '$2')    // italic
    .replace(/~~(.*?)~~/g, '$1')        // strikethrough
    .replace(/`{1,3}[^`]*`{1,3}/g, '') // code
    .replace(/\[([^\]]*)\]\([^)]*\)/g, '$1') // links
    .replace(/!\[([^\]]*)\]\([^)]*\)/g, '$1') // images
    .replace(/^[-*+]\s+/gm, '')         // unordered lists
    .replace(/^\d+\.\s+/gm, '')         // ordered lists
    .replace(/^>\s+/gm, '')             // blockquotes
    .replace(/\n+/g, ' ')
    .trim()
  return plain.length <= length ? plain : plain.substring(0, length) + '...'
}

export function JournalList({ entries }: JournalListProps) {
  if (entries.length === 0) return <p className={styles.empty}>No posts yet.</p>

  return (
    <div>
      {entries.map((entry) => (
        <article key={entry.id} className={row.card}>
          <div className={row.date}>
            <time dateTime={entry.created_at}>{formatDate(entry.created_at)}</time>
            <span className={entry.is_public ? styles.public : styles.draft}>
              {entry.is_public ? 'Public' : 'Draft'}
            </span>
          </div>
          <h2 className={row.title}><Link to={`/journal/${entry.id}`}>{entry.title}</Link></h2>
          <p className={row.excerpt}>{preview(entry.content, 140)}</p>
        </article>
      ))}
    </div>
  )
}
