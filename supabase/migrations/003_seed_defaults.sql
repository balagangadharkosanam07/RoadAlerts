-- Seed Configurable Departments, Issue Categories, and Prototype Device device01

INSERT INTO departments (name, code, description) VALUES
  ('Municipal Corporation', 'MUNICIPAL', 'Urban drainage, road maintenance, and sanitation'),
  ('Police Department', 'POLICE', 'Law enforcement and public road safety incidents'),
  ('Traffic Police', 'TRAFFIC', 'Traffic diversions, congestion, and accident clearance'),
  ('Sachivalayam', 'SACHIVALAYAM', 'Ward/village-level local civic coordination'),
  ('Roads and Buildings Department', 'RNB', 'Major roads, highways, and structural repairs'),
  ('Disaster Management Department', 'DISASTER', 'Flood response, fallen trees, and emergency clearance')
ON CONFLICT (code) DO NOTHING;

INSERT INTO alert_categories (slug, name, requires_custom_detail, sort_order) VALUES
  ('waterlogging', 'Flooding / Waterlogging', FALSE, 1),
  ('drainage', 'Drainage / Sewage Issue', FALSE, 2),
  ('fallen-tree', 'Fallen Tree', FALSE, 3),
  ('electric-pole', 'Fallen Electric Pole', FALSE, 4),
  ('potholes', 'Road Damage / Potholes', FALSE, 5),
  ('accident', 'Accident / Vehicle Obstruction', FALSE, 6),
  ('construction', 'Road Construction', FALSE, 7),
  ('diversion', 'Traffic Diversion', FALSE, 8),
  ('public-event', 'Public Event / Gathering', FALSE, 9),
  ('other', 'Other', TRUE, 10)
ON CONFLICT (slug) DO NOTHING;

-- Fixed prototype device01 at VVIT Campus (coordinates NULL until GPS/map assignment)
-- Replace device_secret_hash using server/scripts/createAdmin.js or admin dashboard when registering device secret.
INSERT INTO iot_devices (
  device_code,
  device_name,
  college_name,
  location_name,
  address,
  latitude,
  longitude,
  device_secret_hash,
  is_enabled,
  status
) VALUES (
  'device01',
  'VVIT Campus Monitoring Device',
  'Vasireddy Venkatadri Institute of Technology (VVIT)',
  'VVIT Campus',
  'Nambur, Pedakakani Mandal, Guntur District, Andhra Pradesh 522508, India',
  NULL,
  NULL,
  '$2a$12$PLACEHOLDER_HASH_SET_VIA_ADMIN_OR_ENV_SECRET_DO_NOT_USE',
  TRUE,
  'offline'
)
ON CONFLICT (device_code) DO NOTHING;

INSERT INTO device_thresholds (iot_device_id, warning_cm, critical_cm, recovery_cm, debounce_readings, offline_timeout_sec)
SELECT id, 5.00, 15.00, 3.00, 3, 10
FROM iot_devices
WHERE device_code = 'device01'
ON CONFLICT (iot_device_id) DO NOTHING;
