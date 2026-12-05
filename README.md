# Road Alerts — Smart Road Monitoring and Alert System

Full-stack responsive web application for monitoring road conditions, reporting road issues with image evidence, publishing official government announcements, and receiving real-time IoT waterlogging alerts.

- **Frontend (`frontend/`):** React + Vite + JavaScript, React Router, MQTT.js (EMQX WSS live telemetry), Supabase Realtime, Leaflet/OpenStreetMap + Google Maps coordinate picker & links.
- **Backend (`backend/`):** Node.js + Express REST API, JWT access + HTTP-only refresh token rotation, `bcryptjs`, magic-byte image upload validation, Supabase PostgreSQL + Storage, EMQX/HTTP IoT alert processor (debounce + hysteresis), UTC expiry scheduler (with Render cold-start catch-up), duplicate proximity detection, and immutable audit logs.
- **Database (`supabase/migrations/`):** Normalized PostgreSQL schema, foreign keys, indexes, RLS policies, Realtime publication, and default seed data.

## Quick Start

1. Run the SQL migrations in `supabase/migrations/` in order (`001`, `002`, `003`) on your Supabase PostgreSQL project, and create a Supabase Storage bucket named `alert-evidence`.
2. Copy `backend/.env.example` → `backend/.env` and fill in your Supabase, JWT, and EMQX credentials.
3. Copy `frontend/.env.example` → `frontend/.env` and fill in `VITE_API_URL`, Supabase Anon keys (for Realtime), and EMQX read-only WSS subscriber credentials.
4. Install and start both apps in separate terminals:
   ```bash
   cd backend && npm install && npm run dev
   cd frontend && npm install && npm run dev
   ```
5. Create an initial Administrator account using `backend/scripts/createAdmin.js` (`npm run bootstrap-admin`).
