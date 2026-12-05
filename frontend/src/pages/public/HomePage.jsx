import { useEffect } from 'react';
import { Link } from 'react-router-dom';
import {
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
import { useAuth } from '../../context/AuthContext';

const HOW_IT_WORKS_STEPS = [
  {
    step: '1',
    title: 'Detect or Report a Road Issue',
    desc: 'ESP32 water-level sensors detect road waterlogging automatically, or registered citizens submit photo-backed hazard reports.'
  },
  {
    step: '2',
    title: 'Review and Verify Information',
    desc: 'Authorized government officials review citizen submissions and link duplicate nearby reports before public activation.'
  },
  {
    step: '3',
    title: 'Publish the Alert',
    desc: 'Verified IoT, Government, and Citizen alerts are published into the centralized Road Alerts feed with clear category badges.'
  },
  {
    step: '4',
    title: 'Notify Commuters',
    desc: 'Registered users receive role-targeted notifications and can inspect exact road locations and severity levels.'
  },
  {
    step: '5',
    title: 'Monitor Until Resolution',
    desc: 'Officials and IoT recovery logic track each incident until the road is cleared and marked resolved.'
  }
];

export default function HomePage() {
  const { isAuthenticated } = useAuth();

  useEffect(() => {
    document.title = 'Road Alerts — Smart Road Monitoring and Alert System';
  }, []);

  return (
    <div>
      {/* Hero */}
      <section className="hero">
        <div className="hero-inner">
          <div>
            <span className="badge badge--blue">
              Andhra Pradesh · Smart Road Safety Platform
            </span>
            <h1 className="hero-title">Smarter Roads. Safer Communities.</h1>
            <p className="hero-text">
              Monitor road conditions, receive real-time alerts, and report road hazards
              through a centralized road safety platform built for commuters, government
              departments, and automated IoT monitoring.
            </p>
            <div className="hero-cta-row">
              <Link
                to={isAuthenticated ? '/alerts' : '/login'}
                className="btn btn--primary"
              >
                Explore Road Alerts
                <ArrowRight size={16} aria-hidden="true" />
              </Link>
              <Link
                to={isAuthenticated ? '/citizen/report/new' : '/register/citizen'}
                className="btn btn--orange"
              >
                Report a Road Issue
              </Link>
            </div>
          </div>

          <div className="hero-card">
            <h2 className="panel-title" style={{ color: '#fff', marginBlockEnd: '0.65rem' }}>
              Sign In to Access Live Road Alerts
            </h2>
            <p style={{ margin: '0 0 1rem', fontSize: '0.92rem', color: '#dbeafe', lineHeight: 1.55 }}>
              Alert feeds, incident details, interactive road maps, and community reporting are
              available to registered users to protect data integrity and coordinate verified
              responses.
            </p>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.6rem' }}>
              <Link to="/login" className="btn btn--primary">
                Login
              </Link>
              <Link to="/register/citizen" className="btn">
                Create Citizen Account
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* About Section */}
      <section id="about" className="container" aria-labelledby="about-heading">
        <div className="card" style={{ display: 'grid', gap: '0.75rem' }}>
          <h2 id="about-heading" className="page-title">
            About Road Alerts
          </h2>
          <p className="page-description" style={{ marginTop: 0, maxInlineSize: '78ch' }}>
            <strong>Road Alerts – Smart Road Monitoring and Alert System</strong> is a
            centralized civic road-safety platform that brings together automated IoT
            waterlogging detection, verified citizen hazard reporting, and official
            government road announcements in one unified dashboard.
          </p>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: '1.25rem', fontSize: '0.9rem' }}>
            <span style={{ display: 'inline-flex', alignItems: 'center', gap: '0.4rem' }}>
              <CheckCircle2 size={16} color="var(--color-green-700)" aria-hidden="true" />
              Verified Civic Accountability
            </span>
            <span style={{ display: 'inline-flex', alignItems: 'center', gap: '0.4rem' }}>
              <CheckCircle2 size={16} color="var(--color-green-700)" aria-hidden="true" />
              Role-Based Citizen, Official &amp; Admin Portals
            </span>
            <span style={{ display: 'inline-flex', alignItems: 'center', gap: '0.4rem' }}>
              <CheckCircle2 size={16} color="var(--color-green-700)" aria-hidden="true" />
              Image-Verified Incident Reporting
            </span>
          </div>
        </div>
      </section>

      {/* Three Alert Categories */}
      <section id="alert-categories" className="container" aria-labelledby="categories-heading">
        <div className="page-header">
          <div>
            <h2 id="categories-heading" className="page-title">
              Alert Categories
            </h2>
            <p className="page-description">
              Road Alerts organizes road intelligence into three clearly distinguishable
              categories so users always know the origin and verification level of every alert.
            </p>
          </div>
        </div>

        <div className="card-grid">
          <article className="card status-card status-card--blue">
            <div className="status-card-header">
              <span className="badge badge--blue">Primary Alerts</span>
              <Radio size={20} color="var(--color-blue-600)" aria-hidden="true" />
            </div>
            <h3 className="panel-title">IoT Alerts</h3>
            <ul style={{ margin: '0.25rem 0 0', paddingInlineStart: '1.15rem', fontSize: '0.88rem', color: 'var(--color-text-muted)', display: 'grid', gap: '0.3rem' }}>
              <li>Automatic road-condition monitoring</li>
              <li>Water-level monitoring via ultrasonic &amp; water sensors</li>
              <li>Sensor-generated waterlogging warnings</li>
            </ul>
          </article>

          <article className="card status-card status-card--green">
            <div className="status-card-header">
              <span className="badge badge--green">Secondary Alerts</span>
              <Building2 size={20} color="var(--color-green-700)" aria-hidden="true" />
            </div>
            <h3 className="panel-title">Government Alerts</h3>
            <ul style={{ margin: '0.25rem 0 0', paddingInlineStart: '1.15rem', fontSize: '0.88rem', color: 'var(--color-text-muted)', display: 'grid', gap: '0.3rem' }}>
              <li>Official road announcements</li>
              <li>Traffic diversions and public event advisories</li>
              <li>Road closures and maintenance notices</li>
            </ul>
          </article>

          <article className="card status-card status-card--orange">
            <div className="status-card-header">
              <span className="badge badge--orange">Public Alerts</span>
              <Users size={20} color="var(--color-orange-600)" aria-hidden="true" />
            </div>
            <h3 className="panel-title">Citizen Reports</h3>
            <ul style={{ margin: '0.25rem 0 0', paddingInlineStart: '1.15rem', fontSize: '0.88rem', color: 'var(--color-text-muted)', display: 'grid', gap: '0.3rem' }}>
              <li>Community-submitted road issues</li>
              <li>Mandatory image-based evidence</li>
              <li>Location-based hazard reporting</li>
            </ul>
          </article>
        </div>
      </section>

      {/* How It Works */}
      <section id="how-it-works" className="container" aria-labelledby="how-heading">
        <div className="page-header">
          <div>
            <h2 id="how-heading" className="page-title">
              How It Works
            </h2>
            <p className="page-description">
              A structured five-step workflow from hazard detection to verified resolution.
            </p>
          </div>
        </div>

        <div className="card-grid">
          {HOW_IT_WORKS_STEPS.map((item) => (
            <article key={item.step} className="card">
              <span className="badge badge--blue" style={{ marginBlockEnd: '0.5rem' }}>
                Step {item.step}
              </span>
              <h3 className="panel-title">{item.title}</h3>
              <p className="panel-subtitle" style={{ marginTop: '0.35rem', lineHeight: 1.55 }}>
                {item.desc}
              </p>
            </article>
          ))}
        </div>
      </section>

      {/* Key Capabilities & Project Location */}
      <section className="container" aria-labelledby="location-heading">
        <div className="dashboard-split">
          <div className="card">
            <h2 id="location-heading" className="panel-title">
              Project Coverage &amp; Prototype Location
            </h2>
            <p className="panel-subtitle" style={{ marginTop: '0.4rem', fontSize: '0.9rem', lineHeight: 1.6 }}>
              The initial deployment scope covers <strong>Vijayawada and surrounding areas</strong>{' '}
              in Andhra Pradesh, India. The physical ESP32 IoT water-level monitoring prototype is
              installed at <strong>VVIT University, Nambur, Guntur District, Andhra Pradesh, India</strong>.
            </p>
            <div style={{ marginBlockStart: '1rem', display: 'flex', flexWrap: 'wrap', gap: '0.75rem' }}>
              <span className="badge badge--blue">
                <MapPin size={13} aria-hidden="true" />
                Vijayawada Service Area
              </span>
              <span className="badge badge--green">
                <Radio size={13} aria-hidden="true" />
                VVIT University, Nambur Prototype
              </span>
            </div>
          </div>

          <div className="card" style={{ display: 'grid', gap: '0.75rem' }}>
            <h2 className="panel-title">Get Started</h2>
            <div style={{ display: 'grid', gap: '0.5rem', fontSize: '0.88rem', color: 'var(--color-text-muted)' }}>
              <span style={{ display: 'inline-flex', alignItems: 'center', gap: '0.45rem' }}>
                <Camera size={16} color="var(--color-orange-600)" aria-hidden="true" />
                Citizens: Register to report hazards and view verified city alerts
              </span>
              <span style={{ display: 'inline-flex', alignItems: 'center', gap: '0.45rem' }}>
                <ShieldCheck size={16} color="var(--color-green-700)" aria-hidden="true" />
                Officials: Apply with department credentials for advisory access
              </span>
              <span style={{ display: 'inline-flex', alignItems: 'center', gap: '0.45rem' }}>
                <BellRing size={16} color="var(--color-blue-600)" aria-hidden="true" />
                Real-Time Updates: Notifications for alerts, verifications, and resolutions
              </span>
            </div>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.5rem' }}>
              <Link to="/register/citizen" className="btn btn--primary btn--sm">
                Citizen Register
              </Link>
              <Link to="/register/official" className="btn btn--sm">
                Official Register
              </Link>
              <Link to="/login" className="btn btn--sm">
                Login
              </Link>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
