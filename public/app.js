{
const $ = s => document.querySelector(s);
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const STATUS = ['moving', 'idle', 'stopped', 'offline'];
const LABEL = { moving: 'Moving', idle: 'Idle', stopped: 'Stopped', offline: 'Offline' };
const TRAIL_MIN = 30;

const S = {
  vehicles: new Map(), markers: new Map(), trails: new Map(), fences: [], alerts: [],
  status: '', q: '', group: '', sort: 'plate', sel: null, follow: false,
  unread: 0, alertFilter: '', pb: null,
};
const store = {
  get(k, d) { try { return JSON.parse(localStorage.getItem('fp.' + k)) ?? d; } catch { return d; } },
  set(k, v) { try { localStorage.setItem('fp.' + k, JSON.stringify(v)); } catch {} },
};

// ---------- time helpers ----------
const ago = ts => {
  const s = Math.max(0, (Date.now() - ts) / 1000);
  if (s < 60) return Math.round(s) + 's ago';
  if (s < 3600) return Math.round(s / 60) + 'm ago';
  if (s < 86400) return Math.round(s / 3600) + 'h ago';
  return Math.round(s / 86400) + 'd ago';
};
const hhmm = ts => new Date(ts).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' });
const compass = h => ['N', 'NE', 'E', 'SE', 'S', 'SW', 'W', 'NW'][Math.round(h / 45) % 8];

// ---------- map ----------
const TILES = {
  streets: ['https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', '&copy; OpenStreetMap contributors'],
  satellite: ['https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}', 'Tiles &copy; Esri'],
  light: ['https://{s}.basemaps.cartocdn.com/light_all/{z}/{x}/{y}{r}.png', '&copy; OpenStreetMap &copy; CARTO'],
  dark: ['https://{s}.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}{r}.png', '&copy; OpenStreetMap &copy; CARTO'],
};
const map = L.map('map', { zoomControl: false, preferCanvas: false }).setView([-1.29, 36.84], 11);
L.control.zoom({ position: 'bottomright' }).addTo(map);
L.control.scale({ position: 'bottomright' }).addTo(map);
let base;
function setBase(k) {
  if (base) map.removeLayer(base);
  base = L.tileLayer(TILES[k][0], { attribution: TILES[k][1], maxZoom: 19 }).addTo(map);
  $('#layerSel').value = k; store.set('layer', k);
}
setBase(store.get('layer', 'streets'));
const fenceLayer = L.layerGroup().addTo(map);
const trailLayer = L.layerGroup().addTo(map);
const pbLayer = L.layerGroup().addTo(map);

const ICON = `<svg viewBox="0 0 30 30"><g class="arrow"><circle cx="15" cy="15" r="13" fill="#fff"/><path d="M15 4 L23 23 L15 19 L7 23 Z" fill="currentColor"/></g>
<g class="disc"><circle cx="15" cy="15" r="11" fill="#fff"/><circle cx="15" cy="15" r="8" fill="currentColor"/></g></svg>`;

function makeMarker(v) {
  const icon = L.divIcon({ className: '', iconSize: [30, 30], iconAnchor: [15, 15],
    html: `<div class="vm-wrap"><div class="vm"><div class="rot">${ICON}</div></div><div class="vlabel"></div></div>` });
  const m = L.marker([v.lat, v.lng], { icon, riseOnHover: true }).addTo(map);
  m.on('click', () => select(v.id, true));
  m.bindTooltip('', { direction: 'top', offset: [0, -16] });
  S.markers.set(v.id, m);
  return m;
}
function styleMarker(v) {
  const m = S.markers.get(v.id) || makeMarker(v);
  const el = m.getElement(); if (!el) return;
  const vm = el.querySelector('.vm');
  vm.className = 'vm ' + v.status + (S.sel === v.id ? ' sel' : '');
  el.querySelector('.rot').style.transform = `rotate(${v.status === 'moving' ? v.heading : 0}deg)`;
  el.querySelector('.vlabel').textContent = v.plate;
  m.setTooltipContent(`<b>${esc(v.plate)}</b> · ${esc(v.driver)}<br>${LABEL[v.status]} · ${v.speed} km/h`);
  m.setZIndexOffset(S.sel === v.id ? 1000 : 0);
  m.getElement().style.display = visible(v) ? '' : 'none';
}
// smooth movement between updates
function tween(m, to, ms = 1800) {
  const from = m.getLatLng(), t0 = performance.now();
  if (m._raf) cancelAnimationFrame(m._raf);
  if (from.distanceTo(to) > 5000 || matchMedia('(prefers-reduced-motion: reduce)').matches) return m.setLatLng(to);
  const f = now => {
    const k = Math.min(1, (now - t0) / ms);
    m.setLatLng([from.lat + (to[0] - from.lat) * k, from.lng + (to[1] - from.lng) * k]);
    if (k < 1) m._raf = requestAnimationFrame(f);
  };
  m._raf = requestAnimationFrame(f);
}

function drawFences() {
  fenceLayer.clearLayers();
  for (const g of S.fences) {
    L.circle([g.lat, g.lng], { radius: g.radius, color: g.color, weight: 2, fillOpacity: .08, dashArray: '6 4' })
      .bindTooltip(esc(g.name), { className: 'gf', direction: 'center', permanent: false }).addTo(fenceLayer);
  }
}

// keep map sized when side panels open/close
new ResizeObserver(() => map.invalidateSize()).observe(document.querySelector('.mapwrap'));

// ---------- filtering & list ----------
function visible(v) {
  if (S.status && v.status !== S.status) return false;
  if (S.group && v.group !== S.group) return false;
  if (S.q) {
    const q = S.q.toLowerCase();
    if (![v.plate, v.driver, v.group, v.type, v.route].some(x => String(x).toLowerCase().includes(q))) return false;
  }
  return true;
}
function counts() {
  const c = { all: S.vehicles.size, moving: 0, idle: 0, stopped: 0, offline: 0 };
  for (const v of S.vehicles.values()) c[v.status]++;
  return c;
}
function renderChrome() {
  const c = counts();
  const km = [...S.vehicles.values()].reduce((s, v) => s + v.distanceToday, 0);
  $('#kpis').innerHTML = `<div class="kpi"><b>${c.all}</b><span>Vehicles</span></div>` +
    STATUS.map(s => `<button class="kpi" data-status="${s}"><b><i class="dot ${s}"></i>${c[s]}</b><span>${LABEL[s]}</span></button>`).join('') +
    `<div class="kpi"><b>${km.toFixed(0)} km</b><span>Distance today</span></div>`;
  $('#chips').innerHTML = `<button class="chip ${S.status ? '' : 'on'}" data-status="">All <b>${c.all}</b></button>` +
    STATUS.map(s => `<button class="chip ${S.status === s ? 'on' : ''}" data-status="${s}"><i class="dot ${s}"></i>${LABEL[s]} <b>${c[s]}</b></button>`).join('');
}
function renderList() {
  const order = { moving: 0, idle: 1, stopped: 2, offline: 3 };
  const list = [...S.vehicles.values()].filter(visible).sort((a, b) =>
    S.sort === 'speed' ? b.speed - a.speed : S.sort === 'updated' ? b.lastUpdate - a.lastUpdate :
    S.sort === 'status' ? order[a.status] - order[b.status] || a.plate.localeCompare(b.plate) : a.plate.localeCompare(b.plate));
  $('#vlist').innerHTML = list.length ? list.map(v => `
    <li class="vitem ${S.sel === v.id ? 'sel' : ''}" data-id="${esc(v.id)}">
      <i class="dot ${v.status}"></i>
      <span class="plate">${esc(v.plate)}</span><span class="spd">${v.speed} km/h</span>
      <span class="meta">${esc(v.driver)} · ${esc(v.type)} · ${LABEL[v.status]}</span><span class="ago">${ago(v.lastUpdate)}</span>
    </li>`).join('') : `<li class="empty">No vehicles match these filters.</li>`;
}
function groups() {
  const g = [...new Set([...S.vehicles.values()].map(v => v.group))].sort();
  const sel = $('#groupSel'), cur = sel.value;
  sel.innerHTML = `<option value="">All groups</option>` + g.map(x => `<option>${esc(x)}</option>`).join('');
  sel.value = cur;
}

// ---------- detail panel ----------
function select(id, pan) {
  if (S.pb && S.pb.id !== id) stopPlayback();
  S.sel = id; const v = S.vehicles.get(id);
  if (!v) return;
  $('#alertsPanel').hidden = true;
  if (pan) map.setView([v.lat, v.lng], Math.max(map.getZoom(), 14));
  renderDetail(true); renderList(); S.vehicles.forEach(styleMarker);
  $('#side').classList.remove('open');
}
function closeDetail() {
  stopPlayback(); S.sel = null; S.follow = false;
  $('#detail').hidden = true; renderList(); S.vehicles.forEach(styleMarker);
}
function renderDetail(full) {
  const v = S.vehicles.get(S.sel), d = $('#detail');
  if (!v) return;
  if (full) {
    d.hidden = false;
    d.innerHTML = `
      <div class="panel-head"><div><h2>${esc(v.plate)}</h2><div class="sub">${esc(v.type)} · ${esc(v.group)}</div></div>
        <button class="icon-btn" data-close="detail" aria-label="Close">✕</button></div>
      <div class="sec" id="dLive"></div>
      <div class="sec"><div class="actions">
        <button class="btn" id="followBtn">Follow</button>
        <button class="btn" id="zoomBtn">Zoom to</button>
        <button class="btn" id="copyBtn">Copy location</button></div></div>
      <div class="sec" id="dInfo"></div>
      <div class="sec"><h3>Trip playback</h3>
        <div class="pb">
          <div class="ctrl"><select id="pbRange"><option value="1">Last 1 hour</option><option value="2">Last 2 hours</option><option value="3" selected>Last 3 hours</option></select>
          <button class="btn primary" id="pbLoad">Load route</button></div>
          <div id="pbBody"></div>
        </div></div>`;
  }
  $('#followBtn').classList.toggle('on', S.follow);
  const fuelColor = v.fuel < 15 ? 'var(--stopped)' : v.fuel < 30 ? 'var(--idle)' : 'var(--moving)';
  const fences = v.geofences.map(id => S.fences.find(g => g.id === id)?.name).filter(Boolean);
  $('#dLive').innerHTML = `
    <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:12px">
      <div class="speedo"><b>${v.speed}</b><span>km/h ${v.status === 'moving' ? compass(v.heading) : ''}</span></div>
      <span class="pill ${v.status}">${LABEL[v.status]}</span></div>
    <div class="stats">
      <div class="stat"><span>Fuel</span>${v.fuel == null ? '<b>—</b><div class="bar"></div>' : `<b>${v.fuel.toFixed(0)}%</b><div class="bar"><i style="width:${v.fuel}%;background:${fuelColor}"></i></div>`}</div>
      <div class="stat"><span>Ignition</span><b>${v.ignition ? 'On' : 'Off'}</b></div>
      <div class="stat"><span>Distance today</span><b>${v.distanceToday.toFixed(1)} km</b></div>
      <div class="stat"><span>Trips today</span><b>${v.tripsToday}</b></div>
      <div class="stat"><span>Odometer</span><b>${v.odometer.toLocaleString()} km</b></div>
      <div class="stat"><span>Engine hours</span><b>${Math.round(v.engineHours).toLocaleString()} h</b></div>
    </div>`;
  $('#dInfo').innerHTML = `<h3>Details</h3><dl class="kv">
    <dt>Driver</dt><dd>${esc(v.driver)}</dd>
    <dt>Route</dt><dd>${esc(v.route)}</dd>
    <dt>Position</dt><dd>${v.lat.toFixed(5)}, ${v.lng.toFixed(5)}</dd>
    <dt>Heading</dt><dd>${v.heading}° ${compass(v.heading)}</dd>
    <dt>Vehicle battery</dt><dd>${v.battery ? v.battery + ' V' : '—'}</dd>
    <dt>Engine temp</dt><dd>${v.temp ? v.temp + ' °C' : '—'}</dd>
    <dt>Geofence</dt><dd>${fences.length ? esc(fences.join(', ')) : 'None'}</dd>
    <dt>Data source</dt><dd>${v.source === 'device' ? esc(v.model || 'GPS device') : 'Simulator'}</dd>
    ${v.imei ? `<dt>IMEI</dt><dd>${esc(v.imei)}</dd>` : ''}
    ${v.sats != null ? `<dt>GPS satellites</dt><dd>${esc(v.sats)}</dd>` : ''}
    ${v.gsm != null ? `<dt>GSM signal</dt><dd>${esc(v.gsm)} / 5</dd>` : ''}
    ${v.backupBattery != null ? `<dt>Tracker battery</dt><dd>${esc(v.backupBattery)} V</dd>` : ''}
    <dt>Last update</dt><dd>${hhmm(v.lastUpdate)} (${ago(v.lastUpdate)})</dd></dl>`;
}

// ---------- playback ----------
async function loadPlayback() {
  const id = S.sel, hrs = +$('#pbRange').value;
  stopPlayback();
  const r = await fetch(`/api/vehicles/${encodeURIComponent(id)}/history?from=${Date.now() - hrs * 3600e3}`);
  const pts = await r.json();
  if (pts.length < 2) { $('#pbBody').innerHTML = `<p class="info">No movement recorded in this period.</p>`; return; }
  const ll = pts.map(p => [p.lat, p.lng]);
  const full = L.polyline(ll, { color: '#94a3b8', weight: 4, opacity: .8 }).addTo(pbLayer);
  const done = L.polyline([], { color: '#1d6ff2', weight: 5 }).addTo(pbLayer);
  L.circleMarker(ll[0], { radius: 6, color: '#fff', weight: 2, fillColor: '#16a34a', fillOpacity: 1 }).bindTooltip('Start ' + hhmm(pts[0].ts)).addTo(pbLayer);
  L.circleMarker(ll.at(-1), { radius: 6, color: '#fff', weight: 2, fillColor: '#dc2626', fillOpacity: 1 }).bindTooltip('End ' + hhmm(pts.at(-1).ts)).addTo(pbLayer);
  // stops: ignition off segments
  pts.forEach((p, i) => { if (!p.ignition && (i === 0 || pts[i - 1].ignition))
    L.circleMarker([p.lat, p.lng], { radius: 5, color: '#fff', weight: 2, fillColor: '#f59e0b', fillOpacity: 1 }).bindTooltip('Stop at ' + hhmm(p.ts)).addTo(pbLayer); });
  const cursor = L.circleMarker(ll[0], { radius: 9, color: '#fff', weight: 3, fillColor: '#1d6ff2', fillOpacity: 1 }).addTo(pbLayer);
  map.fitBounds(full.getBounds(), { padding: [40, 40] });
  let km = 0; for (let i = 1; i < ll.length; i++) km += map.distance(ll[i - 1], ll[i]) / 1000;
  const maxSpd = Math.max(...pts.map(p => p.speed));
  const avg = pts.filter(p => p.speed > 3).reduce((s, p, _, a) => s + p.speed / a.length, 0);
  S.pb = { id, pts, ll, done, cursor, i: 0, timer: null };
  S.follow = false;
  $('#pbBody').innerHTML = `
    <div class="stats"><div class="stat"><span>Distance</span><b>${km.toFixed(1)} km</b></div>
      <div class="stat"><span>Max / avg speed</span><b>${maxSpd} / ${avg.toFixed(0)}</b></div></div>
    <svg class="spark" id="spark" preserveAspectRatio="none"></svg>
    <input type="range" id="pbSlider" min="0" max="${pts.length - 1}" value="0" aria-label="Playback position">
    <div class="ctrl"><button class="btn primary" id="pbPlay">Play</button>
      <select id="pbSpeed"><option value="1">1×</option><option value="4" selected>4×</option><option value="16">16×</option></select>
      <button class="btn" id="pbClear">Clear</button></div>
    <div class="info" id="pbInfo"></div>`;
  drawSpark(); seek(0);
}
function drawSpark() {
  const s = $('#spark'), pts = S.pb.pts, W = s.clientWidth || 330, H = 70, max = Math.max(90, ...pts.map(p => p.speed));
  const x = i => i / (pts.length - 1) * W, y = sp => H - 4 - sp / max * (H - 10);
  const line = pts.map((p, i) => `${i ? 'L' : 'M'}${x(i).toFixed(1)},${y(p.speed).toFixed(1)}`).join('');
  s.setAttribute('viewBox', `0 0 ${W} ${H}`);
  s.innerHTML = `<line x1="0" x2="${W}" y1="${y(80)}" y2="${y(80)}" stroke="#dc2626" stroke-dasharray="4 3" stroke-width="1"/>
    <path d="${line}L${W},${H}L0,${H}Z" fill="#1d6ff2" opacity=".12"/><path d="${line}" fill="none" stroke="#1d6ff2" stroke-width="1.5"/>
    <line id="sparkCur" x1="0" x2="0" y1="0" y2="${H}" stroke="#0f172a" stroke-width="1"/>
    <text x="4" y="${y(80) - 3}" font-size="10" fill="#dc2626">80 km/h</text>`;
}
function seek(i) {
  const pb = S.pb; if (!pb) return;
  pb.i = i; const p = pb.pts[i];
  pb.cursor.setLatLng(pb.ll[i]); pb.done.setLatLngs(pb.ll.slice(0, i + 1));
  $('#pbSlider').value = i;
  const c = $('#sparkCur'); if (c) { const W = $('#spark').clientWidth || 330; const X = i / (pb.pts.length - 1) * W; c.setAttribute('x1', X); c.setAttribute('x2', X); }
  $('#pbInfo').textContent = `${new Date(p.ts).toLocaleString()} · ${p.speed} km/h · ignition ${p.ignition ? 'on' : 'off'}`;
  if (!map.getBounds().pad(-0.1).contains(pb.ll[i])) map.panTo(pb.ll[i]);
}
function togglePlay() {
  const pb = S.pb; if (!pb) return;
  if (pb.timer) { clearInterval(pb.timer); pb.timer = null; $('#pbPlay').textContent = 'Play'; return; }
  if (pb.i >= pb.pts.length - 1) seek(0);
  $('#pbPlay').textContent = 'Pause';
  pb.timer = setInterval(() => {
    const step = +$('#pbSpeed').value;
    const n = Math.min(pb.pts.length - 1, pb.i + step);
    seek(n);
    if (n >= pb.pts.length - 1) togglePlay();
  }, 120);
}
function stopPlayback() {
  if (S.pb?.timer) clearInterval(S.pb.timer);
  S.pb = null; pbLayer.clearLayers();
  const b = $('#pbBody'); if (b) b.innerHTML = '';
}

// ---------- trails ----------
async function loadTrails() {
  trailLayer.clearLayers(); S.trails.clear();
  if (!$('#tTrails').checked) return;
  const from = Date.now() - TRAIL_MIN * 60e3;
  await Promise.all([...S.vehicles.keys()].map(async id => {
    const pts = await (await fetch(`/api/vehicles/${encodeURIComponent(id)}/history?from=${from}`)).json();
    S.trails.set(id, L.polyline(pts.map(p => [p.lat, p.lng]), { color: '#1d6ff2', weight: 3, opacity: .55 }).addTo(trailLayer));
  }));
}
function extendTrail(v) {
  const t = S.trails.get(v.id); if (!t) return;
  const ll = t.getLatLngs(), last = ll.at(-1);
  if (!last || last.lat !== v.lat || last.lng !== v.lng) { ll.push(L.latLng(v.lat, v.lng)); if (ll.length > 600) ll.shift(); t.setLatLngs(ll); }
  t.setStyle({ opacity: visible(v) ? .55 : 0 });
}

// ---------- alerts ----------
const ALERT_ICON = { overspeed: 'SP', geofence: 'GF', idle: 'ID', fuel: 'FU', offline: 'OF' };
function renderAlerts() {
  const f = S.alertFilter, list = S.alerts.filter(a => !f || a.level === f).slice(0, 150);
  const c = l => S.alerts.filter(a => a.level === l).length;
  $('#alertChips').innerHTML = [['', 'All', S.alerts.length], ['danger', 'Critical', c('danger')], ['warn', 'Warning', c('warn')], ['info', 'Info', c('info')]]
    .map(([k, n, x]) => `<button class="chip ${f === k ? 'on' : ''}" data-alevel="${k}">${n} <b>${x}</b></button>`).join('');
  $('#alist').innerHTML = list.length ? list.map(a => `<li class="aitem" data-id="${esc(a.vehicleId)}">
      <span class="ic ${esc(a.level)}">${ALERT_ICON[a.type] || '!'}</span>
      <span><b>${esc(a.plate)}</b> · ${esc(a.message)}</span><small>${new Date(a.ts).toLocaleString()} (${ago(a.ts)})</small></li>`).join('')
    : `<li class="empty">No alerts.</li>`;
  const b = $('#alertCount'); b.hidden = !S.unread; b.textContent = S.unread > 99 ? '99+' : S.unread;
}
function toast(msg) {
  const t = document.createElement('div'); t.className = 'toast'; t.textContent = msg;
  document.body.appendChild(t); setTimeout(() => t.remove(), 4000);
}

// ---------- live stream ----------
function applyVehicles(list, animate) {
  for (const v of list) {
    const had = S.vehicles.get(v.id);
    S.vehicles.set(v.id, v);
    const m = S.markers.get(v.id) || makeMarker(v);
    if (had && animate) tween(m, [v.lat, v.lng]); else m.setLatLng([v.lat, v.lng]);
    styleMarker(v); extendTrail(v);
  }
  if (S.follow && S.sel) { const v = S.vehicles.get(S.sel); map.panTo([v.lat, v.lng], { animate: true }); }
  renderChrome(); renderList();
  if (S.sel && !$('#detail').hidden) renderDetail(false);
}
function connect() {
  const es = new EventSource('/api/stream');
  es.addEventListener('snapshot', e => {
    const d = JSON.parse(e.data);
    S.fences = d.geofences; S.alerts = d.alerts; drawFences();
    const first = !S.vehicles.size;
    applyVehicles(d.vehicles, false); groups();
    if (first && d.vehicles.length) map.fitBounds(L.latLngBounds(d.vehicles.map(v => [v.lat, v.lng])), { padding: [40, 40], maxZoom: 14 });
    renderAlerts(); loadTrails();
  });
  es.addEventListener('update', e => { const d = JSON.parse(e.data); const n = S.vehicles.size; applyVehicles(d, true); if (S.vehicles.size !== n) groups(); });
  es.addEventListener('alert', e => {
    const a = JSON.parse(e.data); S.alerts.unshift(a); if (S.alerts.length > 300) S.alerts.pop();
    S.unread++; renderAlerts();
    if (a.level === 'danger') toast(`${a.plate}: ${a.message}`);
  });
  es.onopen = () => { $('#live').className = 'live on'; $('#live').lastChild.textContent = 'Live'; };
  es.onerror = () => { $('#live').className = 'live'; $('#live').lastChild.textContent = 'Reconnecting…'; };
}

// ---------- events ----------
document.addEventListener('click', e => {
  const t = e.target.closest('[data-status],[data-id],[data-close],[data-alevel]');
  if (!t) return;
  if (t.dataset.close) { t.dataset.close === 'detail' ? closeDetail() : ($('#' + t.dataset.close).hidden = true); return; }
  if ('alevel' in t.dataset) { S.alertFilter = t.dataset.alevel; renderAlerts(); return; }
  if ('status' in t.dataset) { S.status = S.status === t.dataset.status ? '' : t.dataset.status; store.set('status', S.status); refresh(); return; }
  if (t.dataset.id) select(t.dataset.id, true);
});
document.addEventListener('click', async e => {
  const id = e.target.id;
  if (id === 'followBtn') { S.follow = !S.follow; if (S.follow) stopPlayback(); renderDetail(false); }
  if (id === 'zoomBtn') { const v = S.vehicles.get(S.sel); map.setView([v.lat, v.lng], 16); }
  if (id === 'copyBtn') { const v = S.vehicles.get(S.sel);
    try { await navigator.clipboard.writeText(`${v.lat}, ${v.lng}`); toast('Coordinates copied'); } catch { toast(`${v.lat}, ${v.lng}`); } }
  if (id === 'pbLoad') loadPlayback();
  if (id === 'pbPlay') togglePlay();
  if (id === 'pbClear') stopPlayback();
});
document.addEventListener('input', e => { if (e.target.id === 'pbSlider') seek(+e.target.value); });
function refresh() { renderChrome(); renderList(); S.vehicles.forEach(v => { styleMarker(v); extendTrail(v); }); }
$('#search').addEventListener('input', e => { S.q = e.target.value.trim(); refresh(); });
$('#groupSel').addEventListener('change', e => { S.group = e.target.value; refresh(); });
$('#sortSel').addEventListener('change', e => { S.sort = e.target.value; store.set('sort', S.sort); renderList(); });
$('#layerSel').addEventListener('change', e => setBase(e.target.value));
$('#tLabels').addEventListener('change', e => { $('#map').classList.toggle('nolabels', !e.target.checked); store.set('labels', e.target.checked); });
$('#tFences').addEventListener('change', e => e.target.checked ? fenceLayer.addTo(map) : map.removeLayer(fenceLayer));
$('#tTrails').addEventListener('change', loadTrails);
$('#fitBtn').addEventListener('click', () => {
  const pts = [...S.vehicles.values()].filter(visible).map(v => [v.lat, v.lng]);
  if (pts.length) map.fitBounds(L.latLngBounds(pts), { padding: [40, 40], maxZoom: 15 });
});
$('#alertBtn').addEventListener('click', () => { const p = $('#alertsPanel'); p.hidden = !p.hidden; S.unread = 0; renderAlerts(); });
$('#toggleSide').addEventListener('click', () => $('#side').classList.toggle('open'));
map.on('dragstart', () => { if (S.follow) { S.follow = false; if (S.sel) renderDetail(false); } });
document.addEventListener('keydown', e => {
  if (e.key === 'Escape') { if (!$('#alertsPanel').hidden) $('#alertsPanel').hidden = true; else if (S.sel) closeDetail(); }
  if (e.key === '/' && document.activeElement.tagName !== 'INPUT') { e.preventDefault(); $('#search').focus(); }
});

// restore preferences
S.status = store.get('status', ''); S.sort = store.get('sort', 'plate'); $('#sortSel').value = S.sort;
if (!store.get('labels', true)) { $('#tLabels').checked = false; $('#map').classList.add('nolabels'); }
setInterval(() => { renderList(); if (S.sel && !$('#detail').hidden) renderDetail(false); }, 15000);
connect();
}
