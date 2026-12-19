# Escalator & Lift Monitoring Frontend

React + TypeScript + Vite web application for the Escalator and Lift Monitoring System.

## Environment Variables

Copy `.env.example` to `.env` (or update your existing `.env`):

| Variable | Description | Default / Example |
| --- | --- | --- |
| `VITE_API_BASE_URL` | Backend API base URL. Leave as `/` in development if using Vite's `/api` proxy, or set to the backend origin (e.g. `http://localhost:5000`). | `/` |
| `VITE_APP_NAME` | Application display name shown in the UI. | `VisionGuard AI` |
| `VITE_POLLING_INTERVAL_MS` | Status polling interval in milliseconds. | `15000` |

## Backend Integration Status

Authentication uses `httpOnly` cookies (`withCredentials: true`) and probes `GET /api/auth/me` on startup plus `GET /api/health` for server availability. No mock data is bundled.

### Active Backend Modules
- **Authentication**: `/api/auth/login`, `/api/auth/logout`, `/api/auth/me`, `/api/auth/password`
- **Health**: `/api/health`
- **Super Admins & Admins**: `/api/super-admins/*`, `/api/admins/*`
- **Organizations & Locations**: `/api/organizations/*`, `/api/places/*`
- **Devices**: `/api/devices/*`
- **Users & Access**: `/api/users/*`

### Modules Showing "Coming soon" (Awaiting Backend)
- **Live Monitoring & Video Streams** (`LiveMonitoringPage`, `User` `CameraView`) — waiting for live stream & relay backend APIs
- **Camera Status & Events** (`CameraStatusPage`, `CameraEventsPage`) — waiting for live telemetry & AI detection events backend APIs
- **Fault Monitoring** (`FaultsPage`) — waiting for faults backend module
- **Alerts** (`AlertsPage`) — waiting for alerts & incident escalation backend module
- **Reports** (`ReportsPage`) — waiting for reports & exports backend module
- **Analytics & Customer Dashboard** (`UserDashboardPage`, dashboard telemetry cards) — waiting for monitoring & analytics backend module
- **Monitoring & Alert Preferences** (`AdminSettingsPage`, notification preferences in `UserSettingsPage`) — waiting for alert preferences backend module

## Scripts

```bash
npm run dev          # Start Vite dev server
npm run lint         # Run Oxlint checks
npx tsc --noEmit     # TypeScript type check
npm run build        # Production TypeScript + Vite build
```
