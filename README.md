# Road Alerts — Smart Road Monitoring and Alert System

Full-stack responsive civic road safety platform combining automated ESP32/EMQX IoT waterlogging telemetry, official government department advisories, and geo-tagged citizen hazard reports behind role-based authentication.

## Architecture

- **Frontend (`frontend/`):** React + Vite + JavaScript, React Router (`GuestOnlyRoute` & `ProtectedRoute`), authenticated WebSocket client (`/ws/alerts`), Supabase Realtime subscriptions, and Leaflet/OpenStreetMap coordinate picker.
- **Backend (`backend/`):** Node.js + Express REST API (`app.set('trust proxy', 1)`), JWT access tokens + HTTP-only `ra_refresh` cookie rotation, `bcryptjs`, magic-byte image validation, Supabase PostgreSQL + Storage (`alert-evidence`), EMQX Cloud MQTT bridge + WebSocket hub (`ws`), offline auto-clear scheduler, and immutable audit logs.
- **Database (`supabase/migrations/`):** PostgreSQL schema (`001`–`006`) covering 15 tables, RLS policies, Realtime publication, departments, alert categories, and `device01` prototype config.

## Quick Start (Local Development)

1. Configure environment files (never commit `.env`):
   - Copy `backend/.env.example` to `backend/.env` and set `DATABASE_URL`, `SUPABASE_URL`, `SUPABASE_SERVICE_ROLE_KEY`, JWT secrets, and EMQX credentials (`EMQX_ENABLED=true` for live IoT ingestion).
   - Copy `frontend/.env.example` to `frontend/.env` and set `VITE_API_URL=http://localhost:5000/api/v1` (plus optional `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY`).
2. Install dependencies:
   ```bash
   npm --prefix backend install
   npm --prefix frontend install
   ```
3. Run database migrations (`001`–`006`) and bootstrap an Administrator user:
   ```bash
   npm --prefix backend run migrate
   npm --prefix backend run bootstrap-admin
   ```
   Also ensure a public Supabase Storage bucket named `alert-evidence` exists in your Supabase project.
4. Start backend and frontend in separate terminals:
   ```bash
   npm --prefix backend run dev
   npm --prefix frontend run dev
   ```

## Deployment

- **Backend (Render):** Blueprint provided in `render.yaml` (`rootDir: backend`, `startCommand: npm start`, health check `/api/v1/health`). Set `NODE_ENV=production`, `CLIENT_ORIGIN` to your deployed frontend URL, plus Supabase and EMQX env vars. For `DATABASE_URL` on Render (IPv4-only network), use Supabase's **Session Pooler** connection string (`Connect -> Session pooler`, port `5432`, host `*.pooler.supabase.com`) rather than the IPv6-only `db.<ref>.supabase.co` direct host.
- **Frontend (Vercel):** SPA rewrite configured in `frontend/vercel.json`. Deploy with Root Directory set to `frontend` and `VITE_API_URL` pointing to `https://<your-backend-domain>/api/v1`.
