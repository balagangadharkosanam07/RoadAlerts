-- Add official_role (designation/role) column to official_registration_requests
ALTER TABLE official_registration_requests
  ADD COLUMN IF NOT EXISTS official_role TEXT;
