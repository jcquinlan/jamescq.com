-- Blog posts: the blog schema and its posts table.
--
-- The table used to be journal.entries. The first part of this file moves a
-- database that still has it over to blog.posts, keeping every row; on a new
-- database, or one already moved, that part does nothing.

-- If the move fails, stop here with nothing changed. Carrying on would create
-- an empty blog.posts next to the real posts, and the site would show an empty
-- blog.
\set ON_ERROR_STOP on
BEGIN;

CREATE SCHEMA IF NOT EXISTS blog;

DO $$ BEGIN
  IF EXISTS (
    SELECT 1 FROM pg_tables WHERE schemaname = 'journal' AND tablename = 'entries'
  ) THEN
    -- Renames only: no row is copied, rewritten or dropped.
    ALTER TABLE journal.entries SET SCHEMA blog;
    ALTER TABLE blog.entries RENAME TO posts;
    ALTER SEQUENCE blog.entries_id_seq RENAME TO posts_id_seq;
    ALTER TABLE blog.posts RENAME CONSTRAINT entries_pkey TO posts_pkey;
    ALTER TABLE blog.posts RENAME CONSTRAINT fk_journal_entries_user_id TO fk_posts_user_id;
    ALTER INDEX blog.idx_journal_entries_created_at RENAME TO idx_posts_created_at;
    ALTER INDEX blog.idx_journal_entries_user_id RENAME TO idx_posts_user_id;
    ALTER INDEX blog.idx_journal_entries_slug RENAME TO idx_posts_slug;
    ALTER INDEX blog.idx_journal_entries_published RENAME TO idx_posts_published;
    ALTER FUNCTION journal.update_timestamp() SET SCHEMA blog;

    -- The API that is still running while this migration is deployed reads
    -- and writes journal.entries. This view keeps it working until the new
    -- API has started. 09-drop-journal.sql removes it.
    CREATE VIEW journal.entries AS SELECT * FROM blog.posts;
  END IF;
END $$;

CREATE TABLE IF NOT EXISTS blog.posts (
    id SERIAL PRIMARY KEY,
    title VARCHAR(255) NOT NULL,
    content TEXT NOT NULL,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX IF NOT EXISTS idx_posts_created_at
    ON blog.posts(created_at DESC);

-- Auto-update updated_at trigger
CREATE OR REPLACE FUNCTION blog.update_timestamp()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = CURRENT_TIMESTAMP;
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS set_updated_at ON blog.posts;
CREATE TRIGGER set_updated_at
    BEFORE UPDATE ON blog.posts
    FOR EACH ROW
    EXECUTE FUNCTION blog.update_timestamp();

COMMIT;
