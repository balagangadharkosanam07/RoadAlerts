-- Enable Row Level Security and Supabase Realtime Publication

ALTER TABLE users ENABLE ROW LEVEL SECURITY;
ALTER TABLE official_registration_requests ENABLE ROW LEVEL SECURITY;
ALTER TABLE refresh_tokens ENABLE ROW LEVEL SECURITY;
ALTER TABLE password_reset_tokens ENABLE ROW LEVEL SECURITY;
ALTER TABLE notifications ENABLE ROW LEVEL SECURITY;
ALTER TABLE audit_logs ENABLE ROW LEVEL SECURITY;
ALTER TABLE user_settings ENABLE ROW LEVEL SECURITY;
ALTER TABLE alerts ENABLE ROW LEVEL SECURITY;
ALTER TABLE alert_images ENABLE ROW LEVEL SECURITY;
ALTER TABLE alert_votes ENABLE ROW LEVEL SECURITY;

-- Public read access ONLY for active/resolved non-sensitive alerts (Realtime & read views)
-- Protected mutations go strictly through the Express REST API using service_role.
DROP POLICY IF EXISTS "Public read active and resolved alerts" ON alerts;
CREATE POLICY "Public read active and resolved alerts"
  ON alerts FOR SELECT
  USING (status IN ('active', 'resolved'));

DROP POLICY IF EXISTS "Public read images of active or resolved alerts" ON alert_images;
CREATE POLICY "Public read images of active or resolved alerts"
  ON alert_images FOR SELECT
  USING (
    EXISTS (
      SELECT 1 FROM alerts a
      WHERE a.id = alert_images.alert_id
        AND a.status IN ('active', 'resolved')
    )
  );

-- Add tables to Supabase Realtime publication
DO $$
BEGIN
  IF EXISTS (SELECT 1 FROM pg_publication WHERE pubname = 'supabase_realtime') THEN
    BEGIN
      ALTER PUBLICATION supabase_realtime ADD TABLE alerts;
    EXCEPTION WHEN duplicate_object THEN NULL;
    END;
    BEGIN
      ALTER PUBLICATION supabase_realtime ADD TABLE notifications;
    EXCEPTION WHEN duplicate_object THEN NULL;
    END;
  END IF;
END $$;
