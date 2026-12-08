// Home page: interactive fuel monitoring demo (24 h replay) and savings calculator.
{
  const $ = id => document.getElementById(id);
  const fmt = n => Math.round(n).toLocaleString('en-KE');
  const hhmm = m => m >= 1440 ? '24:00' : `${String(Math.floor(m / 60)).padStart(2, '0')}:${String(Math.floor(m % 60)).padStart(2, '0')}`;
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;

  // phases: [fromMin, toMin, litres per hour, km/h]; events: [minute, kind, litres, place]
  const SCENARIOS = {
    prime: { name: 'Prime mover', cap: 600, start: 520, kind: 'vehicle',
      phases: [[0, 130, 38, 70], [300, 400, 40, 65], [405, 720, 38, 68], [720, 780, 3, 0], [780, 1000, 38, 70], [1015, 1200, 38, 70]],
      events: [[134, 'drain', -42, 'Athi River'], [402, 'refuel', 190, 'Mlolongo'], [730, 'idle', 0, 'Mtito Andei'], [1005, 'refuel', 240, 'Voi']] },
    truck: { name: 'Truck', cap: 300, start: 210, kind: 'vehicle',
      phases: [[415, 720, 16, 30], [720, 760, 2.5, 0], [780, 1080, 16, 30]],
      events: [[375, 'refuel', 80, 'Ngong Rd'], [725, 'idle', 0, 'Westlands'], [1330, 'drain', -25, 'Industrial Area']] },
    reefer: { name: 'Reefer genset', cap: 200, start: 150, kind: 'genset',
      phases: [[0, 1440, 2.2, 0]],
      events: [[600, 'refuel', 40, 'Nakuru'], [930, 'drain', -30, 'Eldoret']] },
    tank: { name: 'Diesel tank', cap: 10000, start: 6200, kind: 'tank',
      phases: [[420, 1080, 220, 0]],
      events: [[540, 'refuel', 3000, 'Supplier delivery'], [1380, 'drain', -150, 'Yard tank, after hours']] },
  };

  function simulate(sc) {
    const n = 1441, lv = new Float32Array(n), dist = new Float32Array(n), used = new Float32Array(n), run = new Float32Array(n),
      loss = new Float32Array(n), added = new Float32Array(n);
    const ev = new Map(sc.events.map(e => [e[0], e]));
    let l = sc.start, d = 0, u = 0, r = 0, lo = 0, ad = 0;
    lv[0] = l;
    for (let m = 0; m < 1440; m++) {
      const ph = sc.phases.find(p => m >= p[0] && m < p[1]);
      if (ph) {
        const jitter = 0.85 + 0.3 * Math.abs(Math.sin(m * 12.9898) * 43758.5453 % 1);
        const c = ph[2] / 60 * jitter; l -= c; u += c; d += ph[3] / 60; r += 1 / 60;
      }
      const e = ev.get(m);
      if (e && e[2] < 0) { l += e[2]; lo -= e[2]; }
      if (e && e[2] > 0) { l += e[2]; ad += e[2]; }
      l = Math.max(0, Math.min(sc.cap, l));
      lv[m + 1] = l; dist[m + 1] = d; used[m + 1] = u; run[m + 1] = r; loss[m + 1] = lo; added[m + 1] = ad;
    }
    return { lv, dist, used, run, loss, added };
  }

  function stats(sc, s, m) {
    const i = Math.floor(m), L = v => fmt(v) + ' L';
    if (sc.kind === 'vehicle') return [
      ['Distance', fmt(s.dist[i]) + ' km'], ['Fuel used', L(s.used[i])],
      ['Consumption', s.used[i] > 1 ? (s.dist[i] / s.used[i]).toFixed(2) + ' km/L' : '–'], ['Theft caught', L(s.loss[i])]];
    if (sc.kind === 'genset') return [
      ['Running', s.run[i].toFixed(1) + ' h'], ['Fuel used', L(s.used[i])],
      ['Burn rate', s.run[i] > 0.5 ? (s.used[i] / s.run[i]).toFixed(1) + ' L/h' : '–'], ['Theft caught', L(s.loss[i])]];
    return [['Dispensed', L(s.used[i])], ['Delivered', L(s.added[i])], ['Unaccounted', L(s.loss[i])], ['Capacity', L(sc.cap)]];
  }

  function alertText(sc, e) {
    const [m, kind, litres, place] = e;
    if (kind === 'refuel') return [kind, `${sc.kind === 'tank' ? 'Delivery' : 'Refuel'} +${fmt(litres)} L`, `${place} · ${hhmm(m)}`];
    if (kind === 'drain') return [kind, `${sc.kind === 'tank' ? 'Unaccounted drop' : 'Fuel drain'} −${fmt(-litres)} L`, `${place} · ${hhmm(m)}`];
    return [kind, 'Extended idling', `${place} · ${hhmm(m)}`];
  }

  const fm = $('fm');
  if (fm) {
    const W = 560, H = 150, top = 8, bot = 8;
    const chart = $('fmChart'), tip = $('fmTip'), alerts = $('fmAlerts');
    let sc, sim, cur = 0, t0 = 0, raf = 0, shown = 0;
    const x = m => m / 1440 * W;
    const y = (l) => top + (1 - l / sc.cap) * (H - top - bot);

    function draw(m) {
      cur = m;
      const pts = [];
      const keys = new Set(sc.events.flatMap(e => [e[0], e[0] + 1]));
      for (let i = 0; i <= m; i++) if (i % 4 === 0 || keys.has(i) || i === Math.floor(m)) pts.push(i);
      const line = pts.map((i, k) => `${k ? 'L' : 'M'}${x(i).toFixed(1)},${y(sim.lv[i]).toFixed(1)}`).join('');
      const last = pts.at(-1) ?? 0;
      const marks = sc.events.filter(e => e[0] <= m).map(e => {
        const c = e[1] === 'refuel' ? '#16a34a' : e[1] === 'drain' ? '#f59e0b' : '#0b5a75';
        return `<circle cx="${x(e[0] + 1).toFixed(1)}" cy="${y(sim.lv[e[0] + 1]).toFixed(1)}" r="5.5" fill="${c}" stroke="#fff" stroke-width="2.5" vector-effect="non-scaling-stroke"/>`;
      }).join('');
      chart.innerHTML = `
        ${[0.25, 0.5, 0.75].map(f => `<line x1="0" x2="${W}" y1="${y(sc.cap * f)}" y2="${y(sc.cap * f)}" stroke="#e7eef1" vector-effect="non-scaling-stroke"/>`).join('')}
        <path d="${line}L${x(last)},${H}L0,${H}Z" fill="rgba(11,90,117,.12)"/>
        <path d="${line}" fill="none" stroke="#0b5a75" stroke-width="2.5" stroke-linejoin="round" vector-effect="non-scaling-stroke"/>
        ${marks}
        <line id="fmCur" x1="0" x2="0" y1="0" y2="${H}" stroke="#0d1f27" stroke-width="1" vector-effect="non-scaling-stroke" visibility="hidden"/>`;
      const l = sim.lv[Math.floor(m)], pct = l / sc.cap;
      const fill = $('fmFill'), top0 = +fill.dataset.top, full = +fill.dataset.h, h = full * pct;
      fill.setAttribute('y', top0 + full - h); fill.setAttribute('height', h);
      fill.setAttribute('fill', pct < 0.15 ? '#ef4444' : '#ffae00');
      $('fmL').textContent = fmt(l) + ' L';
      $('fmP').textContent = Math.round(pct * 100) + '% full';
      $('fmClock').textContent = hhmm(m);
      $('fmStats').innerHTML = stats(sc, sim, m).map(([k, v]) => `<div><dt>${k}</dt><dd>${v}</dd></div>`).join('');
      const passed = sc.events.filter(e => e[0] <= m);
      if (passed.length !== shown) {
        shown = passed.length;
        // newest first, but always keep the latest fuel drain in view
        const list = passed.slice().reverse().slice(0, 3);
        const drain = passed.slice().reverse().find(e => e[1] === 'drain');
        if (drain && !list.includes(drain)) list[2] = drain;
        alerts.innerHTML = passed.length ? list.map((e, i) => {
          const [kind, title, sub] = alertText(sc, e);
          return `<li class="${kind}${i === 0 && !reduce ? ' new' : ''}"><b>${title}</b><span>${sub}</span></li>`;
        }).join('') : '<li class="none"><span>Alerts appear here as they happen</span></li>';
      }
    }

    function play() {
      cancelAnimationFrame(raf);
      shown = -1;
      if (reduce) return draw(1440);
      const DUR = 11000;
      t0 = performance.now();
      const tick = now => { const m = Math.min(1440, (now - t0) / DUR * 1440); draw(m); if (m < 1440) raf = requestAnimationFrame(tick); };
      raf = requestAnimationFrame(tick);
    }

    function load(k) {
      sc = SCENARIOS[k]; sim = simulate(sc);
      $('fmName').textContent = `${sc.name} · ${fmt(sc.cap)} L ${sc.kind === 'tank' ? 'storage' : 'tank'}`;
      for (const b of fm.querySelectorAll('.fm-tabs button')) b.setAttribute('aria-pressed', b.dataset.k === k);
      play();
    }

    function scrub(m) {
      m = Math.max(0, Math.min(Math.floor(cur), Math.round(m)));
      const c = $('fmCur'); if (!c) return;
      c.setAttribute('x1', x(m)); c.setAttribute('x2', x(m)); c.setAttribute('visibility', 'visible');
      tip.hidden = false;
      tip.textContent = `${hhmm(m)} · ${fmt(sim.lv[m])} L`;
      tip.style.left = Math.min(88, Math.max(12, m / 1440 * 100)) + '%';
      scrub.m = m;
    }
    function unscrub() { tip.hidden = true; const c = $('fmCur'); if (c) c.setAttribute('visibility', 'hidden'); }

    fm.querySelector('.fm-tabs').addEventListener('click', e => { const b = e.target.closest('button'); if (b) load(b.dataset.k); });
    $('fmReplay').addEventListener('click', play);
    chart.addEventListener('pointermove', e => { const r = chart.getBoundingClientRect(); scrub((e.clientX - r.left) / r.width * 1440); });
    chart.addEventListener('pointerdown', e => { const r = chart.getBoundingClientRect(); scrub((e.clientX - r.left) / r.width * 1440); });
    chart.addEventListener('pointerleave', unscrub);
    chart.setAttribute('tabindex', '0');
    chart.addEventListener('keydown', e => {
      if (e.key !== 'ArrowLeft' && e.key !== 'ArrowRight') return;
      e.preventDefault(); scrub((scrub.m ?? cur) + (e.key === 'ArrowRight' ? 30 : -30));
    });
    chart.addEventListener('blur', unscrub);
    load('prime');
  }

  // savings calculator
  const veh = $('cVeh'), spend = $('cSpend');
  if (veh && spend) {
    const kes = n => 'KES ' + fmt(n);
    const upd = () => {
      const v = +veh.value, s = +spend.value, month = v * s * 0.1;
      $('cVehO').textContent = v; $('cSpendO').textContent = kes(s);
      $('cMonth').textContent = kes(month); $('cYear').textContent = kes(month * 12) + ' a year';
      for (const r of [veh, spend]) r.style.setProperty('--p', ((r.value - r.min) / (r.max - r.min) * 100) + '%');
    };
    veh.addEventListener('input', upd); spend.addEventListener('input', upd); upd();
  }
}
