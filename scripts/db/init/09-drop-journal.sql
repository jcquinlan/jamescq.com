-- Blog posts used to be the table journal.entries. 02-posts.sql moved it to
-- blog.posts and left a view under the old name for the API that was running
-- at the time. Nothing reads the old name any more, so the view and its
-- schema go. No CASCADE: if the schema holds anything else, this fails and
-- drops nothing.
DROP VIEW IF EXISTS journal.entries;
DROP SCHEMA IF EXISTS journal;
