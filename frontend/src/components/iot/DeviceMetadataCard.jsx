import { MapPin } from 'lucide-react';
import { DEVICE_METADATA } from '../../config/iotConfig';

export default function DeviceMetadataCard({ activeConfig }) {
  return (
    <section className="card" aria-labelledby="device-meta-heading">
      <div className="panel-header">
        <div>
          <h2 id="device-meta-heading" className="panel-title">
            Monitoring Location &amp; Device Metadata
          </h2>
          <p className="panel-subtitle">
            Fixed prototype metadata stored separately from 2s MQTT payloads
          </p>
        </div>
        <span className="badge badge--blue">
          <MapPin size={13} aria-hidden="true" />
          Fixed Prototype
        </span>
      </div>

      <dl className="meta-list">
        <div className="meta-row">
          <dt>Device ID</dt>
          <dd className="mono">{DEVICE_METADATA.deviceId}</dd>
        </div>
        <div className="meta-row">
          <dt>Device Name</dt>
          <dd>{DEVICE_METADATA.deviceName}</dd>
        </div>
        <div className="meta-row">
          <dt>College</dt>
          <dd>{DEVICE_METADATA.collegeName}</dd>
        </div>
        <div className="meta-row">
          <dt>Location</dt>
          <dd>{DEVICE_METADATA.locationName}</dd>
        </div>
        <div className="meta-row">
          <dt>Address</dt>
          <dd>{DEVICE_METADATA.address}</dd>
        </div>
        <div className="meta-row">
          <dt>GPS Coordinates</dt>
          <dd className="muted">Not equipped (fixed prototype)</dd>
        </div>
        <div className="meta-row">
          <dt>MQTT Topic</dt>
          <dd className="mono">{activeConfig.topic}</dd>
        </div>
      </dl>
    </section>
  );
}
