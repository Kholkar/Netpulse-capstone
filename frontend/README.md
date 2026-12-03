# NetPulse Frontend

The NetPulse React + Vite dashboard communicates with the async FastAPI
SQLAlchemy lab on port `8001`.

## Setup

```bash
cp .env.example .env
npm install
npm run dev -- --host 127.0.0.1
```

Open http://127.0.0.1:5173.

`VITE_API_BASE_URL` defines the backend URL. The default is:

```env
VITE_API_BASE_URL=http://127.0.0.1:8001
```

## Views

- **Overview**: device totals, active/maintenance counts, alert count, and live inventory.
- **Devices**: device onboarding form and status management table.
- **Alerts**: severity, hostname, and audit message history.

## Validation

```bash
npm run lint
npm run build
```

The application uses the React plugin configured in `vite.config.ts` and the
existing Oxlint configuration in `.oxlintrc.json`.
