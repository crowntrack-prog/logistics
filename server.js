// Fleet telematics server: simulated GPS fleet + REST API + live Server-Sent Events.
// Zero dependencies. Run: node server.js  (PORT, SIM_SPEED, INGEST_KEY env vars optional)
const http = require('http');
const fs = require('fs');
const path = require('path');

const PORT = +process.env.PORT || 3000;
const TICK_MS = 2000;                        // how often positions update
const SIM_SPEED = +process.env.SIM_SPEED || 6; // simulated seconds per real second
const INGEST_KEY = process.env.INGEST_KEY || ''; // optional key for POST /api/telemetry
const OFFLINE_AFTER = 5 * 60 * 1000;
const OVERSPEED = 80;
const HISTORY_MAX = 4000;

// ---------- Geography (Nairobi region main roads, approximate) ----------
const ROUTES = {
  'Mombasa Rd': [[-1.2864,36.8172],[-1.2960,36.8230],[-1.3030,36.8270],[-1.3170,36.8370],[-1.3240,36.8500],[-1.3330,36.8700],[-1.3480,36.8960],[-1.3700,36.9200],[-1.3920,36.9400],[-1.4250,36.9620],[-1.4560,36.9790]],
  'Thika Rd': [[-1.2864,36.8172],[-1.2780,36.8260],[-1.2700,36.8370],[-1.2560,36.8480],[-1.2380,36.8700],[-1.2190,36.8870],[-1.2000,36.9080],[-1.1830,36.9270],[-1.1500,36.9600],[-1.1020,37.0130],[-1.0700,37.0500],[-1.0396,37.0900]],
  'Waiyaki Way': [[-1.2864,36.8172],[-1.2760,36.8110],[-1.2650,36.8040],[-1.2600,36.7900],[-1.2560,36.7750],[-1.2580,36.7450],[-1.2600,36.7130],[-1.2500,36.6950],[-1.2410,36.6800]],
  'Ngong Rd': [[-1.2921,36.8219],[-1.2960,36.8080],[-1.2990,36.7930],[-1.3000,36.7760],[-1.3010,36.7600],[-1.3100,36.7350],[-1.3190,36.7100],[-1.3400,36.6850],[-1.3620,36.6560]],
  'Jogoo Rd': [[-1.2870,36.8360],[-1.2890,36.8550],[-1.2900,36.8700],[-1.2970,36.8890],[-1.3080,36.8950],[-1.3200,36.9000]],
  'Nakuru Hwy': [[-1.2410,36.6800],[-1.1900,36.6600],[-1.1300,36.6400],[-1.0600,36.6000],[-0.9500,36.5600],[-0.8300,36.4900],[-0.7170,36.4310]],
  'Industrial Area': [[-1.2960,36.8230],[-1.3020,36.8400],[-1.3080,36.8550],[-1.3150,36.8650],[-1.3240,36.8500],[-1.3170,36.8370],[-1.3030,36.8270],[-1.2960,36.8230]],
};

const GEOFENCES = [
  { id: 'gf1', name: 'Industrial Area Depot', lat: -1.3080, lng: 36.8550, radius: 900, color: '#2563eb' },
  { id: 'gf2', name: 'JKIA Cargo Terminal', lat: -1.3330, lng: 36.8700, radius: 1200, color: '#7c3aed' },
  { id: 'gf3', name: 'Thika Yard', lat: -1.0396, lng: 37.0900, radius: 1100, color: '#0891b2' },
  { id: 'gf4', name: 'Naivasha Hub', lat: -0.7170, lng: 36.4310, radius: 1500, color: '#c2410c' },
];

const FLEET = [
  ['KDA 412M','Truck','Heavy Haul','Peter Otieno','Mombasa Rd',110],
  ['KDB 908K','Truck','Heavy Haul','Grace Wanjiru','Nakuru Hwy',100],
  ['KCZ 233T','Truck','Heavy Haul','Samuel Kiprop','Thika Rd',100],
  ['KDC 117A','Van','Distribution','Mercy Achieng','Industrial Area',60],
  ['KDD 560P','Van','Distribution','Brian Mutua','Jogoo Rd',60],
  ['KDE 341Q','Van','Distribution','Faith Njeri','Ngong Rd',60],
  ['KDF 772L','Pickup','Field Service','James Kamau','Waiyaki Way',80],
  ['KDG 095C','Pickup','Field Service','Lucy Chebet','Thika Rd',80],
  ['KDH 640R','Bus','Staff Transport','Daniel Omondi','Mombasa Rd',90],
  ['KDJ 218W','Bus','Staff Transport','Ann Wambui','Waiyaki Way',90],
  ['KDK 803N','Truck','Heavy Haul','Joseph Kiptoo','Mombasa Rd',100],
  ['KDL 456B','Van','Distribution','Esther Moraa','Industrial Area',60],
  ['KDM 129H','Pickup','Field Service','Kevin Ouma','Ngong Rd',80],
  ['KDN 377S','Truck','Heavy Haul','Ruth Jepkosgei','Nakuru Hwy',100],
];

// ---------- Helpers ----------
const R = 6371000, rad = d => d * Math.PI / 180, deg = r => r * 180 / Math.PI;
function dist(a, b) {
  const dLat = rad(b[0] - a[0]), dLng = rad(b[1] - a[1]);
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(rad(a[0])) * Math.cos(rad(b[0])) * Math.sin(dLng / 2) ** 2;
  return 2 * R * Math.asin(Math.sqrt(h));
}
function bearing(a, b) {
  const y = Math.sin(rad(b[1] - a[1])) * Math.cos(rad(b[0]));
  const x = Math.cos(rad(a[0])) * Math.sin(rad(b[0])) - Math.sin(rad(a[0])) * Math.cos(rad(b[0])) * Math.cos(rad(b[1] - a[1]));
  return (deg(Math.atan2(y, x)) + 360) % 360;
}
const rnd = (a, b) => a + Math.random() * (b - a);
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const round = (v, d = 5) => +v.toFixed(d);

// ---------- State ----------
const vehicles = new Map();
const history = new Map();   // id -> [{ts,lat,lng,speed,heading,ignition}]
const alerts = [];
let alertSeq = 0;
const clients = new Set();

FLEET.forEach(([plate, type, group, driver, route, maxSpeed], i) => {
  const id = 'v' + (i + 1);
  const pts = ROUTES[route];
  const seg = Math.floor(Math.random() * (pts.length - 1));
  const v = {
    id, plate, type, group, driver, route, maxSpeed,
    seg, frac: Math.random(), dir: Math.random() < 0.5 ? 1 : -1,
    lat: 0, lng: 0, speed: 0, heading: 0, ignition: true,
    fuel: round(rnd(25, 95), 1), odometer: Math.round(rnd(20000, 240000)),
    engineHours: Math.round(rnd(800, 9000)), distanceToday: 0, tripsToday: 1,
    battery: round(rnd(12.4, 13.9), 1), temp: Math.round(rnd(78, 92)),
    mode: 'drive', modeLeft: rnd(60, 900), lastUpdate: Date.now(),
    source: 'sim', insideFences: new Set(),
  };
  placeOnRoute(v);
  vehicles.set(id, v);
  history.set(id, []);
});
// one device that has lost signal
vehicles.get('v14').mode = 'offline';

function placeOnRoute(v) {
  const pts = ROUTES[v.route], a = pts[v.seg], b = pts[v.seg + 1];
  v.lat = a[0] + (b[0] - a[0]) * v.frac;
  v.lng = a[1] + (b[1] - a[1]) * v.frac;
  v.heading = v.dir > 0 ? bearing(a, b) : bearing(b, a);
}

function addAlert(v, type, message, level = 'warn', ts = Date.now()) {
  const a = { id: ++alertSeq, vehicleId: v.id, plate: v.plate, type, message, level, ts, lat: round(v.lat), lng: round(v.lng) };
  alerts.unshift(a);
  if (alerts.length > 300) alerts.pop();
  broadcast('alert', a);
}

function statusOf(v, now = Date.now()) {
  if (now - v.lastUpdate > OFFLINE_AFTER) return 'offline';
  if (!v.ignition) return 'stopped';
  return v.speed > 3 ? 'moving' : 'idle';
}

function publicView(v) {
  return {
    id: v.id, plate: v.plate, type: v.type, group: v.group, driver: v.driver, route: v.route,
    lat: round(v.lat), lng: round(v.lng), speed: Math.round(v.speed), heading: Math.round(v.heading),
    ignition: v.ignition, fuel: round(v.fuel, 1), odometer: Math.round(v.odometer),
    engineHours: round(v.engineHours, 1), distanceToday: round(v.distanceToday / 1000, 1),
    tripsToday: v.tripsToday, battery: v.battery, temp: v.temp, source: v.source,
    lastUpdate: v.lastUpdate, status: statusOf(v), geofences: [...v.insideFences],
  };
}

function checkFences(v, ts, silent) {
  for (const g of GEOFENCES) {
    const inside = dist([v.lat, v.lng], [g.lat, g.lng]) <= g.radius;
    const was = v.insideFences.has(g.id);
    if (inside && !was) { v.insideFences.add(g.id); if (!silent) addAlert(v, 'geofence', `Entered ${g.name}`, 'info', ts); }
    if (!inside && was) { v.insideFences.delete(g.id); if (!silent) addAlert(v, 'geofence', `Exited ${g.name}`, 'info', ts); }
  }
}

// Advance one simulated vehicle by dt seconds
function step(v, dt, ts, silent = false) {
  if (v.source !== 'sim' || v.mode === 'offline') return;
  v.modeLeft -= dt;
  if (v.modeLeft <= 0) {
    const r = Math.random();
    const wasOff = !v.ignition;
    if (v.mode === 'drive') {
      v.mode = r < 0.55 ? 'idle' : 'park';
      v.modeLeft = v.mode === 'idle' ? rnd(60, 400) : rnd(300, 1500);
    } else { v.mode = 'drive'; v.modeLeft = rnd(600, 2400); }
    v.ignition = v.mode !== 'park';
    if (wasOff && v.ignition) v.tripsToday++;
    if (!silent && v.mode === 'idle' && v.modeLeft > 300) addAlert(v, 'idle', 'Extended idling started', 'warn', ts);
  }

  if (v.mode === 'drive') {
    const target = v.maxSpeed * rnd(0.45, 1.0);
    v.speed = clamp(v.speed + (target - v.speed) * 0.25 + rnd(-6, 6), 8, v.maxSpeed + 18);
  } else v.speed = Math.max(0, v.speed - 25);

  if (v.speed > 0) {
    let move = v.speed / 3.6 * dt;
    v.distanceToday += move; v.odometer += move / 1000;
    const pts = ROUTES[v.route];
    while (move > 0) {
      const a = pts[v.seg], b = pts[v.seg + 1], len = dist(a, b);
      const left = v.dir > 0 ? (1 - v.frac) * len : v.frac * len;
      if (move < left) { v.frac += v.dir * move / len; move = 0; }
      else {
        move -= left;
        if (v.dir > 0) { if (v.seg + 1 < pts.length - 1) { v.seg++; v.frac = 0; } else { v.dir = -1; v.frac = 1; } }
        else { if (v.seg > 0) { v.seg--; v.frac = 1; } else { v.dir = 1; v.frac = 0; } }
      }
    }
    placeOnRoute(v);
    v.fuel = Math.max(3, v.fuel - v.speed / 3.6 * dt / 1000 * (v.type === 'Truck' ? 0.045 : 0.02));
  }
  if (v.ignition) { v.engineHours += dt / 3600; v.temp = Math.round(clamp(v.temp + rnd(-1, 1), 78, 98)); }
  if (v.fuel < 10 && Math.random() < 0.02) v.fuel = rnd(85, 100); // refuel stop

  if (!silent && v.speed > OVERSPEED && Math.random() < 0.25) addAlert(v, 'overspeed', `Overspeed ${Math.round(v.speed)} km/h (limit ${OVERSPEED})`, 'danger', ts);
  if (!silent && v.fuel < 12 && Math.random() < 0.01) addAlert(v, 'fuel', `Low fuel ${v.fuel.toFixed(0)}%`, 'warn', ts);
  checkFences(v, ts, silent);
  v.lastUpdate = ts;
  record(v, ts);
}

function record(v, ts) {
  const h = history.get(v.id);
  h.push({ ts, lat: round(v.lat), lng: round(v.lng), speed: Math.round(v.speed), heading: Math.round(v.heading), ignition: v.ignition });
  if (h.length > HISTORY_MAX) h.shift();
}

// Pre-seed ~3 hours of history so playback works immediately
(function seed() {
  const dt = 15, now = Date.now(), start = now - 3 * 3600 * 1000;
  for (let t = start; t < now; t += dt * 1000) for (const v of vehicles.values()) step(v, dt, t, true);
  const off = vehicles.get('v14');
  off.lastUpdate = now - 47 * 60 * 1000; off.ignition = false; off.speed = 0;
  record(off, off.lastUpdate);
  for (const v of vehicles.values()) if (v.speed > OVERSPEED) addAlert(v, 'overspeed', `Overspeed ${Math.round(v.speed)} km/h (limit ${OVERSPEED})`, 'danger', now - 60000);
  addAlert(off, 'offline', 'Device stopped reporting', 'danger', off.lastUpdate + OFFLINE_AFTER);
})();

setInterval(() => {
  const ts = Date.now();
  for (const v of vehicles.values()) step(v, TICK_MS / 1000 * SIM_SPEED, ts);
  broadcast('update', [...vehicles.values()].map(publicView));
}, TICK_MS);

// ---------- HTTP ----------
function broadcast(event, data) {
  const msg = `event: ${event}\ndata: ${JSON.stringify(data)}\n\n`;
  for (const res of clients) res.write(msg);
}
function json(res, code, data) {
  res.writeHead(code, { 'Content-Type': 'application/json', 'Cache-Control': 'no-store' });
  res.end(JSON.stringify(data));
}
function readBody(req) {
  return new Promise((resolve, reject) => {
    let b = ''; req.on('data', c => { b += c; if (b.length > 1e6) req.destroy(); });
    req.on('end', () => { try { resolve(JSON.parse(b || '{}')); } catch (e) { reject(e); } });
  });
}
const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.svg': 'image/svg+xml', '.png': 'image/png', '.ico': 'image/x-icon' };

const server = http.createServer(async (req, res) => {
  const url = new URL(req.url, 'http://x');
  const p = url.pathname;

  if (p === '/api/stream') {
    res.writeHead(200, { 'Content-Type': 'text/event-stream', 'Cache-Control': 'no-cache', Connection: 'keep-alive' });
    res.write(`event: snapshot\ndata: ${JSON.stringify({ vehicles: [...vehicles.values()].map(publicView), geofences: GEOFENCES, alerts: alerts.slice(0, 100) })}\n\n`);
    clients.add(res);
    const ka = setInterval(() => res.write(': ping\n\n'), 20000);
    req.on('close', () => { clients.delete(res); clearInterval(ka); });
    return;
  }
  if (p === '/api/vehicles' && req.method === 'GET') return json(res, 200, [...vehicles.values()].map(publicView));
  let m;
  if ((m = p.match(/^\/api\/vehicles\/([\w-]+)$/))) {
    const v = vehicles.get(m[1]); return v ? json(res, 200, publicView(v)) : json(res, 404, { error: 'not found' });
  }
  if ((m = p.match(/^\/api\/vehicles\/([\w-]+)\/history$/))) {
    const h = history.get(m[1]); if (!h) return json(res, 404, { error: 'not found' });
    const from = +url.searchParams.get('from') || 0, to = +url.searchParams.get('to') || Infinity;
    return json(res, 200, h.filter(x => x.ts >= from && x.ts <= to));
  }
  if (p === '/api/geofences') return json(res, 200, GEOFENCES);
  if (p === '/api/alerts') return json(res, 200, alerts.slice(0, +url.searchParams.get('limit') || 100));
  if (p === '/api/summary') {
    const list = [...vehicles.values()].map(publicView), c = s => list.filter(v => v.status === s).length;
    return json(res, 200, { total: list.length, moving: c('moving'), idle: c('idle'), stopped: c('stopped'), offline: c('offline'),
      distanceTodayKm: round(list.reduce((s, v) => s + v.distanceToday, 0), 1) });
  }

  // Ingest endpoint for real GPS trackers / gateways
  if (p === '/api/telemetry' && req.method === 'POST') {
    if (INGEST_KEY && req.headers['x-api-key'] !== INGEST_KEY) return json(res, 401, { error: 'bad api key' });
    let body; try { body = await readBody(req); } catch { return json(res, 400, { error: 'invalid JSON' }); }
    const items = Array.isArray(body) ? body : [body];
    for (const t of items) {
      if (!t.id || typeof t.lat !== 'number' || typeof t.lng !== 'number') return json(res, 400, { error: 'id, lat, lng required' });
      let v = vehicles.get(t.id);
      if (!v) {
        v = { id: t.id, plate: t.plate || t.id, type: t.type || 'Vehicle', group: t.group || 'Unassigned', driver: t.driver || '—', route: '—',
          speed: 0, heading: 0, ignition: true, fuel: 0, odometer: 0, engineHours: 0, distanceToday: 0, tripsToday: 0, battery: 0, temp: 0, insideFences: new Set() };
        vehicles.set(t.id, v); history.set(t.id, []);
      }
      if (v.lat && v.source === 'device') { const d = dist([v.lat, v.lng], [t.lat, t.lng]); v.distanceToday += d; v.odometer += d / 1000; }
      v.source = 'device';
      Object.assign(v, { lat: t.lat, lng: t.lng, speed: t.speed ?? v.speed, heading: t.heading ?? v.heading, ignition: t.ignition ?? v.ignition,
        fuel: t.fuel ?? v.fuel, lastUpdate: t.ts || Date.now() });
      checkFences(v, v.lastUpdate, false);
      if (v.speed > OVERSPEED) addAlert(v, 'overspeed', `Overspeed ${Math.round(v.speed)} km/h (limit ${OVERSPEED})`, 'danger');
      record(v, v.lastUpdate);
    }
    broadcast('update', [...vehicles.values()].map(publicView));
    return json(res, 202, { accepted: items.length });
  }

  // static files
  const file = path.join(__dirname, 'public', p === '/' ? 'index.html' : p);
  if (!file.startsWith(path.join(__dirname, 'public'))) return json(res, 403, { error: 'forbidden' });
  fs.readFile(file, (err, data) => {
    if (err) return json(res, 404, { error: 'not found' });
    res.writeHead(200, { 'Content-Type': MIME[path.extname(file)] || 'application/octet-stream' });
    res.end(data);
  });
});

server.listen(PORT, () => console.log(`Fleet telematics running at http://localhost:${PORT}`));
