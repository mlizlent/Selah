-- Migration 004: Create crisis_resources table
-- Regional crisis resources, keyed by region code (default KE)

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

-- Trigger to update updated_at timestamp
CREATE OR REPLACE FUNCTION update_crisis_resources_updated_at()
RETURNS trigger AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS trg_update_crisis_resources_updated_at ON crisis_resources;
CREATE TRIGGER trg_update_crisis_resources_updated_at
  BEFORE UPDATE ON crisis_resources
  FOR EACH ROW EXECUTE FUNCTION update_crisis_resources_updated_at();

-- Seed Kenya crisis resources (verified: false - to be confirmed before launch)
INSERT INTO crisis_resources (region, name, type, contact, hours, languages, description, description_sw, verified, sort_order) VALUES
  ('KE', 'Kenya Red Cross', 'hotline', '1199', '24/7', ARRAY['en', 'sw'], 'Toll-free emergency and disaster response hotline', 'Nambari ya bure ya dharura na msaada wa maafa', false, 1),
  ('KE', 'Befrienders Kenya', 'hotline', '+254 722 178 177', '24/7', ARRAY['en', 'sw'], 'Emotional support and suicide prevention helpline', 'Mstari wa msaada wa hisia na uzuizi wa kujiua', false, 2),
  ('KE', 'Childline Kenya', 'hotline', '116', '24/7', ARRAY['en', 'sw'], 'National child helpline for abuse, neglect, and exploitation', 'Mstari wa kitaifa wa mtoto kuhusu unyanyasaji, ukosefu, na matumizi mbaya', false, 3),
  ('KE', 'GBV Hotline (Gender-Based Violence)', 'hotline', '1195', '24/7', ARRAY['en', 'sw'], 'Support for survivors of gender-based violence', 'Msaada kwa wale waliokabiliwa na unyanyasaji wa kijinsia', false, 4),
  ('KE', 'Emergency Services (Police/Ambulance/Fire)', 'emergency', '999 / 112', '24/7', ARRAY['en', 'sw'], 'National emergency number for police, ambulance, and fire services', 'Nambari ya kitaifa ya dharura ya polisi, ambulensi, na zimamoto', false, 5),
  ('KE', 'National Mental Health Helpline', 'hotline', '1190', '24/7', ARRAY['en', 'sw'], 'Government mental health support line', 'Mstari wa serikali wa msaada wa afya ya akili', false, 6)
ON CONFLICT DO NOTHING;

-- General fallback resources (region 'XX' for global/unspecified)
INSERT INTO crisis_resources (region, name, type, contact, hours, languages, description, verified, sort_order) VALUES
  ('XX', 'International Association for Suicide Prevention', 'service', 'Find a crisis line near you', 'Varies by country', ARRAY['en'], 'Global directory of crisis centers and helplines', true, 1),
  ('XX', 'Befrienders Worldwide', 'service', 'https://www.befrienders.org/', 'Varies by country', ARRAY['en'], 'International emotional support network', true, 2)
ON CONFLICT DO NOTHING;