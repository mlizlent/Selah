-- Migration 001: Add testimony moderation fields
-- Status workflow: pending, approved, rejected, removed
-- Crisis detection integration

-- Add new columns to testimonies table
ALTER TABLE testimonies
  ADD COLUMN IF NOT EXISTS status text NOT NULL DEFAULT 'pending',
  ADD COLUMN IF NOT EXISTS crisis_flagged boolean NOT NULL DEFAULT false,
  ADD COLUMN IF NOT EXISTS user_id uuid REFERENCES users(id) ON DELETE SET NULL,
  ADD COLUMN IF NOT EXISTS reports_count integer NOT NULL DEFAULT 0;

-- Add index for moderation queue sorting
CREATE INDEX IF NOT EXISTS idx_testimonies_status_crisis_created
  ON testimonies (status, crisis_flagged DESC, created_at DESC);

-- Add index for user's own testimonies
CREATE INDEX IF NOT EXISTS idx_testimonies_user_created
  ON testimonies (user_id, created_at DESC);

-- Update existing testimonies: approved=true -> status='approved', approved=false -> status='pending'
UPDATE testimonies
SET status = CASE WHEN approved THEN 'approved' ELSE 'pending' END
WHERE status = 'pending';

-- Constraint to ensure valid status values
ALTER TABLE testimonies
  ADD CONSTRAINT chk_testimonies_status
  CHECK (status IN ('pending', 'approved', 'rejected', 'removed'));

-- Migrate author_name to be optional since we now have user_id
-- (author_name remains for anonymous/display name purposes)