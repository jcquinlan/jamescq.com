-- Add user_id ownership to blog posts and projects.
-- Nullable to preserve backward compatibility with existing rows.

-- ─── Blog posts ──────────────────────────────────────────────────────────────
ALTER TABLE blog.posts ADD COLUMN IF NOT EXISTS user_id TEXT;

-- FK constraint (idempotent via DO block)
DO $$ BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.table_constraints
    WHERE constraint_name = 'fk_posts_user_id'
      AND table_schema = 'blog'
      AND table_name = 'posts'
  ) THEN
    ALTER TABLE blog.posts
      ADD CONSTRAINT fk_posts_user_id
      FOREIGN KEY (user_id) REFERENCES auth."user"(id);
  END IF;
END $$;

CREATE INDEX IF NOT EXISTS idx_posts_user_id ON blog.posts(user_id);

-- ─── Projects ────────────────────────────────────────────────────────────────
ALTER TABLE projects.projects ADD COLUMN IF NOT EXISTS user_id TEXT;

DO $$ BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.table_constraints
    WHERE constraint_name = 'fk_projects_user_id'
      AND table_schema = 'projects'
      AND table_name = 'projects'
  ) THEN
    ALTER TABLE projects.projects
      ADD CONSTRAINT fk_projects_user_id
      FOREIGN KEY (user_id) REFERENCES auth."user"(id);
  END IF;
END $$;

CREATE INDEX IF NOT EXISTS idx_projects_user_id ON projects.projects(user_id);
