// flespi connector: polls the flespi REST API for device messages and converts them to telemetry points.
// Only outbound HTTPS is needed, so it works from a PC behind a home/office router.
// Docs: https://flespi.com/kb  (Authorization header: "FlespiToken <token>")

const num = v => (typeof v === 'number' && Number.isFinite(v) ? v : undefined);
const first = (m, keys) => { for (const k of keys) if (num(m[k]) !== undefined) return m[k]; };

// flespi message (standard parameter names) -> our telemetry object
function mapMessage(m, dev = {}) {
  const ident = String(m.ident ?? dev.ident ?? '').trim();
  const id = /^[\w-]{1,64}$/.test(ident) ? ident : 'flespi-' + (m['device.id'] ?? dev.id);
  const valid = m['position.valid'] !== false;
  const ign = m['engine.ignition.status'];
  return {
    id, imei: ident || undefined, ts: Math.round((num(m.timestamp) ?? Date.now() / 1000) * 1000),
    plate: dev.name || m['device.name'], model: 'via flespi',
    lat: valid ? num(m['position.latitude']) : undefined,
    lng: valid ? num(m['position.longitude']) : undefined,
    speed: num(m['position.speed']), heading: num(m['position.direction']), sats: num(m['position.satellites']),
    ignition: typeof ign === 'boolean' ? ign : undefined,
    externalVoltage: num(m['external.powersource.voltage']), batteryVoltage: num(m['battery.voltage']),
    odometerKm: num(m['vehicle.mileage']), gsmSignal: num(m['gsm.signal.level']),
    fuel: first(m, ['can.fuel.level', 'fuel.level', 'obd.fuel.level']),
    coolantTemp: first(m, ['can.engine.coolant.temperature', 'engine.coolant.temperature', 'obd.engine.coolant.temperature']),
  };
}

function startFlespi({ token, baseUrl = 'https://flespi.io', selector = 'all', pollSeconds = 10, backfillHours = 3, onMessages, log = console.log }) {
  const devices = new Map();                 // flespi device id -> { id, name, ident }
  const lastTs = new Map();                  // device id -> newest message timestamp (s)
  const seen = new Map();                    // "dev:ts" -> ts, to drop duplicates from overlapping polls
  const OVERLAP = 600;                       // re-read the last 10 min to catch late (buffered) messages
  let failures = 0;

  async function api(path, data) {
    const url = new URL(baseUrl.replace(/\/$/, '') + path);
    if (data) url.searchParams.set('data', JSON.stringify(data));
    const r = await fetch(url, { headers: { Authorization: 'FlespiToken ' + token } });
    const body = await r.json().catch(() => ({}));
    if (!r.ok) throw new Error(`HTTP ${r.status} ${(body.errors || []).map(e => e.reason).join('; ') || r.statusText}`);
    return body.result || [];
  }

  async function loadDevices() {
    const list = await api(`/gw/devices/${selector}`, null);
    for (const d of list) devices.set(d.id, { id: d.id, name: d.name, ident: d.configuration?.ident });
    return list.length;
  }

  async function pollDevice(dev, from) {
    const out = [];
    for (let page = 0; page < 20; page++) {   // page through large backlogs
      const msgs = await api(`/gw/devices/${dev.id}/messages`, { from: Math.floor(from), count: 1000 });
      for (const m of msgs) {
        const key = dev.id + ':' + m.timestamp;
        if (seen.has(key)) continue;
        seen.set(key, m.timestamp);
        out.push(mapMessage(m, dev));
        if (m.timestamp > (lastTs.get(dev.id) || 0)) lastTs.set(dev.id, m.timestamp);
      }
      if (msgs.length < 1000) break;
      from = msgs.at(-1).timestamp;
    }
    return out;
  }

  async function poll(initial) {
    const now = Date.now() / 1000;
    const batch = [];
    for (const dev of devices.values()) {
      const from = lastTs.has(dev.id) ? lastTs.get(dev.id) - OVERLAP : now - backfillHours * 3600;
      try { batch.push(...await pollDevice(dev, from)); }
      catch (e) { log(`[flespi] device ${dev.id} (${dev.name}): ${e.message}`); }
    }
    for (const [k, ts] of seen) if (ts < now - 2 * 3600 - OVERLAP) seen.delete(k);
    if (batch.length) {
      batch.sort((a, b) => a.ts - b.ts);
      onMessages(batch);
      if (initial) log(`[flespi] loaded ${batch.length} message(s) from the last ${backfillHours} h`);
    }
  }

  let tick = 0;
  async function loop(initial) {
    try {
      if (initial || tick++ % Math.max(1, Math.round(300 / pollSeconds)) === 0) {
        const n = await loadDevices();
        if (initial) log(`[flespi] connected: ${n} device(s): ${[...devices.values()].map(d => `${d.name || d.id} (${d.ident || 'no ident'})`).join(', ') || 'none'}`);
      }
      await poll(initial);
      if (failures) log('[flespi] connection restored');
      failures = 0;
    } catch (e) {
      failures++;
      if (failures === 1 || failures % 30 === 0) log(`[flespi] ${e.message}${/401|403/.test(e.message) ? ' (check the token)' : ''}; retrying`);
    }
    setTimeout(() => loop(initial && failures > 0), pollSeconds * 1000);
  }
  loop(true);
}

module.exports = { startFlespi, mapMessage };
