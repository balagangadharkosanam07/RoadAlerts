import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Activity,
  ArrowRight,
  BellRing,
  Building2,
  Camera,
  CheckCircle2,
  MapPin,
  Radio,
  ShieldCheck,
  Users
} from 'lucide-react';
import AlertCard from '../../components/alerts/AlertCard';
import { api } from '../../services/api';

export default function HomePage() {
  const [recentAlerts, setRecentAlerts] = useState([]);

  useEffect(() => {
    document.title = 'Road Alerts — Smart Road Monitoring and Alert System';
    api
      .get('/alerts', { params: { status: 'active', limit: 3 } })
      .then((res) => setRecentAlerts(res.data.alerts || []))
      .catch(() => setRecentAlerts([]));
  }, []);

  return (
    <div>
      {/* Hero */}
      <section className="hero">
        <div className="hero-inner">
          <div>
            <span className="badge badge--blue">
              Vijayawada &amp; VVIT Corridor · Smart Road Safety
            </span>
            <h1 className="hero-title">
              Real-Time Road Conditions, Waterlogging Alerts &amp; Civic Reporting
            </h1>
            <p className="hero-text">
              <strong>Road Alerts</strong> connects ESP32 water-level IoT sensors, authorized
              government departments, and citizens on one centralized platform—helping
              commuters avoid flooded streets, road closures, and hazards.
            </p>
            <div className="hero-cta-row">
              <Link to="/alerts" className="btn btn--primary">
                View Road Alerts
                <ArrowRight size={16} aria-hidden="true" />
              </Link>
              <Link to="/citizen/report/new" className="btn btn--orange">
                Report a Road Problem
              </Link>
              <Link to="/register/citizen" className="btn">
                Get Started
              </Link>
            </div>
          </div>

          <div className="hero-card">
            <h2 className="panel-title" style={{ color: '#fff', marginBlockEnd: '0.75rem' }}>
              Live IoT Prototype Status
            </h2>
            <p style={{ margin: '0 0 0.85rem', fontSize: '0.9rem', color: '#cbd5e1' }}>
              Prototype sensor node <code>device01</code> at VVIT Campus (Nambur, Guntur)
              streams water-presence and ultrasonic depth every 2 seconds via EMQX Cloud.
            </p>
            <Link to="/iot-live" className="btn btn--primary">
              <Activity size={16} aria-hidden="true" />
              Open Live IoT Monitor
            </Link>
          </div>
        </div>
      </section>

      {/* Three Alert Categories */}
      <section className="container" aria-labelledby="categories-heading">
        <div className="page-header">
          <div>
            <h2 id="categories-heading" className="page-title">
              Three Trusted Alert Sources
            </h2>
            <p className="page-description">
              Every road update clearly displays its origin so commuters know whether an
              alert comes from automated hardware, a government department, or a citizen.
            </p>
          </div>
        </div>

        <div className="card-grid">
          <article className="card status-card status-card--blue">
            <div className="status-card-header">
              <span className="badge badge--blue">Primary Alerts</span>
              <Radio size={20} color="var(--color-blue-600)" aria-hidden="true" />
            </div>
            <h3 className="panel-title">IoT Sensor Alerts</h3>
            <p className="panel-subtitle" style={{ fontSize: '0.88rem', lineHeight: 1.55 }}>
              Automatically triggered by ESP32 water-presence and ultrasonic depth sensors
              when configured thresholds are exceeded, with hysteresis recovery handling.
            </p>
          </article>

          <article className="card status-card status-card--green">
            <div className="status-card-header">
              <span className="badge badge--green">Secondary Alerts</span>
              <Building2 size={20} color="var(--color-green-700)" aria-hidden="true" />
            </div>
            <h3 className="panel-title">Government Advisories</h3>
            <p className="panel-subtitle" style={{ fontSize: '0.88rem', lineHeight: 1.55 }}>
              Published by verified officials from Municipal Corporation, Traffic Police,
              R&amp;B, and Disaster Management for closures, diversions, and construction.
            </p>
          </article>

          <article className="card status-card status-card--orange">
            <div className="status-card-header">
              <span className="badge badge--orange">Public Alerts</span>
              <Users size={20} color="var(--color-orange-600)" aria-hidden="true" />
            </div>
            <h3 className="panel-title">Citizen Reports</h3>
            <p className="panel-subtitle" style={{ fontSize: '0.88rem', lineHeight: 1.55 }}>
              Photo-verified reports submitted by registered commuters for waterlogging,
              fallen trees, potholes, and accidents—moderated before official activation.
            </p>
          </article>
        </div>
      </section>

      {/* How It Works */}
      <section className="container" aria-labelledby="how-heading">
        <h2 id="how-heading" className="page-title" style={{ marginBlockEnd: '1rem' }}>
          How Road Alerts Works
        </h2>

        <div className="card-grid">
          <div className="card">
            <Camera size={22} color="var(--color-orange-600)" aria-hidden="true" />
            <h3 className="panel-title" style={{ marginTop: '0.5rem' }}>
              1. Report with Evidence &amp; Map Pin
            </h3>
            <p className="panel-subtitle">
              Citizens upload JPG/PNG/WebP photo evidence, select the issue category, and pin
              the exact location in Vijayawada or surrounding roads.
            </p>
          </div>
          <div className="card">
            <ShieldCheck size={22} color="var(--color-green-700)" aria-hidden="true" />
            <h3 className="panel-title" style={{ marginTop: '0.5rem' }}>
              2. Authority Verification &amp; Advisories
            </h3>
            <p className="panel-subtitle">
              Approved government officials verify citizen submissions, link duplicate reports,
              and publish official traffic diversions with optional expiry times.
            </p>
          </div>
          <div className="card">
            <BellRing size={22} color="var(--color-blue-600)" aria-hidden="true" />
            <h3 className="panel-title" style={{ marginTop: '0.5rem' }}>
              3. Real-Time Commuter Updates
            </h3>
            <p className="panel-subtitle">
              Active alerts, status resolutions, community votes, and IoT waterlogging
              detections update in real time without manual page reloads.
            </p>
          </div>
        </div>
      </section>

      {/* Active Alerts Snapshot */}
      <section className="container" aria-labelledby="recent-alerts-heading">
        <div className="page-header">
          <div>
            <h2 id="recent-alerts-heading" className="page-title">
              Latest Active Road Alerts
            </h2>
            <p className="page-description">
              Browse live incidents without logging in, or sign in to report and vote.
            </p>
          </div>
          <Link to="/alerts" className="btn">
            Explore All Alerts
          </Link>
        </div>

        {recentAlerts.length === 0 ? (
          <div className="card empty-state">
            <MapPin size={26} aria-hidden="true" />
            <strong>Connect the Express API &amp; Supabase to load persisted road alerts</strong>
            <span>
              Live 2-second IoT telemetry from EMQX is available immediately on the{' '}
              <Link to="/iot-live">Live IoT Monitor</Link>.
            </span>
          </div>
        ) : (
          <div className="card-grid">
            {recentAlerts.map((alert) => (
              <AlertCard key={alert.id} alert={alert} />
            ))}
          </div>
        )}
      </section>

      {/* Benefits & Service Area */}
      <section className="container">
        <div className="card" style={{ display: 'grid', gap: '0.75rem' }}>
          <h2 className="panel-title">Vijayawada Service Scope &amp; Accountability</h2>
          <p className="page-description" style={{ marginTop: 0 }}>
            Initially focused on <strong>Vijayawada, Andhra Pradesh</strong> and the{' '}
            <strong>VVIT Nambur prototype site</strong>, the architecture scales cleanly to
            additional cities and IoT nodes. Every verification, resolution, and soft-removal
            action is preserved in immutable audit logs.
          </p>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: '1rem', fontSize: '0.88rem' }}>
            <span style={{ display: 'inline-flex', alignItems: 'center', gap: '0.35rem' }}>
              <CheckCircle2 size={16} color="var(--color-green-700)" aria-hidden="true" />
              Role-Based Server Authorization
            </span>
            <span style={{ display: 'inline-flex', alignItems: 'center', gap: '0.35rem' }}>
              <CheckCircle2 size={16} color="var(--color-green-700)" aria-hidden="true" />
              Automatic UTC Alert Expiry
            </span>
            <span style={{ display: 'inline-flex', alignItems: 'center', gap: '0.35rem' }}>
              <CheckCircle2 size={16} color="var(--color-green-700)" aria-hidden="true" />
              Duplicate Proximity Detection
            </span>
          </div>
        </div>
      </section>
    </div>
  );
}
