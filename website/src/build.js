// Builds the Crowntrack website into ../ (static HTML, upload the website/ folder to any host).
// Run: node website/src/build.js
const fs = require('fs');
const path = require('path');
const OUT = path.join(__dirname, '..');

const CO = {
  name: 'Crowntrack Limited', phone: '+254 733 656622', tel: '+254733656622', email: 'info@crowntrack.co.ke',
  address: '5th Floor, Avalon Building, Ngong Rd, Nairobi, Kenya', hours: 'Mon – Fri, 7:00am – 6:00pm',
  url: 'https://crowntrack.co.ke',
};

// ---------- icons (24px, stroke) ----------
const P = {
  fuel: '<path d="M4 21V5a2 2 0 0 1 2-2h7a2 2 0 0 1 2 2v16M3 21h13M6 8h7"/><path d="M15 9h2a2 2 0 0 1 2 2v6a1.5 1.5 0 0 0 3 0V8l-3-3"/>',
  pin: '<path d="M12 21s-7-6.2-7-11.5a7 7 0 0 1 14 0C19 14.8 12 21 12 21Z"/><circle cx="12" cy="9.5" r="2.5"/>',
  box: '<path d="M21 8 12 3 3 8v8l9 5 9-5V8Z"/><path d="m3 8 9 5 9-5M12 13v8"/>',
  temp: '<path d="M14 14.8V5a2 2 0 0 0-4 0v9.8a4 4 0 1 0 4 0Z"/><path d="M12 17.5v-6"/><path d="M18 5h2M18 9h2"/>',
  cam: '<rect x="2" y="6" width="14" height="12" rx="2"/><path d="m16 10 6-3v10l-6-3"/>',
  driver: '<circle cx="12" cy="8" r="4"/><path d="M4 21a8 8 0 0 1 16 0"/>',
  server: '<rect x="3" y="3" width="18" height="7" rx="2"/><rect x="3" y="14" width="18" height="7" rx="2"/><path d="M7 6.5h.01M7 17.5h.01"/>',
  bell: '<path d="M6 8a6 6 0 0 1 12 0c0 7 3 8 3 8H3s3-1 3-8"/><path d="M10 20a2 2 0 0 0 4 0"/>',
  chart: '<path d="M3 3v18h18"/><path d="m7 15 4-4 3 3 5-6"/>',
  phone: '<rect x="6" y="2" width="12" height="20" rx="2.5"/><path d="M11 18h2"/>',
  globe: '<circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3a14 14 0 0 1 0 18M12 3a14 14 0 0 0 0 18"/>',
  shield: '<path d="M12 3 4 6v6c0 5 3.5 8 8 9 4.5-1 8-4 8-9V6l-8-3Z"/><path d="m9 12 2 2 4-4"/>',
  coin: '<circle cx="12" cy="12" r="9"/><path d="M15 9.5c-.5-1-1.6-1.5-3-1.5-1.7 0-3 .9-3 2s1.3 1.7 3 2 3 .9 3 2-1.3 2-3 2c-1.4 0-2.5-.5-3-1.5M12 6v2M12 16v2"/>',
  layers: '<path d="m12 3 9 5-9 5-9-5 9-5Z"/><path d="m3 13 9 5 9-5"/>',
  lock: '<rect x="4" y="11" width="16" height="10" rx="2"/><path d="M8 11V7a4 4 0 0 1 8 0v4"/>',
  route: '<circle cx="6" cy="19" r="2"/><circle cx="18" cy="5" r="2"/><path d="M8 19h8a3.5 3.5 0 0 0 0-7H8a3.5 3.5 0 0 1 0-7h8"/>',
  call: '<path d="M5 4h4l2 5-2.5 1.5a11 11 0 0 0 5 5L15 13l5 2v4a2 2 0 0 1-2 2A16 16 0 0 1 3 6a2 2 0 0 1 2-2"/>',
  mail: '<rect x="3" y="5" width="18" height="14" rx="2"/><path d="m3 7 9 6 9-6"/>',
  clock: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',
  wrench: '<path d="M14.7 6.3a4 4 0 0 0-5.4 5.2L3 17.8V21h3.2l6.3-6.3a4 4 0 0 0 5.2-5.4l-2.6 2.6-2.4-.4-.4-2.4 2.6-2.6Z"/>',
};
const icon = (k, cls = '') => `<svg class="${cls}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${P[k]}</svg>`;

// ---------- services ----------
const SERVICES = [
  {
    slug: 'fuel-monitoring', name: 'Fuel Monitoring', icon: 'fuel',
    short: 'Real-time fuel levels, refuel and drain alerts, and kilometres per litre (km/L) for every trip.',
    title: 'Stop paying for fuel you never used',
    lead: 'Fuel sensors and a GPS unit on every tank show you each refuel, every drain and the true consumption of every trip, in real time.',
    body: [
      ['p', 'Fuel is usually the second-largest running cost of a fleet, often up to 40% of total operating cost. Yet many fleet managers still work it out with pen and paper: distance covered divided by an expected consumption rate. That leaves room for siphoning, skimming and over-consumption that drivers can explain away.'],
      ['p', 'Our Fuel Monitoring System records fuel data automatically. It combines a GPS tracking unit with fuel level sensors, or reads fuel data from the vehicle CANBus, so you can see how much fuel is in each tank, where and when it was filled, and where it went.'],
      ['h2', 'What the system tells you'],
      ['p', 'You get real-time insight into fuel usage and driving behaviour, plus reminders when maintenance is due. You are alerted whenever a vehicle has a fuel siphoning, fuel skimming or fuel filling event, with the location, time and volume.'],
      ['h2', 'Built for every kind of tank'],
      ['p', 'The sensor setup depends on the unit we are fitting: prime movers, trucks, reefer gensets, trailer tanks and stationary diesel tanks.'],
    ],
    benefitsTitle: 'Key benefits',
    benefits: [
      ['Track fuel consumption', 'See the consumption of the whole fleet or vehicle by vehicle, in real time, from any device. Data is available per trip.'],
      ['Eliminate fuel loss', 'Skimming and direct siphoning are flagged with fuel drain and over-consumption alerts, which ends that culture.'],
      ['Consumption targets', 'Set fuel-economy targets per vehicle or for the whole fleet, and classify them by trip tonnage.'],
      ['Track driver behaviour', 'Idling, harsh braking, speeding and rapid acceleration all waste fuel. Minimise them and your fuel bills come down.'],
      ['Ensure compliance', 'Every fuelling event is recorded with time, volume and location, so you know fuel was bought at the right stations.'],
      ['Mileage vs idling consumption', 'See per-trip consumption and idling consumption separately. Extended idling costs 1–4 litres per hour.'],
    ],
  },
  {
    slug: 'gps-tracking', name: 'GPS Tracking', icon: 'pin',
    short: 'Live location, trip history and geofences for car owners, fleets, asset financiers and lenders.',
    title: 'Know where every vehicle is, right now',
    lead: 'Reliable GPS tracking for individual car owners, fleet owners, asset lending companies and financial institutions, including banks and microfinance.',
    body: [
      ['p', 'A GPS tracking device fitted to a vehicle receives signals from more than 30 satellites in orbit and records its exact position at regular intervals. That location, with speed and status, is sent to our platform so you can follow it live on the web or on your phone.'],
      ['h2', 'How fleets use it'],
      ['ol', [
        '<b>Business data.</b> Owners and fleet managers see where vehicles and drivers are at any moment, where they have been during the day, and the mileage covered.',
        '<b>Vehicle recovery.</b> If a tracked vehicle is stolen, its location can be reported to the authorities so it is recovered faster. The engine can also be immobilised remotely.',
      ]],
    ],
    benefitsTitle: 'GPS tracking benefits for fleets',
    benefits: [
      ['Location monitoring', 'Real-time location of vehicles, equipment and high-value items helps recover assets that are lost or stolen.'],
      ['Better customer service', 'With live fleet status you can give customers accurate arrival times.'],
      ['Optimised routing', 'Location data shows traffic and road conditions, so drivers can be dispatched on more efficient routes.'],
      ['Cargo security', 'Replay routes to spot unauthorised trips, and get geofence alerts when a vehicle leaves an area.'],
      ['Driving behaviour', 'With an engine data connection, managers are alerted to habits drivers can be coached on.'],
      ['Productivity', 'Usage patterns and idle time reveal bottlenecks, including time spent loading and offloading.'],
    ],
  },
  {
    slug: 'asset-tracking', name: 'Asset Tracking', icon: 'box',
    short: 'Wireless battery trackers for trailers, containers, machinery and other high-value equipment.',
    title: 'Keep track of assets that don’t have an engine',
    lead: 'Battery-powered asset trackers need no wiring. They report their location at set intervals and raise an alarm if they are detached or moved.',
    body: [
      ['p', 'Asset trackers are used on trailers, containers, machinery, equipment, computers and other valuable items. They come with a built-in battery and report to the server over the mobile network at set intervals. A detach alarm tells you if a device is removed or moved from its position.'],
      ['p', 'Knowing the exact location of every piece of equipment helps you use it better, allocate resources well and cut losses and waste. That matters most for manufacturers, warehouses and large infrastructure projects.'],
      ['p', 'Whatever your asset-tracking challenge, we can provide the right features for it.'],
    ],
    benefitsTitle: 'Features of our asset tracking system',
    benefits: [
      ['Location tracking', 'Always know where your assets are within the supply chain or fleet.'],
      ['Smart alerts', 'Movement, impact, temperature, tamper and low-battery alerts, with thresholds you can configure.'],
      ['Long battery life', 'Up to 3 years of battery life when the tracker runs on a reporting schedule.'],
      ['Equipment tracking', 'Real-time tracking of all your equipment, with clear reports of the data.'],
      ['Inventory planning', 'See where you need more assets and where you can scale down.'],
      ['Accountability', 'Keep tabs on assets as they change hands and locations.'],
    ],
  },
  {
    slug: 'cold-chain', name: 'Cold Chain Monitoring', icon: 'temp',
    short: 'Live temperature monitoring and alarms for pharmaceuticals, food and other perishable loads.',
    title: 'Keep perishable cargo in range, all the way',
    lead: 'Temperature sensors in the truck or cold room report continuously, so you can act before a temperature excursion spoils the load.',
    body: [
      ['p', 'Cold chain monitoring uses connected sensors to watch temperature-sensitive products in transit and storage, such as pharmaceuticals, biologics, food and beverages. Without monitoring, poor conditions on the road or in storage can damage their quality.'],
      ['p', 'With real-time data you and your transport partners can:'],
      ['ol', [
        'Detect temperature problems quickly and limit the damage, by troubleshooting, rerouting the load to a refrigerated warehouse or sending a crew to repair the equipment.',
        'Track all cold chain products on one platform, and get alerts when temperatures leave the safe range so you can act before products spoil.',
        'Improve maintenance, compliance and reporting by combining sensor data with your supply chain and regulatory systems.',
      ]],
    ],
    benefitsTitle: 'Features of our cold chain monitoring',
    benefits: [
      ['Real-time temperature', 'Sensors at critical points in the truck report every variation promptly, to keep products within range.'],
      ['Alarms and alerts', 'Configurable alarms notify the right people by email or mobile when temperatures go out of range.'],
      ['Remote monitoring', 'Watch the cold chain from anywhere, with fewer physical checks and faster responses.'],
      ['Scalable', 'Add more sensors and monitoring points as your cold chain grows.'],
      ['Proof of delivery', 'Include temperature data in proof-of-delivery documents to win business and build trust.'],
      ['Reports and analytics', 'Automatic reports reveal temperature trends over time and guide new measures.'],
    ],
  },
  {
    slug: 'video-telematics', name: 'Video Telematics', icon: 'cam',
    short: 'Dashcams combined with tracking data, to coach drivers and resolve incidents with evidence.',
    title: 'See what happened on the road, not just where',
    lead: 'Video telematics combines HD dashcam footage with tracking data, so you can understand driver behaviour and resolve incidents with evidence.',
    body: [
      ['p', 'Onboard cameras and sensors capture the vehicle’s location, speed, acceleration and braking, and record video of the road ahead and, where needed, the cab. Fleet managers see both together on one web platform.'],
      ['h2', 'How it works'],
      ['ol', [
        '<b>Onboard cameras</b> record the road ahead and, optionally, the inside of the vehicle. The footage is used for driver coaching, incident investigation and spotting risks.',
        '<b>Telematics devices</b> collect GPS location, speed, acceleration, braking and other driving data.',
        '<b>Cloud analytics</b> process the data to detect risky behaviour and turn it into insights for fleet managers and safety teams.',
      ]],
    ],
    benefitsTitle: 'Benefits of video telematics',
    benefits: [
      ['Safer drivers', 'Drivers become more aware of and accountable for their actions, which leads to safer driving.'],
      ['Incident evidence', 'Footage helps insurers assess incidents, determine fault and settle claims faster.'],
      ['Driver retention', 'Recognition and rewards based on transparent video data help you keep good drivers.'],
      ['Digital coaching', 'Video makes coaching programmes transparent, so drivers and managers can trust them.'],
      ['Real-time safety', 'Live streaming helps correct risky driving as it happens.'],
      ['Efficiency', 'See your whole fleet in real time from a single screen.'],
    ],
  },
  {
    slug: 'driver-management', name: 'Driver Management', icon: 'driver',
    short: 'Driver ID, remote immobilisation and fatigue detection: know who is driving every vehicle.',
    title: 'Know who is driving every vehicle',
    lead: 'Driver ID lets only identified, authorised drivers use your vehicles, and links every trip to the person behind the wheel.',
    body: [
      ['p', 'Wireless Driver ID key fobs connect to the vehicle tracking unit over Bluetooth, with no extra wiring. Together with accessories such as immobilisers, the system shows which driver is driving which vehicle at any time, and can stop a vehicle from being used by the wrong person.'],
      ['p', 'You can monitor each driver’s driving style, automate timesheets and gain clear insight into vehicle activity.'],
      ['h2', 'How Driver ID works'],
      ['ol', [
        'Each driver gets a Bluetooth (BLE) key fob.',
        'The tracking platform identifies the driver assigned to that fob when the vehicle starts.',
        'You dispatch drivers and vehicles based on accurate information.',
      ]],
    ],
    benefitsTitle: 'Benefits of a driver management system',
    benefits: [
      ['Driver identification', 'Identify who is driving any vehicle at any time, using Driver ID readers, RFID, BLE or video.'],
      ['Remote immobilisation', 'Block the engine remotely in case of a wrong driver ID, misconduct or going off route.'],
      ['Better security', 'Assign vehicles to specific drivers and eliminate “ghost worker” situations.'],
      ['Fatigue detection', 'Video telematics detects signs of fatigue such as eyelid movement and yawning.'],
      ['Route and mileage', 'Know the exact mileage of each trip, for accurate allowance calculations.'],
      ['Timesheets', 'Drivers’ working hours are recorded automatically.'],
    ],
  },
];

const PRODUCTS = [
  ['Escort TD 150', 'TD-150.jpg', 'Fuel level sensor'],
  ['Escort TD 150 BLE', 'TD-150_BLE.jpg', 'Wireless fuel level sensor'],
  ['Escort TD BLE', 'TD-BLE.jpg', 'Wireless fuel level sensor'],
  ['Teltonika FMB920', 'fmb920.png', 'GPS tracker'],
  ['Teltonika FMB125', 'fmb125.png', 'GPS tracker'],
  ['Teltonika FMB140', 'fmb140.png', 'GPS tracker'],
  ['Protrack VT05', 'VT05.jpg', 'GPS tracker'],
  ['Protrack VT08', 'VT08S.png', 'GPS tracker'],
  ['Uniguard UM666A', 'uniguard.jpeg', 'Fleet accessory'],
  ['Buzzers', 'buzzer.png', 'Accessory'],
];

const CLIENTS = [
  ['Approved Logistics Ltd', 'Long haul transport'], ['Lastel Investments Ltd', 'Long haul transport'],
  ['Masai Carriers Ltd', 'Long haul transport'], ['Wavestan Investments Ltd', 'Long haul transport'],
  ['Bubbles Logistics Ltd', 'Long haul transport'], ['OYA Microcredit Ltd', 'SME microfinance'],
];

const FAQ = [
  ['How does fuel monitoring actually save fuel?', 'Fuel is mostly lost through siphoning, skimming and bad driving habits. A fuel monitoring system identifies these violations on every trip. That gives fleet owners at least 10% fuel savings per trip.'],
  ['Can I access the system from home?', 'Yes. It is web based, so you can use it on anything connected to the internet: PC, laptop or phone. The mobile app is available on Android, Huawei and iOS.'],
  ['How can you help reduce my fleet maintenance costs?', 'The fleet management system keeps your fleet administration and vehicle maintenance records, and shows maintenance costs per vehicle, with reminders when service is due.'],
  ['How long does installation take?', 'About 90 minutes for a standard fuel system installation. Additional accessories take more time.'],
  ['Does it work on cross-border trips?', 'Yes. We guarantee global coverage for all units on cross-border movements.'],
];

const STATS = [['5+', 'Years of experience'], ['8+', 'Service centres'], ['3k+', 'Units tracked'], ['5+', 'Products']];

// ---------- helpers ----------
const SERVICE_OPTS = [...SERVICES.map(s => s.name), 'GPS Device Hosting', 'Other'];

function head(title, desc, file) {
  return `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${title}</title>
<meta name="description" content="${desc}">
<link rel="canonical" href="${CO.url}/${file === 'index.html' ? '' : file}">
<meta property="og:title" content="${title}">
<meta property="og:description" content="${desc}">
<meta property="og:type" content="website">
<meta property="og:image" content="${CO.url}/assets/img/logo.png">
<meta name="theme-color" content="#00455e">
<link rel="icon" href="assets/img/favicon.svg" type="image/svg+xml">
<link rel="preconnect" href="https://fonts.googleapis.com">
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Manrope:wght@400;600;700;800&display=swap">
<link rel="stylesheet" href="assets/site.css">
</head>
<body>`;
}

function header(file) {
  const cur = f => (f === file ? ' aria-current="page"' : '');
  const svcCur = SERVICES.some(s => s.slug + '.html' === file);
  return `
<div class="util"><div class="wrap">
  <span>${CO.hours}</span>
  <span class="hide-sm">${CO.address}</span>
  <a href="mailto:${CO.email}">${CO.email}</a>
  <a href="tel:${CO.tel}">${CO.phone}</a>
</div></div>
<header class="hdr"><div class="wrap">
  <a class="logo" href="index.html"><img src="assets/img/logo.png" alt="Crowntrack – visibility on the move" width="400" height="120"></a>
  <button class="menu-btn" aria-label="Menu" aria-expanded="false" aria-controls="nav"><span></span></button>
  <nav class="nav" id="nav" aria-label="Main">
    <a href="index.html"${cur('index.html')}>Home</a>
    <div class="dd">
      <button type="button" aria-expanded="false"${svcCur ? ' style="color:var(--teal-3)"' : ''}>Services</button>
      <div class="ddm">
        ${SERVICES.map(s => `<a href="${s.slug}.html"${cur(s.slug + '.html')}>${s.name}<small>${s.short.split(/[,.:]/)[0]}</small></a>`).join('\n        ')}
      </div>
    </div>
    <a href="shop.html"${cur('shop.html')}>Shop</a>
    <a href="about.html"${cur('about.html')}>About</a>
    <a href="contact.html"${cur('contact.html')}>Contact</a>
    <a class="btn amber" href="contact.html#quote">Request a quote</a>
  </nav>
</div></header>
<main>`;
}

function footer(extra = '') {
  return `</main>
<footer class="ftr">
  <div class="wrap">
    <div>
      <a class="logo-w" href="index.html"><img src="assets/img/logo.png" alt="Crowntrack" width="400" height="120"></a>
      <p>Crowntrack Limited is a fleet management solutions provider based in Kenya, specialising in fuel monitoring, tracking, IoT, video and security systems.</p>
    </div>
    <div><h4>Services</h4><ul>${SERVICES.map(s => `<li><a href="${s.slug}.html">${s.name}</a></li>`).join('')}</ul></div>
    <div><h4>Company</h4><ul>
      <li><a href="about.html">About us</a></li><li><a href="shop.html">Shop</a></li>
      <li><a href="contact.html">Contact</a></li><li><a href="privacy-policy.html">Privacy policy</a></li></ul></div>
    <div><h4>Talk to us</h4><ul>
      <li><a href="tel:${CO.tel}">${CO.phone}</a></li><li><a href="mailto:${CO.email}">${CO.email}</a></li>
      <li>${CO.address}</li><li>${CO.hours}</li></ul></div>
  </div>
  <div class="base"><div class="wrap"><span>© <span id="year">2025</span> Crowntrack Limited. All rights reserved.</span><span>…visibility on the move</span></div></div>
</footer>
<script src="assets/site.js" defer></script>${extra}
</body>
</html>
`;
}

const ctaBand = (h = 'Try it on your fleet before you pay anything.') => `
<section class="ctaband"><div class="wrap">
  <h2>${h}</h2>
  <div class="actions"><a class="btn dark" href="contact.html#quote">Book a free demo</a><a class="btn line" href="tel:${CO.tel}">Call ${CO.phone}</a></div>
</div></section>`;

function quoteForm(service = '') {
  return `<form class="qf" id="quote-form">
    <h3>Request a quote</h3>
    <div class="field"><label for="q-name">Your name</label><input id="q-name" name="name" autocomplete="name" required></div>
    <div class="field"><label for="q-company">Company</label><input id="q-company" name="company" autocomplete="organization"></div>
    <div class="field"><label for="q-phone">Phone</label><input id="q-phone" name="phone" type="tel" autocomplete="tel" required></div>
    <div class="field"><label for="q-email">Email</label><input id="q-email" name="email" type="email" autocomplete="email"></div>
    <div class="field"><label for="q-service">Service</label><select id="q-service" name="service">${SERVICE_OPTS.map(o => `<option${o === service ? ' selected' : ''}>${o}</option>`).join('')}</select></div>
    <div class="field"><label for="q-fleet">Fleet size</label><select id="q-fleet" name="fleet"><option>1–5 vehicles</option><option>6–20 vehicles</option><option>21–50 vehicles</option><option>51–200 vehicles</option><option>200+ vehicles</option></select></div>
    <div class="field full"><label for="q-msg">What do you need?</label><textarea id="q-msg" name="message" placeholder="Vehicle types, routes, what you want to control…"></textarea></div>
    <button class="btn amber" type="submit">Send request</button>
    <p class="form-msg" role="status"></p>
    <p class="form-note">Sending opens your email app with the request filled in. Prefer to talk? Call ${CO.phone}.</p>
  </form>`;
}

function contactList() {
  return `<ul class="contact-list">
    <li><span class="ic">${icon('call')}</span><div><small>Call us</small><a href="tel:${CO.tel}">${CO.phone}</a></div></li>
    <li><span class="ic">${icon('mail')}</span><div><small>Email</small><a href="mailto:${CO.email}">${CO.email}</a></div></li>
    <li><span class="ic">${icon('pin')}</span><div><small>Office</small><span>${CO.address}</span></div></li>
    <li><span class="ic">${icon('clock')}</span><div><small>Hours</small><span>${CO.hours}</span></div></li>
  </ul>`;
}

// Hero picture: an illustrated fleet dashboard (map + fuel level trace + alert)
const DASH = `<svg viewBox="0 0 600 480" role="img" aria-label="Illustration of the Crowntrack dashboard: a live map of trucks and a fuel level chart showing a refuel and a fuel drain alert">
  <defs>
    <clipPath id="mapclip"><rect x="16" y="52" width="568" height="250" rx="10"/></clipPath>
    <linearGradient id="fuelfill" x1="0" x2="0" y1="0" y2="1"><stop offset="0" stop-color="#0b5a75" stop-opacity=".28"/><stop offset="1" stop-color="#0b5a75" stop-opacity="0"/></linearGradient>
    <g id="truck"><circle r="13" fill="#fff"/><circle r="10" fill="#00455e"/><path d="M0-6 5 5 0 2-5 5Z" fill="#fff"/></g>
  </defs>
  <rect width="600" height="480" rx="18" fill="#f4f8f9"/>
  <rect width="600" height="40" rx="18" fill="#003749"/><rect y="22" width="600" height="18" fill="#003749"/>
  <circle cx="26" cy="20" r="5" fill="#ff6b57"/><circle cx="44" cy="20" r="5" fill="#ffae00"/><circle cx="62" cy="20" r="5" fill="#3ccf7a"/>
  <text x="84" y="25" fill="#cfe3e9" font-size="13" font-weight="700">Live fleet · 24 vehicles</text>
  <circle cx="534" cy="20" r="4" fill="#3ccf7a"/><text x="544" y="25" fill="#cfe3e9" font-size="12">Live</text>
  <g clip-path="url(#mapclip)">
    <rect x="16" y="52" width="568" height="250" fill="#dfeaee"/>
    <path d="M60 52c40 60 30 120 90 150s150 10 210 60 140 40 240 20" fill="none" stroke="#c9dbe1" stroke-width="40" opacity=".55"/>
    <g fill="none" stroke="#fff" stroke-linecap="round">
      <path d="M16 250C120 230 180 170 300 160S470 110 584 70" stroke-width="10"/>
      <path d="M120 52c10 70 40 120 60 250" stroke-width="7"/>
      <path d="M16 120c90 10 170 40 250 30s160-40 318 20" stroke-width="6"/>
      <path d="M380 302c-10-60 20-120 60-160s80-60 90-90" stroke-width="6"/>
      <path d="M230 302c20-50 70-80 130-90" stroke-width="4"/>
    </g>
    <path d="M16 250C120 230 180 170 300 160S470 110 584 70" fill="none" stroke="#ffae00" stroke-width="4" stroke-dasharray="10 7" stroke-linecap="round"/>
    <use href="#truck" transform="translate(190 196) rotate(55)"/>
    <use href="#truck" transform="translate(128 112) rotate(165)"/>
    <use href="#truck" transform="translate(452 140) rotate(30)"/>
    <use href="#truck" transform="translate(300 226) rotate(-60)"/>
    <circle cx="372" cy="146" r="22" fill="#ffae00" opacity=".35" class="pulse"/>
    <circle cx="372" cy="146" r="13" fill="#fff"/><circle cx="372" cy="146" r="10" fill="#ffae00"/>
    <path d="M372 140v7M372 151v.5" stroke="#1d1500" stroke-width="2.6" stroke-linecap="round"/>
  </g>
  <g transform="translate(34 68)">
    <rect width="214" height="62" rx="10" fill="#fff" stroke="#e3ecef"/>
    <rect x="12" y="13" width="36" height="36" rx="9" fill="#fff4dc"/>
    <path d="M30 22a7 7 0 0 1 7 7c0 7 3 8 3 8H20s3-1 3-8a7 7 0 0 1 7-7Z M27 40a3 3 0 0 0 6 0" fill="none" stroke="#e59a00" stroke-width="2" stroke-linejoin="round"/>
    <text x="58" y="29" font-size="13.5" font-weight="800" fill="#0d1f27">Fuel drain alert</text>
    <text x="58" y="47" font-size="12" fill="#4f6169">Truck 07 · −42 L · 02:14</text>
  </g>
  <g transform="translate(16 318)">
    <rect width="568" height="146" rx="12" fill="#fff" stroke="#e3ecef"/>
    <text x="18" y="28" font-size="13.5" font-weight="800" fill="#0d1f27">Fuel level · Truck 07</text>
    <text x="550" y="28" font-size="12" fill="#4f6169" text-anchor="end">Last 24 h · litres</text>
    <g stroke="#eef3f5"><path d="M18 60h532M18 90h532M18 120h532"/></g>
    <path d="M18 112 L120 104 L190 98 L196 52 L290 58 L360 64 L366 92 L470 99 L550 104 L550 132 L18 132Z" fill="url(#fuelfill)"/>
    <path d="M18 112 L120 104 L190 98 L196 52 L290 58 L360 64 L366 92 L470 99 L550 104" fill="none" stroke="#0b5a75" stroke-width="2.6" stroke-linejoin="round"/>
    <circle cx="196" cy="52" r="5" fill="#3ccf7a" stroke="#fff" stroke-width="2"/>
    <text x="206" y="48" font-size="11.5" font-weight="700" fill="#15803d">Refuel +310 L</text>
    <circle cx="366" cy="92" r="5" fill="#ffae00" stroke="#fff" stroke-width="2"/>
    <text x="376" y="86" font-size="11.5" font-weight="700" fill="#b45309">Drain −42 L</text>
  </g>
</svg>`;

// ---------- pages ----------
const pages = {};

pages['index.html'] = () => head('Crowntrack | Fuel Monitoring & Fleet Tracking in Kenya',
  'Fuel monitoring, GPS tracking, video telematics and driver management for Kenyan fleets. Real-time refuel and drain alerts, trip consumption and live location.', 'index.html')
  + header('index.html') + `
<section class="hero"><div class="wrap">
  <div>
    <span class="kicker">Fuel monitoring system · Kenya</span>
    <h1>Catch every refuel and every <em>drain</em>, as it happens.</h1>
    <p class="lead">Fuel level sensors on every tank alert you to refuels and fuel theft with the location, time and volume, and show kilometres per litre (km/L) for every trip. On the web and on your phone.</p>
    <div class="actions"><a class="btn amber" href="contact.html?service=Fuel%20Monitoring#quote">Book a free demo</a><a class="btn ghost" href="#savings">Estimate your savings</a></div>
    <div class="proof"><div><b>10%+</b><span>Fuel saving per trip, guaranteed</span></div><div><b>~90 min</b><span>Installation per vehicle</span></div><div><b>3k+</b><span>Units tracked</span></div></div>
  </div>
  <div class="fm" id="fm" aria-label="Interactive fuel monitoring demo">
    <div class="fm-top"><b>Fuel monitoring</b><span class="fm-live"><i></i>Demo · 24 h replay</span></div>
    <div class="fm-tabs" role="group" aria-label="Choose what to monitor">
      <button type="button" data-k="prime" aria-pressed="true">Prime mover</button>
      <button type="button" data-k="truck" aria-pressed="false">Truck</button>
      <button type="button" data-k="reefer" aria-pressed="false">Reefer genset</button>
      <button type="button" data-k="tank" aria-pressed="false">Diesel tank</button>
    </div>
    <div class="fm-main">
      <div class="fm-gauge">
        <svg viewBox="0 0 116 72" aria-hidden="true"><defs><clipPath id="fmTank"><rect x="4" y="14" width="108" height="52" rx="3"/></clipPath></defs>
          <rect x="80" y="5" width="18" height="10" rx="1.5" fill="#0b5a75"/><rect x="77" y="3" width="24" height="4" rx="1" fill="#0b5a75"/>
          <rect x="4" y="14" width="108" height="52" fill="#e6eef1" rx="3"/>
          <g clip-path="url(#fmTank)"><rect id="fmFill" x="4" y="40" width="108" height="26" fill="#ffae00" data-top="14" data-h="52"/><rect x="4" y="14" width="108" height="9" fill="#fff" opacity=".22"/></g>
          <g stroke="#0b5a75" stroke-opacity=".55" stroke-width="5"><path d="M30 14v52M86 14v52"/></g>
          <g stroke="#fff" stroke-opacity=".7" stroke-width="1"><path d="M4 27.5h108M4 40.5h108M4 53.5h108" stroke-dasharray="3 5"/></g>
          <rect x="4" y="14" width="108" height="52" rx="3" fill="none" stroke="#0b5a75" stroke-width="3"/>
          <path d="M22 66v4M94 66v4" stroke="#0b5a75" stroke-width="3" stroke-linecap="round"/>
        </svg>
        <div><b id="fmL">0 L</b><span id="fmP">0% full</span><small id="fmName">Prime mover · 600 L tank</small></div>
      </div>
      <dl class="fm-stats" id="fmStats"></dl>
    </div>
    <div class="fm-chart">
      <svg id="fmChart" viewBox="0 0 560 150" preserveAspectRatio="none" role="img" aria-label="Fuel level over 24 hours"></svg>
      <div class="fm-axis"><span>00:00</span><span>06:00</span><span>12:00</span><span>18:00</span><span>24:00</span></div>
      <div class="fm-tip" id="fmTip" hidden></div>
    </div>
    <div class="fm-foot"><span>Time <b id="fmClock">00:00</b></span><button type="button" id="fmReplay">Replay</button></div>
    <ul class="fm-alerts" id="fmAlerts" aria-live="polite"></ul>
  </div>
</div></section>

<section class="band calc-band" id="savings"><div class="wrap calc">
  <div>
    <span class="kicker">Savings calculator</span>
    <h2>How much fuel money is leaking from your fleet?</h2>
    <p class="lead">Move the sliders to match your fleet. We guarantee fleet owners at least a 10% fuel saving per trip by catching siphoning, skimming and wasteful driving.</p>
  </div>
  <div class="calc-box">
    <div class="calc-in">
      <label for="cVeh">Vehicles <output id="cVehO">10</output></label>
      <input type="range" id="cVeh" min="1" max="200" value="10">
      <label for="cSpend">Fuel spend per vehicle, per month <output id="cSpendO">KES 150,000</output></label>
      <input type="range" id="cSpend" min="10000" max="800000" step="5000" value="150000">
    </div>
    <div class="calc-out">
      <span>Saving at 10%</span>
      <b id="cMonth">KES 150,000</b><small>per month</small>
      <strong id="cYear">KES 1,800,000 a year</strong>
      <a class="btn amber" href="contact.html?service=Fuel%20Monitoring#quote">Get my free demo</a>
    </div>
  </div>
  <p class="calc-note">Estimate only, at the guaranteed minimum of 10%. Your actual savings depend on your vehicles and routes.</p>
</div></section>

<section class="band"><div class="wrap">
  <div class="sec-head"><div><span class="kicker">What we do</span><h2>We guarantee real-time fleet visibility to owners &amp; fleet managers.</h2></div></div>
  <div class="grid g4">
    ${[['bell', 'Refuel and theft alerts', 'Instant alerts on every refuel and fuel drain, with location, time and volume.'],
       ['chart', 'Trip consumption', 'Every trip shows fuel consumption in kilometres per litre (km/L), ready for analysis.'],
       ['globe', 'Real-time location', 'Global coverage for every unit, including cross-border movements.'],
       ['phone', 'Web and mobile', 'Use the system on the web or on the mobile app: Android, Huawei and iOS.']]
      .map(([i, t, d]) => `<div class="card"><span class="ic">${icon(i)}</span><h3>${t}</h3><p>${d}</p></div>`).join('')}
  </div>
</div></section>

<section class="band mist"><div class="wrap">
  <div class="sec-head"><div><span class="kicker">Services</span><h2>A complete range of fleet management services</h2>
    <p class="lead">One supplier for the hardware, the installation, the platform and the support.</p></div>
    <a class="btn line" href="contact.html#quote">Get a quote</a></div>
  <div class="grid g3">
    ${SERVICES.map(s => `<a class="card" href="${s.slug}.html"><span class="ic">${icon(s.icon)}</span><h3>${s.name}</h3><p>${s.short}</p><span class="more">Learn more →</span></a>`).join('\n    ')}
  </div>
  <div class="card" style="margin-top:20px;flex-direction:row;flex-wrap:wrap;align-items:center;gap:18px">
    <span class="ic" style="margin:0">${icon('server')}</span>
    <div style="flex:1 1 320px"><h3 style="margin-bottom:4px">GPS device hosting</h3><p>Already have trackers? Our platform supports all major GPS tracking devices on the market. Bring them over and manage everything in one place.</p></div>
    <a class="btn line" href="contact.html?service=GPS%20Device%20Hosting#quote">Ask about hosting</a>
  </div>
</div></section>

<section class="band"><div class="wrap split">
  <div>
    <span class="kicker">Fuel monitoring</span>
    <h2>Fuel is up to 40% of your running cost. Watch every litre.</h2>
    <p class="lead">Fuel is lost through siphoning, skimming and bad driving habits. Our sensors flag every violation, on every trip, so the losses stop.</p>
    <ul class="ticks">
      <li>Alerts on every refuel and drain, with location, time and volume</li>
      <li>Kilometres per litre (km/L) for each trip, and idling consumption separately</li>
      <li>Consumption targets per vehicle or for the whole fleet</li>
      <li>Proof that fuel is bought at the right stations</li>
    </ul>
    <a class="btn amber" href="fuel-monitoring.html">How fuel monitoring works</a>
  </div>
  <div class="fleet-types">
    ${[['Prime movers', 'Long-haul tractor units', 'M4 26h10V10h18l8 10v6h8M4 26v-4M14 26a4 4 0 1 0 8 0M38 26a4 4 0 1 0 8 0'],
       ['Trucks', 'Rigid and distribution trucks', 'M4 8h28v18H4zM32 14h10l8 8v4h-18M10 26a4 4 0 1 0 8 0M38 26a4 4 0 1 0 8 0'],
       ['Reefer gensets', 'Refrigeration units on trailers', 'M6 6h40v20H6zM14 12h8M14 18h8M34 10v12M30 12l8 8M38 12l-8 8'],
       ['Diesel tanks', 'Stationary storage tanks', 'M10 6h32a4 4 0 0 1 4 4v14a4 4 0 0 1-4 4H10a4 4 0 0 1-4-4V10a4 4 0 0 1 4-4ZM6 16h40M14 28v4M38 28v4']]
      .map(([t, d, p]) => `<div class="ft"><svg viewBox="0 0 52 34" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linejoin="round" stroke-linecap="round" aria-hidden="true"><path d="${p}"/></svg><b>${t}</b><span>${d}</span></div>`).join('')}
    <div class="bigstat"><b>10%+</b><p>Fuel saving per trip we guarantee fleet owners, by catching siphoning, skimming and wasteful driving.</p></div>
  </div>
</div></section>

<section class="band teal"><div class="wrap">
  <div class="sec-head"><div><span class="kicker">How it works</span><h2>Three steps to secure your fleet</h2></div></div>
  <div class="steps">
    <div class="step" style="background:var(--teal-2);border-color:rgba(255,255,255,.08)"><h3>Request a quote</h3><p style="color:#a9c7d0">Tell our sales team what you need. We evaluate your fleet and send a quote.</p></div>
    <div class="step" style="background:var(--teal-2);border-color:rgba(255,255,255,.08)"><h3>Free demo</h3><p style="color:#a9c7d0">We show you the system working before you pay anything. Buy with confidence.</p></div>
    <div class="step" style="background:var(--teal-2);border-color:rgba(255,255,255,.08)"><h3>Installation</h3><p style="color:#a9c7d0">Our engineers fit the hardware. A standard fuel system takes about 90 minutes per vehicle.</p></div>
  </div>
  <div style="margin-top:44px">
    <h3 style="margin-bottom:16px">Every system includes</h3>
    <div class="chips">${['Real-time tracking', 'Fleet immobilisation', 'Multiple alerts', 'Reports and dashboards', 'Global coverage', 'Shortest turnaround time'].map(c => `<span class="chip">${c}</span>`).join('')}</div>
  </div>
</div></section>

<section class="band"><div class="wrap">
  <div class="sec-head"><div><span class="kicker">Why Crowntrack</span><h2>Absolute control of your direct fleet running costs</h2></div></div>
  <div class="grid g4">
    ${STATS.map(([n, l]) => `<div class="card"><b style="font-size:44px;line-height:1;color:var(--teal)">${n}</b><p style="margin-top:8px">${l}</p></div>`).join('')}
  </div>
  <div class="grid g3" style="margin-top:20px">
    <div class="card"><span class="ic">${icon('coin')}</span><h3>Cost effective</h3><p>Real value for your money: systems sized to your fleet, with savings you can measure.</p></div>
    <div class="card"><span class="ic">${icon('layers')}</span><h3>End-to-end</h3><p>A one-stop shop: hardware, installation, platform, training and support.</p></div>
    <div class="card"><span class="ic">${icon('shield')}</span><h3>Built on our values</h3><p>Integrity, reliability, accountability, quality service and social responsibility.</p></div>
  </div>
</div></section>

<section class="band mist"><div class="wrap">
  <div class="sec-head"><div><span class="kicker">Clients</span><h2>Trusted by transporters and lenders</h2></div></div>
  <div class="clients">${CLIENTS.map(([n, s]) => `<div class="client"><b>${n}</b><span>${s}</span></div>`).join('')}</div>
</div></section>

<section class="band"><div class="wrap">
  <div class="sec-head"><div><span class="kicker">FAQ</span><h2>Questions fleet owners ask us</h2></div></div>
  <div class="faq">${FAQ.map(([q, a], i) => `<details${i === 0 ? ' open' : ''}><summary>${q}</summary><p>${a}</p></details>`).join('')}</div>
</div></section>

<section class="band teal" id="quote"><div class="wrap quote">
  <div>
    <span class="kicker">Get started</span>
    <h2>Want to try it for free? Talk to us today.</h2>
    <p class="lead">Tell us about your fleet and we’ll arrange a free demo. No payment until you’re confident it works for you.</p>
    ${contactList()}
  </div>
  ${quoteForm()}
</div></section>
` + footer('\n<script src="assets/fuel-hero.js" defer></script>');

for (const s of SERVICES) {
  const file = s.slug + '.html';
  pages[file] = () => head(`${s.name} | Crowntrack Kenya`, s.short, file) + header(file) + `
<section class="phero"><div class="wrap">
  <div>
    <div class="crumbs"><a href="index.html">Home</a> / Services / ${s.name}</div>
    <span class="kicker">${s.name}</span>
    <h1>${s.title}</h1>
    <p class="lead">${s.lead}</p>
  </div>
  <div class="side"><a class="btn amber" href="contact.html?service=${encodeURIComponent(s.name)}#quote">Request a quote</a><a class="btn ghost" href="tel:${CO.tel}">Call ${CO.phone}</a></div>
</div></section>

<section class="band"><div class="wrap layout">
  <article class="prose">
    ${s.body.map(([t, c]) => t === 'ol' ? `<ol>${c.map(li => `<li>${li}</li>`).join('')}</ol>` : `<${t}>${c}</${t}>`).join('\n    ')}
  </article>
  <aside class="aside">
    <div class="box cta"><h3>Free demo</h3><p>See ${s.name.toLowerCase()} working on our platform before you pay anything.</p><a class="btn amber" href="contact.html?service=${encodeURIComponent(s.name)}#quote">Book a demo</a></div>
    <div class="box"><h3>All services</h3><nav aria-label="Services">${SERVICES.map(o => `<a href="${o.slug}.html"${o.slug === s.slug ? ' aria-current="page"' : ''}>${o.name}</a>`).join('')}</nav></div>
  </aside>
</div></section>

<section class="band mist"><div class="wrap">
  <div class="sec-head"><div><span class="kicker">${s.name}</span><h2>${s.benefitsTitle}</h2></div></div>
  <div class="grid g3">${s.benefits.map(([t, d], i) => `<div class="card benefit"><div class="num">${String(i + 1).padStart(2, '0')}</div><h3>${t}</h3><p>${d}</p></div>`).join('')}</div>
</div></section>
${ctaBand()}
` + footer();
}

pages['about.html'] = () => head('About Crowntrack | Fleet Management Solutions, Kenya',
  'Crowntrack Limited is a Nairobi-based fleet management solutions provider specialising in fuel monitoring, tracking, IoT, video and security systems.', 'about.html')
  + header('about.html') + `
<section class="phero"><div class="wrap">
  <div><div class="crumbs"><a href="index.html">Home</a> / About</div><span class="kicker">The company</span>
  <h1>Let go of fleet management chaos.</h1>
  <p class="lead">Crowntrack Limited is a fleet management solutions provider based in Nairobi, Kenya.</p></div>
  <div class="side"><a class="btn amber" href="contact.html#quote">Talk to us</a></div>
</div></section>

<section class="band"><div class="wrap split" style="align-items:start">
  <div class="prose">
    <p>We have a passionate and skilled team of professionals who have excelled in asset management and monitoring, logistics and mobile fleet management.</p>
    <p>We specialise in emerging markets across the entire supply chain, bringing you value and reliability with a wide range of products tailor-made to each customer’s needs.</p>
    <p>Our solutions are based on the latest technologies on the market, and we are pioneers of new products in the East African market. Crowntrack integrates these technologies into turnkey solutions built around each client’s requirements. We specialise in tracking, monitoring, IoT, video and security systems.</p>
  </div>
  <div class="grid g2">${STATS.map(([n, l]) => `<div class="card"><b style="font-size:44px;line-height:1;color:var(--teal)">${n}</b><p style="margin-top:8px">${l}</p></div>`).join('')}</div>
</div></section>

<section class="band teal"><div class="wrap">
  <div class="grid g3">
    <div class="card"><span class="ic">${icon('route')}</span><h3>Our mission</h3><p>To provide reliable and cost-effective business solutions that support any supply chain in Africa.</p></div>
    <div class="card"><span class="ic">${icon('globe')}</span><h3>Our vision</h3><p>To be the preferred logistics support solutions partner.</p></div>
    <div class="card"><span class="ic">${icon('shield')}</span><h3>Our values</h3><p>Integrity · Reliability · Accountability · Quality services · Social responsibility</p></div>
  </div>
</div></section>

<section class="band mist"><div class="wrap">
  <div class="sec-head"><div><span class="kicker">Clients</span><h2>Who we work with</h2></div></div>
  <div class="clients">${CLIENTS.map(([n, s]) => `<div class="client"><b>${n}</b><span>${s}</span></div>`).join('')}</div>
</div></section>
${ctaBand('Ready to take control of your fleet costs?')}
` + footer();

pages['shop.html'] = () => head('Shop | GPS Trackers & Fuel Sensors | Crowntrack',
  'GPS trackers, fuel level sensors and fleet accessories from Crowntrack, with professional installation in Kenya.', 'shop.html')
  + header('shop.html') + `
<section class="phero"><div class="wrap">
  <div><div class="crumbs"><a href="index.html">Home</a> / Shop</div><span class="kicker">Hardware</span>
  <h1>Trackers, fuel sensors and accessories</h1>
  <p class="lead">Proven hardware, supplied and installed by our engineers. Ask us for a price and the right setup for your vehicles.</p></div>
  <div class="side"><a class="btn amber" href="contact.html#quote">Ask for a price</a></div>
</div></section>
<section class="band"><div class="wrap">
  <div class="grid g4">
    ${PRODUCTS.map(([n, img, tag]) => `<div class="product"><div class="pic"><img src="assets/img/shop/${img}" alt="${n}" loading="lazy"></div><div class="body"><span class="tag">${tag}</span><h3>${n}</h3><a class="btn line" href="contact.html?product=${encodeURIComponent(n)}#quote">Ask for price</a></div></div>`).join('\n    ')}
  </div>
</div></section>
${ctaBand('Not sure which device you need? We’ll recommend one.')}
` + footer();

pages['contact.html'] = () => head('Contact Crowntrack | Request a Quote',
  `Call ${CO.phone}, email ${CO.email} or visit us at Avalon Building, Ngong Rd, Nairobi. Request a quote or a free demo.`, 'contact.html')
  + header('contact.html') + `
<section class="phero"><div class="wrap">
  <div><div class="crumbs"><a href="index.html">Home</a> / Contact</div><span class="kicker">Contact</span>
  <h1>We’re here to support you along the way</h1>
  <p class="lead">Ask a question, request a quote or book a free demo. We usually reply within one working day.</p></div>
</div></section>
<section class="band mist" id="quote"><div class="wrap quote">
  <div>
    <h2>Talk to us</h2>
    <p class="lead">Have complete control and peace of mind: nobody can look after your business like you do, and we give you the visibility to do it.</p>
    ${contactList()}
  </div>
  ${quoteForm()}
</div></section>
<section class="band" style="padding-top:0;background:var(--mist)"><div class="wrap">
  <iframe class="mapframe" title="Map: Avalon Building, Ngong Road, Nairobi" loading="lazy" referrerpolicy="no-referrer-when-downgrade"
    src="https://www.google.com/maps?q=Avalon+Building,+Ngong+Road,+Nairobi&output=embed"></iframe>
</div></section>
` + footer();

pages['privacy-policy.html'] = () => {
  const lines = JSON.parse(fs.readFileSync(path.join(__dirname, 'privacy.json'), 'utf8'));
  const esc = s => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
  const body = lines.map(l => /^\d+\.\s+\D/.test(l) ? `<h2>${esc(l.replace(/\t/g, ' '))}</h2>` : `<p>${esc(l.replace(/\t/g, ' '))}</p>`).join('\n');
  return head('Privacy Policy | Crowntrack', 'Crowntrack Limited data protection and privacy policy.', 'privacy-policy.html') + header('privacy-policy.html') + `
<section class="phero"><div class="wrap"><div><div class="crumbs"><a href="index.html">Home</a> / Privacy policy</div><h1>Data protection and privacy policy</h1></div></div></section>
<section class="band"><div class="wrap"><article class="prose policy">
${body}
</article></div></section>
` + footer();
};

// ---------- write ----------
for (const [file, render] of Object.entries(pages)) {
  fs.writeFileSync(path.join(OUT, file), render());
  console.log('wrote', file);
}
fs.writeFileSync(path.join(OUT, 'assets/img/favicon.svg'),
  `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64"><rect width="64" height="64" rx="14" fill="#00455e"/><circle cx="32" cy="32" r="17" fill="none" stroke="#ffae00" stroke-width="6"/><path d="M40 22 29 30l-5 12 11-8z" fill="#ffae00"/></svg>`);
// old site had index.html at the root; keep the same file names so existing links and search results keep working
