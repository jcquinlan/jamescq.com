-- Blog feature: add slug, excerpt, and published_at columns to blog.posts

ALTER TABLE blog.posts ADD COLUMN IF NOT EXISTS slug VARCHAR(255);
ALTER TABLE blog.posts ADD COLUMN IF NOT EXISTS excerpt TEXT;
ALTER TABLE blog.posts ADD COLUMN IF NOT EXISTS published_at TIMESTAMPTZ;

-- Partial unique index: slugs must be unique among posts that have one
CREATE UNIQUE INDEX IF NOT EXISTS idx_posts_slug
  ON blog.posts(slug) WHERE slug IS NOT NULL;

-- Optimized index for public feed queries
CREATE INDEX IF NOT EXISTS idx_posts_published
  ON blog.posts(published_at DESC)
  WHERE is_public = true AND published_at IS NOT NULL;

-- Backfill: set published_at for existing public posts
UPDATE blog.posts
  SET published_at = created_at
  WHERE is_public = true AND published_at IS NULL;
