# FleetPulse – Fleet Telematics Live Map

A self-contained fleet tracking system: a Node.js server streams live vehicle telemetry to a Leaflet map dashboard.
No npm install is needed: the server uses only Node built-ins, and Leaflet is bundled in `public/vendor`.

```bash
npm start            # or: node server.js
# open http://localhost:3000
```

Environment variables: `PORT` (default 3000), `SIM_SPEED` (simulated seconds per real second, default 6),
`INGEST_KEY` (if set, required as `x-api-key` on the telemetry endpoint).

## Features
- Live map: vehicles stream in over Server-Sent Events every 2 s, with smooth marker movement and heading arrows
- Status colours: moving / idle / stopped (ignition off) / offline (no data for 5 min)
- KPI bar, status filter chips, search, group filter, sorting
- Vehicle panel: speed, fuel, ignition, distance and trips today, odometer, engine hours, battery, temperature, geofence, follow mode
- Trip playback: route for the last 1–3 h, stop markers, speed chart with the 80 km/h limit line, scrubber, 1×/4×/16× play
- Geofences with enter/exit events; alerts for overspeed, extended idling, low fuel and an offline device; toasts for critical alerts
- 30-minute trails, base maps (streets, satellite, light, dark), labels toggle, fit fleet, mobile layout
- 14 simulated vehicles on Nairobi-area roads, with 3 h of history pre-seeded

## API
| Method | Path | Purpose |
|---|---|---|
| GET | `/api/vehicles` | All vehicles with current state |
| GET | `/api/vehicles/:id` | One vehicle |
| GET | `/api/vehicles/:id/history?from=&to=` | Position history (ms timestamps) |
| GET | `/api/geofences` | Geofence list |
| GET | `/api/alerts?limit=` | Recent alerts |
| GET | `/api/summary` | Fleet counts |
| GET | `/api/stream` | SSE: `snapshot`, `update`, `alert` events |
| POST | `/api/telemetry` | Ingest from real GPS trackers (object or array) |

Push a real device position:
```bash
curl -X POST localhost:3000/api/telemetry -H 'content-type: application/json' \
  -d '{"id":"trk-001","plate":"KDP 001X","lat":-1.30,"lng":36.85,"speed":45,"heading":90,"ignition":true,"fuel":60}'
```
A device that posts here appears on the map right away, and the simulator stops moving it.

## Taking it to production
State is in memory. For real use, store telemetry in PostgreSQL+PostGIS or TimescaleDB, put a TCP gateway in front for
tracker protocols (Teltonika, Concox/GT06, Queclink), add login, and use a tile provider whose terms allow your traffic volume.
