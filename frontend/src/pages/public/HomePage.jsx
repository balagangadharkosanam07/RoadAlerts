import { useEffect } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowRight,
  Building2,
  Camera,
  Lock,
  MapPin,
  Radio,
  ShieldCheck
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';

const HOW_IT_WORKS_STEPS = [
  {
    step: '01',
    title: 'Detect or Report Hazards',
    desc: 'ESP32 road sensors measure waterlogging automatically, while registered citizens submit geo-tagged road incident reports.'
  },
  {
    step: '02',
    title: 'Publish & Categorize Alerts',
    desc: 'Every alert enters the unified feed tagged clearly as an IoT Sensor Alert, Government Announcement, or Citizen Report.'
  },
  {
    step: '03',
    title: 'Verify & Coordinate',
    desc: 'Commuters confirm active hazards via community voting while officials review linked reports and post scheduled diversions.'
  },
  {
    step: '04',
    title: 'Resolve & Audit',
    desc: 'Authorized officials resolve cleared incidents with full administrative audit trails across departments.'
  }
];

export default function HomePage() {
  const { isAuthenticated } = useAuth();

  useEffect(() => {
    document.title = 'Road Alerts — Smart Road Monitoring and Alert System';
  }, []);

  return (
    <div>
      {/* Hero Banner */}
      <section className="hero">
        <div className="hero-inner hero-inner--single">
          <div>
            <span
              className="badge"
              style={{
                background: 'rgba(255,255,255,0.14)',
                color: '#fff',
                borderColor: 'rgba(255,255,255,0.22)'
              }}
            >
              <ShieldCheck size={14} aria-hidden="true" />
              Civic Road Safety &amp; Monitoring Platform
            </span>
            <h1 className="hero-title">
              Smart Road Monitoring for Safer, Smarter Commutes
            </h1>
            <p className="hero-text">
              Road Alerts connects automated roadside IoT waterlogging sensors, official government
              advisories, and citizen hazard reports into one authenticated civic operations portal.
            </p>

            <div className="hero-cta-row">
              {isAuthenticated ? (
                <Link to="/citizen" className="btn btn--primary btn--lg">
                  Open Dashboard <ArrowRight size={18} aria-hidden="true" />
                </Link>
              ) : (
                <>
                  <Link to="/register" className="btn btn--primary btn--lg">
                    Create Account <ArrowRight size={18} aria-hidden="true" />
                  </Link>
                  <Link
                    to="/login"
                    className="btn btn--lg"
                    style={{
                      background: 'rgba(255,255,255,0.12)',
                      color: '#fff',
                      borderColor: 'rgba(255,255,255,0.28)'
                    }}
                  >
                    Sign In to Portal
                  </Link>
                </>
              )}
            </div>

            <div className="hero-metrics" aria-label="Platform overview highlights">
              <div className="hero-metric">
                <strong>3 Integrated Sources</strong>
                <span>IoT telemetry, civic authorities, and citizen reports</span>
              </div>
              <div className="hero-metric">
                <strong>Role-Based Portals</strong>
                <span>Dedicated workflows for Citizens, Officials, and Admins</span>
              </div>
              <div className="hero-metric">
                <strong>Protected Alert Feed</strong>
                <span>Sign in required before viewing live alerts or map coordinates</span>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Monitoring Pillars (No cards — clean typographic columns with accent rules) */}
      <section className="landing-band landing-band--surface" aria-labelledby="pillars-heading">
        <div className="landing-container">
          <div className="landing-section-head">
            <span className="landing-eyebrow">Unified Alert Architecture</span>
            <h2 id="pillars-heading">Three Monitoring Sources, One Clear Feed</h2>
            <p>
              Every road condition published on the platform is separated by origin and authority so
              commuters and engineers can assess urgency at a glance.
            </p>
          </div>

          <div className="pillar-grid">
            <article className="pillar-item pillar-item--iot">
              <span className="badge badge--blue" style={{ alignSelf: 'flex-start' }}>
                <Radio size={12} aria-hidden="true" /> IoT Sensor Alert
              </span>
              <h3>Automated Roadside Telemetry</h3>
              <p>
                Real-time waterlogging depth readings streamed from field ESP32 hardware trigger
                automated caution and severe danger alerts when road thresholds are exceeded.
              </p>
            </article>

            <article className="pillar-item pillar-item--gov">
              <span className="badge badge--green" style={{ alignSelf: 'flex-start' }}>
                <Building2 size={12} aria-hidden="true" /> Government Announcement
              </span>
              <h3>Official Department Advisories</h3>
              <p>
                Verified municipal, police, and highway engineers publish planned maintenance,
                utility excavations, bridge closures, and traffic diversion routes.
              </p>
            </article>

            <article className="pillar-item pillar-item--citizen">
              <span className="badge badge--orange" style={{ alignSelf: 'flex-start' }}>
                <Camera size={12} aria-hidden="true" /> Citizen Report
              </span>
              <h3>Community Hazard Reporting</h3>
              <p>
                Registered commuters log potholes, fallen trees, broken signals, and local water
                accumulation pinned directly to exact map coordinates.
              </p>
            </article>
          </div>
        </div>
      </section>

      {/* How It Works */}
      <section className="landing-band" aria-labelledby="workflow-heading">
        <div className="landing-container">
          <div className="landing-section-head">
            <span className="landing-eyebrow">Operational Flow</span>
            <h2 id="workflow-heading">From Detection to Verified Resolution</h2>
            <p>
              A streamlined civic lifecycle ensures road incidents reach commuters fast while keeping
              official action accountable.
            </p>
          </div>

          <ol className="process-list">
            {HOW_IT_WORKS_STEPS.map((item) => (
              <li key={item.step} className="process-step">
                <span className="process-step-num">STEP {item.step}</span>
                <h3>{item.title}</h3>
                <p>{item.desc}</p>
              </li>
            ))}
          </ol>
        </div>
      </section>

      {/* Coverage & Access */}
      <section className="landing-band landing-band--surface landing-band--last" aria-labelledby="coverage-heading">
        <div className="landing-container">
          <div className="coverage-split">
            <div>
              <span className="landing-eyebrow">Regional Coverage &amp; Security</span>
              <h2 id="coverage-heading" style={{ margin: '0.45rem 0 0.75rem', fontSize: 'clamp(1.3rem, 2.4vw, 1.75rem)' }}>
                Built for Vijayawada &amp; VVIT University Corridor
              </h2>
              <p className="muted" style={{ margin: 0, maxInlineSize: '58ch', lineHeight: 1.65 }}>
                Active monitoring spans major municipal junctions in Vijayawada and the VVIT
                University campus approach in Nambur, Guntur District. To prevent misuse and protect
                operational data, live road alerts, interactive maps, and reporting tools are
                exclusively accessible after signing in.
              </p>
            </div>

            <div className="coverage-facts">
              <div className="coverage-fact">
                <strong><MapPin size={15} style={{ verticalAlign: 'text-bottom', marginInlineEnd: '0.35rem' }} aria-hidden="true" />Primary Zone</strong>
                <span>Vijayawada &amp; Nambur Corridor</span>
              </div>
              <div className="coverage-fact">
                <strong><Lock size={15} style={{ verticalAlign: 'text-bottom', marginInlineEnd: '0.35rem' }} aria-hidden="true" />Access Policy</strong>
                <span>Authenticated accounts only</span>
              </div>
              <div className="coverage-fact">
                <strong>Citizen Onboarding</strong>
                <span>Instant activation on signup</span>
              </div>
              <div className="coverage-fact">
                <strong>Official Verification</strong>
                <span>Admin-approved department access</span>
              </div>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
