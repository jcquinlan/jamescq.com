import { useEffect } from 'react'
import { Link } from 'react-router-dom'
import { PostList } from '../ui'
import { usePosts } from '../hooks/usePosts'
import styles from './PostsPage.module.css'

// Every blog post, published or still a draft.
export default function PostsPage() {
  const posts = usePosts()

  useEffect(() => {
    posts.fetchEntries()
  }, [posts.fetchEntries])

  return (
    <>
      <div className={styles.top}>
        <h1 className={styles.heading}>Blog posts</h1>
        <Link to="/posts/new" className={`slip ${styles.new}`}>New post</Link>
      </div>
      {posts.error
        ? <p className={styles.error} role="alert">Could not load the posts: {posts.error}</p>
        : !posts.loading && <PostList entries={posts.entries} />}
    </>
  )
}
