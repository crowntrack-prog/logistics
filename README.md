# FleetPulse – Fleet Telematics Live Map

A self-contained fleet tracking system: a Node.js server streams live vehicle telemetry to a Leaflet map dashboard.
No npm install is needed: the server uses only Node built-ins, and Leaflet is bundled in `public/vendor`.

```bash
npm start            # or: node server.js
# open http://localhost:3000
```

On Windows PowerShell, if `npm` is blocked by the script policy, run `node server.js` instead.

Settings are in `config.json`:

| Setting | Default | Meaning |
|---|---|---|
| `webPort` | 3000 | Port for the map in your browser |
| `teltonikaPort` | 5027 | TCP port Teltonika trackers connect to |
| `simulator` | true | Show the 14 demo vehicles. Set to `false` to show only real trackers |
| `allowUnknownDevices` | true | Accept any IMEI. Set to `false` to accept only IMEIs listed in `devices` |
| `devices` | | Your trackers: `imei`, `plate`, `type`, `group`, `driver`, `model` |
| `ingestKey` | | If set, required as `x-api-key` on `POST /api/telemetry` |

Environment variables `PORT`, `TELTONIKA_PORT`, `SIMULATOR=off`, `ALLOW_UNKNOWN_DEVICES=false`, `SIM_SPEED` and `INGEST_KEY` override the file.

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
| POST | `/api/flespi` | Target for a flespi HTTP stream (array of flespi messages) |

Push a real device position:
```bash
curl -X POST localhost:3000/api/telemetry -H 'content-type: application/json' \
  -d '{"id":"trk-001","plate":"KDP 001X","lat":-1.30,"lng":36.85,"speed":45,"heading":90,"ignition":true,"fuel":60}'
```
A device that posts here appears on the map right away. Use this for trackers that send HTTP, or for your own gateway.

## Connecting devices through flespi

If your trackers already send to [flespi](https://flespi.io), the server can read their messages from the flespi API.
This needs only outgoing internet access, so it works on a PC behind a normal router, with no port forwarding or public IP.

1. **Create a token.** In the flespi panel, open **Tokens**, click **+**, choose a **Standard** token (or an ACL token with read access
   to `gw/devices`), and copy it.
2. **Give the token to the server.** Create a file called `flespi-token.txt` next to `server.js` and paste the token into it
   on one line. Git ignores this file, so the token isn't committed. You can also set the `FLESPI_TOKEN` environment variable instead.
3. **Optional settings** in `config.json` under `"flespi"`:
   - `devices`: `"all"`, or flespi device IDs like `"1234567,1234568"`
   - `pollSeconds`: how often to check for new messages (default 10)
   - `backfillHours`: how much history to load at startup (default 3)

   Set `"simulator": false` to hide the demo vehicles.
4. **Start the server** with `node server.js`. The window prints:
   ```
   Fleet telematics running at http://localhost:3000 (simulator off), flespi on
   [flespi] connected: 1 device(s): My FMB130 (352093081234567)
   [flespi] loaded 412 message(s) from the last 3 h
   ```

Vehicles are matched by IMEI (flespi's `ident`). To set a plate, driver and group, add the IMEI to `devices` in `config.json`.
Otherwise the flespi device name is shown. These flespi parameters are used: `position.*`, `engine.ignition.status`,
`external.powersource.voltage`, `battery.voltage`, `vehicle.mileage`, `gsm.signal.level`, and fuel or coolant temperature where present.

**Push instead of polling (for a server with a public address):** in flespi, create a **Stream** of type `http`, with URI
`http://your.server.address:3000/api/flespi`, and subscribe your devices to it. If `ingestKey` is set, add the header
`x-api-key` with that value in the stream settings.

## Connecting a Teltonika FMB130 (or any FMB/FMC/FMM tracker)

The server has a built-in Teltonika listener (`teltonika.js`). It supports Codec 8, Codec 8 Extended and Codec 16 over TCP,
and reads ignition (IO 239), movement (240), external voltage (66), tracker battery (67), total odometer (16),
GSM signal (21) and, where a CAN/OBD adapter provides it, fuel level (89 or 48).

**1. Register the tracker.** Find the IMEI on the device label or in Teltonika Configurator, then add it to `config.json`:
```json
"simulator": false,
"devices": [
  { "imei": "YOUR_15_DIGIT_IMEI", "plate": "KXX 123X", "type": "Truck", "group": "Heavy Haul", "driver": "Driver name", "model": "FMB130" }
]
```
Restart the server after editing it.

**2. Make the server reachable from the internet.** The tracker sends its data over mobile data, so it can't reach `localhost`.
It needs a public address that forwards TCP port 5027 to the computer running the server. Either:
- **Cloud server (recommended):** run the server on any Linux VPS with a public IP, and open TCP ports 5027 and 3000 in its firewall.
- **Your own PC:** on the router, forward TCP 5027 to the PC's local IP, then allow the port through Windows Firewall
  (run PowerShell as Administrator):
  ```powershell
  New-NetFirewallRule -DisplayName "Teltonika 5027" -Direction Inbound -Protocol TCP -LocalPort 5027 -Action Allow
  ```
  Use the router's public IP, or a dynamic-DNS name if that IP changes. Port forwarding doesn't work on many 4G/5G routers and
  some fibre plans that sit behind carrier-grade NAT. If the router's WAN IP differs from the IP that whatismyip shows,
  use a cloud server instead.

**3. Point the tracker at the server.** In Teltonika Configurator, open the **GPRS** tab:
- **APN:** your SIM's APN (for example `safaricom` for Safaricom or `internet` for Airtel Kenya)
- **Server settings:** Domain = your public IP or hostname, Port = `5027`, Protocol = `TCP`
- **Data protocol:** Codec 8 (Codec 8 Extended also works)

Save to the device. You can also set the server by SMS: with no SMS login or password set, start the message with two spaces:
`  setparam 2004:your.server.address;2005:5027;2006:0`

Optional settings in Configurator:
- **Data Acquisition:** how often it reports (for example every 10–30 s when moving)
- **I/O:** check that Ignition, Movement, External Voltage and Total Odometer are enabled
- **System:** choose the ignition source (power voltage or DIN1)

**4. Check that it connects.** The server window prints:
```
[teltonika] 3524... connected from 41.x.x.x
[teltonika] 3524...: 1 record(s), last 2026-... -1.29,36.82 42 km/h
```
The vehicle then appears on the map. A stopped tracker reports about once an hour by default, so a parked vehicle counts as
"offline" only after 65 minutes with no data (5 minutes while the ignition is on).

**Test without hardware:** with the server running, in a second terminal run:
```bash
node tools/fake-fmb130.js
```
It logs in as the sample IMEI from `config.json` and drives along Mombasa Road. To test a server on another machine, give its host and port:
`node tools/fake-fmb130.js your.server.address 5027`.

## Taking it to production
State is in memory. For real use, store telemetry in PostgreSQL+PostGIS or TimescaleDB, add decoders for other
tracker brands (Concox/GT06, Queclink), add login, and use a tile provider whose terms allow your traffic volume.
