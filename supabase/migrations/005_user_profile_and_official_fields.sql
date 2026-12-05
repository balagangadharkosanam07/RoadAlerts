-- Add missing regional and official credential fields on users table
ALTER TABLE users
  ADD COLUMN IF NOT EXISTS city TEXT NOT NULL DEFAULT 'Vijayawada',
  ADD COLUMN IF NOT EXISTS area TEXT,
  ADD COLUMN IF NOT EXISTS official_role TEXT,
  ADD COLUMN IF NOT EXISTS employee_badge_id TEXT;

-- Sync any existing official_registration_requests metadata onto users
UPDATE users u
SET official_role = COALESCE(u.official_role, r.official_role),
    employee_badge_id = COALESCE(u.employee_badge_id, r.employee_badge_id)
FROM official_registration_requests r
WHERE r.user_id = u.id;
