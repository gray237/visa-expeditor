-- App-owned tables for Visa Expeditor.
-- Neon Auth manages auth users/sessions/accounts in its own schema; these tables
-- store application business data and admin-managed records.
-- Safe to run multiple times.

CREATE EXTENSION IF NOT EXISTS pgcrypto;

-- Ensure base applications table exists (001 may already have created it).
CREATE TABLE IF NOT EXISTS visa_applications (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  service TEXT NOT NULL CHECK (service IN ('passport', 'visa', 'immigration')),
  purpose TEXT NOT NULL CHECK (purpose IN ('tourism', 'business', 'transit', 'study', 'work')),
  passport_country CHAR(2) NOT NULL,
  destination CHAR(2) NOT NULL,
  full_name VARCHAR(120) NOT NULL,
  email VARCHAR(254) NOT NULL,
  phone VARCHAR(40),
  travel_start DATE,
  travel_end DATE,
  message VARCHAR(3000),
  status TEXT NOT NULL DEFAULT 'received'
    CHECK (status IN ('received', 'in_review', 'submitted', 'decision', 'delivered', 'closed')),
  assigned_to TEXT,
  admin_note TEXT,
  locale TEXT,
  source TEXT NOT NULL DEFAULT 'start-form',
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  CHECK ((travel_start IS NULL AND travel_end IS NULL) OR travel_end >= travel_start)
);

ALTER TABLE visa_applications ADD COLUMN IF NOT EXISTS assigned_to TEXT;
ALTER TABLE visa_applications ADD COLUMN IF NOT EXISTS admin_note TEXT;
ALTER TABLE visa_applications ADD COLUMN IF NOT EXISTS locale TEXT;
ALTER TABLE visa_applications ADD COLUMN IF NOT EXISTS source TEXT NOT NULL DEFAULT 'start-form';
ALTER TABLE visa_applications ADD COLUMN IF NOT EXISTS updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW();

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint WHERE conname = 'visa_applications_status_check'
  ) THEN
    ALTER TABLE visa_applications
      ADD CONSTRAINT visa_applications_status_check
      CHECK (status IN ('received', 'in_review', 'submitted', 'decision', 'delivered', 'closed'));
  END IF;
END $$;

CREATE INDEX IF NOT EXISTS visa_applications_created_at_idx ON visa_applications (created_at DESC);
CREATE INDEX IF NOT EXISTS visa_applications_status_idx ON visa_applications (status);
CREATE INDEX IF NOT EXISTS visa_applications_email_idx ON visa_applications (lower(email));

-- Contact form messages (admin-managed leads).
CREATE TABLE IF NOT EXISTS contact_messages (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name VARCHAR(120) NOT NULL,
  email VARCHAR(254) NOT NULL,
  topic TEXT NOT NULL DEFAULT 'general',
  message VARCHAR(5000) NOT NULL,
  locale TEXT,
  status TEXT NOT NULL DEFAULT 'new'
    CHECK (status IN ('new', 'in_review', 'replied', 'closed', 'spam')),
  admin_note TEXT,
  source_ip_hash TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS contact_messages_created_at_idx ON contact_messages (created_at DESC);
CREATE INDEX IF NOT EXISTS contact_messages_status_idx ON contact_messages (status);
CREATE INDEX IF NOT EXISTS contact_messages_email_idx ON contact_messages (lower(email));

-- App-level user profiles (Neon Auth owns identity; this stores app metadata).
CREATE TABLE IF NOT EXISTS user_profiles (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  auth_user_id TEXT UNIQUE,
  email VARCHAR(254) NOT NULL UNIQUE,
  full_name VARCHAR(120),
  phone VARCHAR(40),
  preferred_locale TEXT,
  role TEXT NOT NULL DEFAULT 'user' CHECK (role IN ('user', 'admin', 'staff')),
  notes TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS user_profiles_email_idx ON user_profiles (lower(email));
CREATE INDEX IF NOT EXISTS user_profiles_role_idx ON user_profiles (role);

-- Admin notes / audit trail for leads.
CREATE TABLE IF NOT EXISTS admin_lead_notes (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  lead_type TEXT NOT NULL CHECK (lead_type IN ('application', 'contact')),
  lead_id UUID NOT NULL,
  author_email VARCHAR(254) NOT NULL,
  note TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS admin_lead_notes_lead_idx ON admin_lead_notes (lead_type, lead_id, created_at DESC);

-- Passport extraction audit (no document image stored; metadata only).
CREATE TABLE IF NOT EXISTS passport_extractions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  extracted_by_email VARCHAR(254),
  document_type TEXT,
  issuing_country CHAR(3),
  surname TEXT,
  given_names TEXT,
  passport_number TEXT,
  nationality CHAR(3),
  date_of_birth DATE,
  sex CHAR(1),
  expiry_date DATE,
  personal_number TEXT,
  place_of_birth TEXT,
  mrz_line_1 TEXT,
  mrz_line_2 TEXT,
  mrz_line_3 TEXT,
  extraction_method TEXT NOT NULL DEFAULT 'mrz-ocr',
  raw_mrz_text TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS passport_extractions_created_at_idx ON passport_extractions (created_at DESC);

-- Generic updated_at trigger.
CREATE OR REPLACE FUNCTION set_updated_at()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS visa_applications_set_updated_at ON visa_applications;
CREATE TRIGGER visa_applications_set_updated_at
BEFORE UPDATE ON visa_applications
FOR EACH ROW EXECUTE FUNCTION set_updated_at();

DROP TRIGGER IF EXISTS contact_messages_set_updated_at ON contact_messages;
CREATE TRIGGER contact_messages_set_updated_at
BEFORE UPDATE ON contact_messages
FOR EACH ROW EXECUTE FUNCTION set_updated_at();

DROP TRIGGER IF EXISTS user_profiles_set_updated_at ON user_profiles;
CREATE TRIGGER user_profiles_set_updated_at
BEFORE UPDATE ON user_profiles
FOR EACH ROW EXECUTE FUNCTION set_updated_at();
