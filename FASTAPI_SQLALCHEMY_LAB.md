# FastAPI + SQLAlchemy Device Lab

This guide implements the FastAPI, SQLAlchemy 2.0, SQLite/MySQL, and NetPulse
device-alert workflow used by the current dashboard.

## Architecture

- FastAPI exposes device and status endpoints.
- SQLAlchemy 2.0 models store devices and alert events.
- `aiosqlite` provides a zero-install local database.
- `aiomysql` plus `cryptography` provide MySQL support.
- Async sessions use `selectinload` to return alerts without MissingGreenlet errors.
- Device creation and alert creation run in one transaction.
- Duplicate hostnames return `409 Conflict`.

## Setup

```bash
python3 -m venv .venv
source .venv/bin/activate
python -m pip install -r requirements.txt
```

## Run with SQLite

SQLite is the default database. The application creates `netpulse_lab.db` on startup.

```bash
uvicorn fastapi_sqlalchemy_lab:app --host 127.0.0.1 --port 8001 --reload
```

Open:

- Swagger UI: http://127.0.0.1:8001/docs
- Devices: http://127.0.0.1:8001/devices

## API Examples

Create a device:

```bash
curl -X POST http://127.0.0.1:8001/devices \
  -H 'Content-Type: application/json' \
  -d '{"hostname":"edge-sw-01","ip_address":"192.168.10.1"}'
```

List devices and nested alerts:

```bash
curl http://127.0.0.1:8001/devices
```

Update status:

```bash
curl -X PATCH 'http://127.0.0.1:8001/devices/1/status?new_status=MAINTENANCE'
```

## MySQL Setup

Start MySQL 8.0 with Docker:

```bash
docker run -d \
  --name netpulse-mysql \
  -e MYSQL_ROOT_PASSWORD=rootpass \
  -e MYSQL_DATABASE=netpulse_db \
  -e MYSQL_USER=netpulse_user \
  -e MYSQL_PASSWORD=netpulse_pass \
  -p 3306:3306 \
  mysql:8.0 --character-set-server=utf8mb4 --collation-server=utf8mb4_unicode_ci
```

Verify the container:

```bash
docker exec -it netpulse-mysql mysqladmin ping -h localhost -u root -prootpass
```

Export the async connection URL:

```bash
export DATABASE_URL='mysql+aiomysql://netpulse_user:netpulse_pass@127.0.0.1:3306/netpulse_db?charset=utf8mb4'
uvicorn fastapi_sqlalchemy_lab:app --host 127.0.0.1 --port 8001 --reload
```

## Integration Tests

The tests use an isolated SQLite database by default:

```bash
python -m pytest tests/test_fastapi_sqlalchemy.py -v
```

Coverage includes:

- Creating a device and initial `INFO` alert.
- Rejecting duplicate hostnames with `409`.
- Rolling back orphaned alert inserts.
- Appending a `WARNING` alert on status change.
- Returning `404` for unknown devices.

To test against MySQL, create a test database and set `TEST_DATABASE_URL`:

```bash
export TEST_DATABASE_URL='mysql+aiomysql://netpulse_user:netpulse_pass@127.0.0.1:3306/netpulse_test_db?charset=utf8mb4'
python -m pytest tests/test_fastapi_sqlalchemy.py -v
```

## Frontend Integration

Start the dashboard from the repository root:

```bash
cd frontend
cp .env.example .env
npm install
npm run dev -- --host 127.0.0.1
```

Open http://127.0.0.1:5173.

The environment file should contain:

```env
VITE_API_BASE_URL=http://127.0.0.1:8001
```

## Troubleshooting

- **MissingGreenlet**: keep `expire_on_commit=False` and use
  `selectinload(DeviceNode.alerts)` for nested relationship reads.
- **Duplicate hostname**: the API rolls back the transaction and returns `409`.
- **MySQL authentication error**: verify the `cryptography` package is installed.
- **CORS blocked**: start the frontend on `127.0.0.1:5173` or `localhost:5173`,
  because the lab API allows both origins.
