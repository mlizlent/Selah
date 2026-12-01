-- Migration 003: Create moderation_audit table
-- Audit log for all admin moderation actions

CREATE TABLE IF NOT EXISTS moderation_audit (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  admin_id uuid NOT NULL REFERENCES users(id) ON DELETE SET NULL,
  action text NOT NULL CHECK (action IN (
    'testimony_approve',
    'testimony_reject',
    'testimony_remove',
    'testimony_dismiss_reports',
    'testimony_view_author'  -- for anonymous post author access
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