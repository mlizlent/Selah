-- Migration 002: Create testimony_reports table
-- User reports on testimonies with reasons and optional notes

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

-- Trigger to update testimonies.reports_count when a report is added
CREATE OR REPLACE FUNCTION update_testimony_reports_count()
RETURNS trigger AS $$
BEGIN
  UPDATE testimonies
  SET reports_count = (
    SELECT COUNT(*) FROM testimony_reports WHERE testimony_id = NEW.testimony_id
  )
  WHERE id = NEW.testimony_id;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS trg_update_testimony_reports_count ON testimony_reports;
CREATE TRIGGER trg_update_testimony_reports_count
  AFTER INSERT OR DELETE ON testimony_reports
  FOR EACH ROW EXECUTE FUNCTION update_testimony_reports_count();