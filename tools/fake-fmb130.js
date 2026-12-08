// Pretends to be a Teltonika FMB130: logs in with an IMEI and sends Codec 8 GPS records
// along a short drive, so you can test the listener without hardware.
// Usage: node tools/fake-fmb130.js [host] [port] [imei]
const net = require('net');
const { crc16 } = require('../teltonika');
const [host = '127.0.0.1', port = 5027, imei = '350424060000001'] = process.argv.slice(2);

// A drive along Mombasa Road, Nairobi
const path = [[-1.3030, 36.8270], [-1.3100, 36.8320], [-1.3170, 36.8370], [-1.3240, 36.8500], [-1.3290, 36.8600], [-1.3330, 36.8700]];

function record(ts, lat, lng, angle, speed, ignition) {
  const io = [[239, 1, ignition ? 1 : 0], [240, 1, speed > 0 ? 1 : 0], [21, 1, 4], [66, 2, 13800], [67, 2, 4100], [16, 4, 152340000 + ts % 100000]];
  const head = Buffer.alloc(8 + 1 + 15);
  head.writeBigUInt64BE(BigInt(ts), 0); head[8] = 0;
  head.writeInt32BE(Math.round(lng * 1e7), 9); head.writeInt32BE(Math.round(lat * 1e7), 13);
  head.writeInt16BE(1650, 17); head.writeUInt16BE(angle, 19); head[21] = 11; head.writeUInt16BE(speed, 22);
  const parts = [head, Buffer.from([0, io.length])];
  for (const sz of [1, 2, 4, 8]) {
    const items = io.filter(x => x[1] === sz);
    parts.push(Buffer.from([items.length]));
    for (const [id, , val] of items) { const b = Buffer.alloc(1 + sz); b[0] = id; sz === 1 ? b.writeUInt8(val, 1) : sz === 2 ? b.writeUInt16BE(val, 1) : b.writeUInt32BE(val, 1); parts.push(b); }
  }
  return Buffer.concat(parts);
}
function packet(records) {
  const data = Buffer.concat([Buffer.from([0x08, records.length]), ...records, Buffer.from([records.length])]);
  const out = Buffer.alloc(12 + data.length);
  out.writeUInt32BE(0, 0); out.writeUInt32BE(data.length, 4); data.copy(out, 8); out.writeUInt32BE(crc16(data), 8 + data.length);
  return out;
}
const bearing = (a, b) => Math.round((Math.atan2(b[1] - a[1], b[0] - a[0]) * 180 / Math.PI + 360) % 360);

const sock = net.connect(+port, host, () => {
  const id = Buffer.from(imei, 'ascii'), login = Buffer.alloc(2 + id.length);
  login.writeUInt16BE(id.length); id.copy(login, 2); sock.write(login);
});
let step = 0, timer;
sock.on('data', d => {
  if (step === 0) {
    if (d[0] !== 1) { console.log('Server rejected IMEI'); return sock.end(); }
    console.log(`Logged in as ${imei}`); step = 1;
    // first packet: two buffered records from a few minutes ago, then live ones every 2 s
    const t = Date.now();
    sock.write(packet([record(t - 240000, path[0][0], path[0][1], 0, 0, false), record(t - 120000, path[0][0], path[0][1], 0, 0, true)]));
    let i = 0;
    timer = setInterval(() => {
      if (i >= path.length - 1) { clearInterval(timer); sock.write(packet([record(Date.now(), ...path.at(-1), 0, 0, false)])); setTimeout(() => sock.end(), 500); return; }
      const a = path[i], b = path[i + 1]; i++;
      sock.write(packet([record(Date.now(), b[0], b[1], bearing(a, b), 45 + i * 9, true)]));
    }, 2000);
    return;
  }
  console.log('Server acknowledged', d.readUInt32BE(0), 'record(s)');
});
sock.on('error', e => console.log('Connection error:', e.message));
sock.on('close', () => { clearInterval(timer); console.log('Disconnected'); });
