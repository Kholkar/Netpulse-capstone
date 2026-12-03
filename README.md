# NetPulse

NetPulse is a FastAPI and React network-device operations project. The current
frontend displays a device overview, inventory, onboarding workflow, status
controls, and alert history.

The repository contains three project areas:

- `app/` and `tests/test_orders.py`: the original CommerceHub order API.
- `netpulse-capstone/`: the earlier in-memory NetPulse device API.
- `fastapi_sqlalchemy_lab.py`: the current async SQLAlchemy device and alert API.
- `frontend/`: the React + Vite NetPulse operations dashboard.

## Prerequisites

- Python 3.12+
- Node.js 20+
- npm

## Backend Setup

```bash
python3 -m venv .venv
source .venv/bin/activate
python -m pip install -r requirements.txt
```

## Run the SQLAlchemy Lab API

The lab uses SQLite by default and creates `netpulse_lab.db` automatically.

```bash
source .venv/bin/activate
uvicorn fastapi_sqlalchemy_lab:app --host 127.0.0.1 --port 8001 --reload
```

Open:

- API documentation: http://127.0.0.1:8001/docs
- Devices: http://127.0.0.1:8001/devices

### SQLAlchemy Lab Endpoints

- `GET /devices` lists devices and their alerts.
- `POST /devices` creates a device and an initial `INFO` alert.
- `PATCH /devices/{id}/status?new_status=MAINTENANCE` changes status and adds a
  `WARNING` alert.

Example:

```bash
curl -X POST http://127.0.0.1:8001/devices \
  -H 'Content-Type: application/json' \
  -d '{"hostname":"edge-sw-01","ip_address":"192.168.10.1"}'
```

### Optional MySQL Database

Set an async MySQL URL before starting the application:

```bash
export DATABASE_URL='mysql+aiomysql://netpulse_user:netpulse_pass@127.0.0.1:3306/netpulse_db?charset=utf8mb4'
uvicorn fastapi_sqlalchemy_lab:app --host 127.0.0.1 --port 8001 --reload
```

A dedicated lab guide is available in [FASTAPI_SQLALCHEMY_LAB.md](FASTAPI_SQLALCHEMY_LAB.md).

## Frontend Setup

Create the local environment file from the example:

```bash
cp frontend/.env.example frontend/.env
cd frontend
npm install
npm run dev -- --host 127.0.0.1
```

Open http://127.0.0.1:5173.

The frontend reads `VITE_API_BASE_URL` and currently expects the SQLAlchemy lab
on port `8001`. It provides Overview, Devices, and Alerts views.

## CommerceHub API

The earlier order API can be run separately on port `8000`:

```bash
source .venv/bin/activate
uvicorn app.main:app --host 127.0.0.1 --port 8000 --reload
```

Swagger: http://127.0.0.1:8000/docs

## Tests

Run the complete backend test suite:

```bash
python -m pytest -q
```

Run the SQLAlchemy integration tests alone:

```bash
python -m pytest tests/test_fastapi_sqlalchemy.py -v
```

Run frontend validation:

```bash
cd frontend
npm run lint
npm run build
```

Swagger verification screenshots are in `evidence/`. The previous NetPulse
project is preserved in `netpulse-capstone/`.# netpulse-capstone

NetPulse is a small FastAPI device-monitoring API. It stores devices and alerts
in memory and records one alert when a device changes from online to offline.
It does not ping devices or use a database; data resets when the app restarts.

## Run locally

```bash
python -m venv .venv
source .venv/bin/activate
python -m pip install -r requirements.txt
uvicorn app.main:app --reload
```

Open http://127.0.0.1:8000/docs for the Swagger UI.

## Try the alert flow

1. Register a device with `POST /devices`:

   ```json
   {
     "device_id": "RTR-101",
     "name": "Branch Router",
     "device_type": "router",
     "ip_address": "192.168.10.1",
     "status": "online"
   }
   ```

2. Send `{"status":"offline"}` to `PATCH /devices/RTR-101/status` twice.
3. Check `GET /alerts`; there should be one alert for `RTR-101`.

## Architecture

- Routes expose HTTP endpoints and translate service errors to HTTP responses.
- The service enforces device rules and detects online-to-offline transitions.
- The repository owns in-memory device and alert storage.
- The event function creates and stores the UTC offline alert.

## Tests

```bash
python -m pytest -q
```