// Teltonika TCP listener (FMB/FMC/FMM series, e.g. FMB130): Codec 8, 8 Extended and 16.
// Protocol: device sends IMEI -> server replies 0x01; then AVL packets -> server replies record count.
const net = require('net');

// CRC-16/IBM over the data field (codec id .. second record count)
function crc16(buf) {
  let c = 0;
  for (const b of buf) { c ^= b; for (let i = 0; i < 8; i++) c = c & 1 ? (c >>> 1) ^ 0xA001 : c >>> 1; }
  return c;
}

const CODECS = { 0x08: { id: 1, cnt: 1, gen: false }, 0x8e: { id: 2, cnt: 2, gen: false }, 0x10: { id: 2, cnt: 1, gen: true } };

function parseAvl(data) {
  let o = 0;
  const codec = data[o++], spec = CODECS[codec];
  if (!spec) return { codec, records: null };
  const n = data[o++];
  const num = sz => { const v = sz === 1 ? data[o] : data.readUInt16BE(o); o += sz; return v; };
  const records = [];
  for (let i = 0; i < n; i++) {
    const ts = Number(data.readBigUInt64BE(o)); o += 8;
    const priority = data[o++];
    const lng = data.readInt32BE(o) / 1e7; o += 4;
    const lat = data.readInt32BE(o) / 1e7; o += 4;
    const altitude = data.readInt16BE(o); o += 2;
    const angle = data.readUInt16BE(o); o += 2;
    const sats = data[o++];
    const speed = data.readUInt16BE(o); o += 2;
    const eventId = num(spec.id);
    if (spec.gen) o += 1;             // codec 16 generation type
    num(spec.cnt);                    // total IO count
    const io = {};
    for (const sz of [1, 2, 4, 8]) {
      const k = num(spec.cnt);
      for (let j = 0; j < k; j++) {
        const id = num(spec.id);
        io[id] = sz === 1 ? data[o] : sz === 2 ? data.readUInt16BE(o) : sz === 4 ? data.readUInt32BE(o) : Number(data.readBigUInt64BE(o));
        o += sz;
      }
    }
    if (codec === 0x8e) {             // variable-length IO elements
      const k = num(2);
      for (let j = 0; j < k; j++) { const id = num(2), len = data.readUInt16BE(o); o += 2; io[id] = data.subarray(o, o + len).toString('hex'); o += len; }
    }
    records.push({ ts, priority, lat, lng, altitude, angle, sats, speed, eventId, io });
  }
  if (data[o] !== n) throw new Error('record count mismatch');
  return { codec, records };
}

// Map raw FMB IO elements to friendly fields
function decodeIo(io) {
  const out = {};
  if (239 in io) out.ignition = io[239] === 1;
  if (240 in io) out.movement = io[240] === 1;
  if (66 in io) out.externalVoltage = io[66] / 1000;
  if (67 in io) out.batteryVoltage = io[67] / 1000;
  if (16 in io) out.odometerKm = io[16] / 1000;
  if (21 in io) out.gsmSignal = io[21];       // 0-5
  if (69 in io) out.gnssStatus = io[69];
  if (89 in io) out.fuel = io[89];            // CAN fuel level % (needs CAN adapter)
  else if (48 in io) out.fuel = io[48];       // OBD fuel level %
  if (32 in io) out.coolantTemp = io[32];     // OBD coolant temp
  if (1 in io) out.din1 = io[1];
  return out;
}

function startTeltonika({ port, onLogin, onRecords, log = console.log }) {
  const server = net.createServer(sock => {
    let buf = Buffer.alloc(0), imei = null;
    const who = () => imei || `${sock.remoteAddress}:${sock.remotePort}`;
    sock.setTimeout(15 * 60 * 1000, () => sock.destroy());
    sock.on('error', e => log(`[teltonika] ${who()} socket error: ${e.message}`));
    sock.on('close', () => imei && log(`[teltonika] ${imei} disconnected`));
    sock.on('data', chunk => {
      buf = Buffer.concat([buf, chunk]);
      try {
        for (;;) {
          if (!imei) {
            if (buf.length < 2) return;
            const len = buf.readUInt16BE(0);
            if (buf.length < 2 + len) return;
            const id = buf.subarray(2, 2 + len).toString('ascii');
            buf = buf.subarray(2 + len);
            if (!/^\d{15}$/.test(id) || !onLogin(id)) { log(`[teltonika] rejected IMEI ${id}`); sock.end(Buffer.from([0])); return; }
            imei = id; sock.write(Buffer.from([1]));
            log(`[teltonika] ${imei} connected from ${sock.remoteAddress}`);
            continue;
          }
          if (buf.length < 8) return;
          if (buf.readUInt32BE(0) !== 0) throw new Error('bad packet preamble');
          const len = buf.readUInt32BE(4);
          if (len > 1 << 20) throw new Error('packet too large');
          if (buf.length < 12 + len) return;
          const data = buf.subarray(8, 8 + len), crc = buf.readUInt32BE(8 + len);
          buf = buf.subarray(12 + len);
          if (crc16(data) !== crc) { log(`[teltonika] ${imei} CRC mismatch, asking for resend`); sock.write(Buffer.alloc(4)); continue; }
          const { codec, records } = parseAvl(data);
          if (!records) { log(`[teltonika] ${imei} ignored codec 0x${codec.toString(16)} packet`); continue; }
          onRecords(imei, records.map(r => ({ ...r, ...decodeIo(r.io) })));
          const ack = Buffer.alloc(4); ack.writeUInt32BE(records.length); sock.write(ack);
        }
      } catch (e) { log(`[teltonika] ${who()} ${e.message}; closing`); sock.destroy(); }
    });
  });
  server.on('error', e => log(`[teltonika] listener error: ${e.message}`));
  server.listen(port, () => log(`Teltonika listener on TCP port ${port}`));
  return server;
}

module.exports = { startTeltonika, parseAvl, crc16, decodeIo };
