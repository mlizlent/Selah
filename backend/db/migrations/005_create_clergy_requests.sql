-- Migration 005: Split Prayer Request into clergy-private and Prayer Room (wall_public) request types.
--
-- Additive only: new columns with safe defaults, new tables, no drops of existing objects.
-- Rollback: backend/db/migrations/005_create_clergy_requests.rollback.sql

-- 1. request_type on prayer_requests.
--    clergy_private = private, never public (the safe default for existing rows).
--    wall_public    = Prayer Room request.
ALTER TABLE prayer_requests
  ADD COLUMN IF NOT EXISTS request_type text NOT NULL DEFAULT 'clergy_private'
  CHECK (request_type IN ('clergy_private', 'wall_public'));

UPDATE prayer_requests
SET request_type = 'clergy_private'
WHERE request_type IS NULL;

CREATE INDEX IF NOT EXISTS idx_prayer_requests_type_created
  ON prayer_requests (request_type, created_at DESC);

-- 2. follow-up status for user-owned tracking (applies to both request types).
ALTER TABLE prayer_requests
  ADD COLUMN IF NOT EXISTS follow_up_status text NOT NULL DEFAULT 'open'
  CHECK (follow_up_status IN ('open', 'still-waiting', 'answered', 'not-as-hoped', 'closed'));

CREATE INDEX IF NOT EXISTS idx_prayer_requests_follow_up_status
  ON prayer_requests (follow_up_status);

-- 3. Permission flag: which accounts may read private clergy requests.
--    Only meaningful together with the admin role (enforced in middleware).
ALTER TABLE users
  ADD COLUMN IF NOT EXISTS can_read_private_requests boolean NOT NULL DEFAULT false;

CREATE INDEX IF NOT EXISTS idx_users_can_read_private_requests
  ON users (can_read_private_requests);

-- 4. Email notification preference (respected by reply / crisis notifications).
ALTER TABLE users
  ADD COLUMN IF NOT EXISTS email_notifications boolean NOT NULL DEFAULT true;

-- 5. clergy_requests: private request lifecycle record linked to a burden.
CREATE TABLE IF NOT EXISTS clergy_requests (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  burden_id uuid NOT NULL REFERENCES prayer_requests(id) ON DELETE CASCADE,
  contact_preference text NOT NULL DEFAULT 'prayer_only'
    CHECK (contact_preference IN ('reach_out', 'prayer_only')),
  status text NOT NULL DEFAULT 'received'
    CHECK (status IN ('received', 'being_prayed_for', 'response_available', 'closed')),
  crisis_flagged boolean NOT NULL DEFAULT false,
  assigned_to uuid REFERENCES users(id) ON DELETE SET NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_clergy_requests_burden ON clergy_requests(burden_id);
CREATE INDEX IF NOT EXISTS idx_clergy_requests_status_created
  ON clergy_requests (status, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_clergy_requests_crisis_created
  ON clergy_requests (crisis_flagged DESC, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_clergy_requests_assigned
  ON clergy_requests (assigned_to) WHERE assigned_to IS NOT NULL;

-- 6. clergy_replies: thread on a private request.
CREATE TABLE IF NOT EXISTS clergy_replies (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  request_id uuid NOT NULL REFERENCES clergy_requests(id) ON DELETE CASCADE,
  author_id uuid NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  body text NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  read_at timestamptz
);

CREATE INDEX IF NOT EXISTS idx_clergy_replies_request_created
  ON clergy_replies (request_id, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_clergy_replies_unread
  ON clergy_replies (request_id) WHERE read_at IS NULL;

-- 7. clergy_request_access_log: who opened which private request and when.
CREATE TABLE IF NOT EXISTS clergy_request_access_log (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  request_id uuid NOT NULL REFERENCES clergy_requests(id) ON DELETE CASCADE,
  user_id uuid NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  accessed_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_clergy_request_access_log_request
  ON clergy_request_access_log (request_id, accessed_at DESC);
CREATE INDEX IF NOT EXISTS idx_clergy_request_access_log_user
  ON clergy_request_access_log (user_id, accessed_at DESC);

-- 8. wall_posts: Prayer Room posts (separate from clergy private requests).
CREATE TABLE IF NOT EXISTS wall_posts (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  burden_id uuid REFERENCES prayer_requests(id) ON DELETE SET NULL,
  author_user_id uuid REFERENCES users(id) ON DELETE SET NULL,
  theme text NOT NULL DEFAULT 'other',
  body text NOT NULL,
  excerpt text NOT NULL DEFAULT '',
  status text NOT NULL DEFAULT 'pending'
    CHECK (status IN ('pending', 'approved', 'rejected', 'removed')),
  prayer_count integer NOT NULL DEFAULT 0,
  reports_count integer NOT NULL DEFAULT 0,
  expires_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_wall_posts_status_created
  ON wall_posts (status, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_wall_posts_burden ON wall_posts (burden_id);
CREATE INDEX IF NOT EXISTS idx_wall_posts_theme ON wall_posts (theme);
CREATE INDEX IF NOT EXISTS idx_wall_posts_expires_at ON wall_posts (expires_at) WHERE expires_at IS NOT NULL;

-- 9. wall_post_prayers: who prayed for which post (prevents double counting).
CREATE TABLE IF NOT EXISTS wall_post_prayers (
  post_id uuid NOT NULL REFERENCES wall_posts(id) ON DELETE CASCADE,
  user_id uuid NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  created_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (post_id, user_id)
);

CREATE INDEX IF NOT EXISTS idx_wall_post_prayers_user ON wall_post_prayers (user_id);

-- 10. wall_post_reports: reports on Prayer Room posts.
CREATE TABLE IF NOT EXISTS wall_post_reports (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  post_id uuid NOT NULL REFERENCES wall_posts(id) ON DELETE CASCADE,
  reporter_id uuid NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  reason text NOT NULL DEFAULT 'other',
  note text,
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (post_id, reporter_id)
);

CREATE INDEX IF NOT EXISTS idx_wall_post_reports_post ON wall_post_reports (post_id, created_at DESC);

-- updated_at triggers
CREATE OR REPLACE FUNCTION update_clergy_requests_updated_at()
RETURNS trigger AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS trg_clergy_requests_updated_at ON clergy_requests;
CREATE TRIGGER trg_clergy_requests_updated_at
  BEFORE UPDATE ON clergy_requests
  FOR EACH ROW EXECUTE FUNCTION update_clergy_requests_updated_at();

CREATE OR REPLACE FUNCTION update_wall_posts_updated_at()
RETURNS trigger AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS trg_wall_posts_updated_at ON wall_posts;
CREATE TRIGGER trg_wall_posts_updated_at
  BEFORE UPDATE ON wall_posts
  FOR EACH ROW EXECUTE FUNCTION update_wall_posts_updated_at();
