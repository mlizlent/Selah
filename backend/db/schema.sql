-- Plain PostgreSQL schema for Selah (no Supabase auth/RLS)

CREATE EXTENSION IF NOT EXISTS pgcrypto;

CREATE TABLE IF NOT EXISTS users (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  email text NOT NULL UNIQUE,
  password_hash text NOT NULL,
  username text,
  role text NOT NULL DEFAULT 'user',
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS profiles (
  id uuid PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,
  username text UNIQUE,
  role text NOT NULL DEFAULT 'user',
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS prayer_requests (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text,
  category text NOT NULL DEFAULT 'other',
  body text NOT NULL,
  status text NOT NULL DEFAULT 'pending',
  prayed_note text,
  created_at timestamptz NOT NULL DEFAULT now(),
  prayed_at timestamptz,
  user_id uuid REFERENCES users(id) ON DELETE SET NULL
);

CREATE INDEX IF NOT EXISTS idx_prayer_requests_status_created
  ON prayer_requests (status, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_prayer_requests_user_created
  ON prayer_requests (user_id, created_at DESC);

CREATE TABLE IF NOT EXISTS testimonies (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  author_name text,
  title text NOT NULL,
  body text NOT NULL,
  approved boolean NOT NULL DEFAULT false,
  status text NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'approved', 'rejected', 'removed')),
  crisis_flagged boolean NOT NULL DEFAULT false,
  user_id uuid REFERENCES users(id) ON DELETE SET NULL,
  reports_count integer NOT NULL DEFAULT 0,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_testimonies_status_crisis_created
  ON testimonies (status, crisis_flagged DESC, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_testimonies_user_created
  ON testimonies (user_id, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_testimonies_approved_created
  ON testimonies (approved, created_at DESC);

CREATE TABLE IF NOT EXISTS testimony_reports (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  testimony_id uuid NOT NULL REFERENCES testimonies(id) ON DELETE CASCADE,
  reporter_id uuid NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  reason text NOT NULL CHECK (reason IN ('self_harm_concern', 'inappropriate', 'spam', 'harassment', 'other')),
  note text,
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (testimony_id, reporter_id)
);

CREATE INDEX IF NOT EXISTS idx_testimony_reports_testimony
  ON testimony_reports (testimony_id, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_testimony_reports_reporter
  ON testimony_reports (reporter_id, created_at DESC);

CREATE TABLE IF NOT EXISTS moderation_audit (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  admin_id uuid REFERENCES users(id) ON DELETE SET NULL,
  action text NOT NULL CHECK (action IN (
    'testimony_approve',
    'testimony_reject',
    'testimony_remove',
    'testimony_dismiss_reports',
    'testimony_view_author'
  )),
  target_type text NOT NULL CHECK (target_type IN ('testimony')),
  target_id uuid NOT NULL,
  reason text,
  metadata jsonb,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_moderation_audit_admin
  ON moderation_audit (admin_id, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_moderation_audit_target
  ON moderation_audit (target_type, target_id, created_at DESC);

CREATE TABLE IF NOT EXISTS crisis_resources (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  region text NOT NULL DEFAULT 'KE',
  name text NOT NULL,
  type text NOT NULL CHECK (type IN ('hotline', 'text', 'service', 'emergency')),
  contact text NOT NULL,
  hours text,
  languages text[] NOT NULL DEFAULT ARRAY['en'],
  description text,
  description_sw text,
  verified boolean NOT NULL DEFAULT false,
  sort_order integer NOT NULL DEFAULT 0,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_crisis_resources_region
  ON crisis_resources (region, sort_order, name);

CREATE TABLE IF NOT EXISTS appointments (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text,
  contact text NOT NULL,
  reason text NOT NULL,
  status text NOT NULL DEFAULT 'pending',
  created_at timestamptz NOT NULL DEFAULT now(),
  user_id uuid REFERENCES users(id) ON DELETE SET NULL
);

CREATE INDEX IF NOT EXISTS idx_appointments_status_created
  ON appointments (status, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_appointments_user_created
  ON appointments (user_id, created_at DESC);

CREATE TABLE IF NOT EXISTS priestess_posts (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  title text NOT NULL,
  body text NOT NULL,
  audience text NOT NULL DEFAULT 'all',
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_priestess_posts_created
  ON priestess_posts (created_at DESC);