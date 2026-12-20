import { useEffect } from 'react'
import { Link } from 'react-router-dom'
import { JournalList } from '../ui'
import { useJournal } from '../hooks/useJournal'
import styles from './JournalPage.module.css'

// Every blog post, published or still a draft. The API and database call a
// post a journal entry.
export default function JournalPage() {
  const journal = useJournal()

  useEffect(() => {
    journal.fetchEntries()
  }, [journal.fetchEntries])

  return (
    <>
      <div className={styles.top}>
        <h1 className={styles.heading}>Blog posts</h1>
        <Link to="/journal/new" className={`slip ${styles.new}`}>New post</Link>
      </div>
      {journal.error
        ? <p className={styles.error} role="alert">Could not load the posts: {journal.error}</p>
        : !journal.loading && <JournalList entries={journal.entries} />}
    </>
  )
}
