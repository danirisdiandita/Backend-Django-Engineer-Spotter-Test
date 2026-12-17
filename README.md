# Backend-Django-Engineer-Spotter-Test

A monorepo with two projects, run by [moon](https://moonrepo.dev):

- `api/` is the stateless Django + DRF API. It has no database.
- `api-demo/` is a Vite + React dashboard built with shadcn/ui and Tailwind, for planning routes and calling the API by hand.

## Setup

```bash
./setup.sh
```

It needs Node.js 20.19+ or 22.12+. It installs [uv](https://docs.astral.sh/uv/) and moon if they are missing, installs both projects' dependencies, and runs every check. Running it again is safe.

## Run

```bash
moon run :dev
```

This starts the API on http://127.0.0.1:8000 and the dashboard on http://localhost:5173. The dashboard proxies `/api` to the Django server, so the API needs no CORS setup.

## Checks

```bash
moon run :lint :test :check :format :build
```

## API

| Method | Path | What it does |
| --- | --- | --- |
| `GET` | `/api/health/` | Liveness check. |
| `POST` | `/api/route/` | Takes `{"start": "Los Angeles, CA", "finish": "Chicago, IL"}`. Returns the route as GeoJSON, the fuel stops with price, gallons and cost, the total cost, a `map_url`, and `meta.map_api_calls`. |
| `GET` | `/api/route/map/?start=...&finish=...` | The same plan drawn on an HTML map. |

Errors come back as `{"error": "<code>", "detail": "..."}` with status 400 or 422.

Some stages are still mocks. Each response lists them under `mocked`, and [PROBLEMS.md](PROBLEMS.md) tracks what is left.

## Postman

Import `postman/spotter-fuel-route.postman_collection.json`. Every request has tests. To run them from the terminal while `moon run :dev` is up:

```bash
npx newman run postman/spotter-fuel-route.postman_collection.json
```

## Adding an endpoint to the dashboard

Add a row to `api-demo/src/endpoints.ts`. The sidebar and request panel pick it up from there.
