-- Rollback for migration 005.
-- Drops the objects added by 005_create_clergy_requests.sql in reverse order.
-- Existing tables/columns from before 005 are untouched (the additive columns
-- added here are removed as part of rolling this specific migration back).

DROP TRIGGER IF EXISTS trg_wall_posts_updated_at ON wall_posts;
DROP TRIGGER IF EXISTS trg_clergy_requests_updated_at ON clergy_requests;
DROP FUNCTION IF EXISTS update_wall_posts_updated_at();
DROP FUNCTION IF EXISTS update_clergy_requests_updated_at();

DROP TABLE IF EXISTS wall_post_reports;
DROP TABLE IF EXISTS wall_post_prayers;
DROP TABLE IF EXISTS wall_posts;
DROP TABLE IF EXISTS clergy_request_access_log;
DROP TABLE IF EXISTS clergy_replies;
DROP TABLE IF EXISTS clergy_requests;

ALTER TABLE users
  DROP COLUMN IF EXISTS email_notifications,
  DROP COLUMN IF EXISTS can_read_private_requests;

ALTER TABLE prayer_requests
  DROP COLUMN IF EXISTS follow_up_status,
  DROP COLUMN IF EXISTS request_type;
