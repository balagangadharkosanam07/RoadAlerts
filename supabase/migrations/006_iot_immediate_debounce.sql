-- Allow single hazard/recovery IoT packets to trigger & clear alerts immediately for device01
UPDATE device_thresholds dt
SET debounce_readings = 1,
    updated_at = NOW()
FROM iot_devices d
WHERE dt.iot_device_id = d.id
  AND d.device_code = 'device01';
