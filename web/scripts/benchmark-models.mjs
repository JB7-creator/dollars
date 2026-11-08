// Build a tiny test PNG, POST it to /api/avatar, confirm the URL comes back.
//   cd web && node scripts/benchmark-models.mjs
import { deflateSync } from "node:zlib";

function crc32(buf) {
  let c, crc = 0xffffffff;
  for (let n = 0; n < buf.length; n++) {
    c = (crc ^ buf[n]) & 0xff;
    for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    crc = (crc >>> 8) ^ c;
  }
  return (crc ^ 0xffffffff) >>> 0;
}
function chunk(type, data) {
  const len = Buffer.alloc(4);
  len.writeUInt32BE(data.length);
  const td = Buffer.concat([Buffer.from(type, "ascii"), data]);
  const crc = Buffer.alloc(4);
  crc.writeUInt32BE(crc32(td));
  return Buffer.concat([len, td, crc]);
}
const W = 64, H = 64;
const raw = Buffer.alloc(H * (1 + W * 4));
for (let y = 0; y < H; y++) {
  raw[y * (1 + W * 4)] = 0;
  for (let x = 0; x < W; x++) {
    const o = y * (1 + W * 4) + 1 + x * 4;
    const dx = x - 32, dy = y - 32;
    const inCircle = dx * dx + dy * dy < 28 * 28;
    raw[o] = inCircle ? 220 : 30;      // gold face
    raw[o + 1] = inCircle ? 170 : 12;
    raw[o + 2] = inCircle ? 60 : 14;
    raw[o + 3] = 255;
  }
}
const png = Buffer.concat([
  Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
  chunk("IHDR", (() => {
    const b = Buffer.alloc(13);
    b.writeUInt32BE(W, 0); b.writeUInt32BE(H, 4);
    b[8] = 8; b[9] = 6; b[10] = 0; b[11] = 0; b[12] = 0;
    return b;
  })()),
  chunk("IDAT", deflateSync(raw)),
  chunk("IEND", Buffer.alloc(0)),
]);
const dataUrl = `data:image/png;base64,${png.toString("base64")}`;
console.log(`test png: ${png.length} bytes`);

const res = await fetch("http://localhost:3000/api/avatar", {
  method: "POST",
  headers: { "Content-Type": "application/json" },
  body: JSON.stringify({ dataUrl }),
});
const j = await res.json();
console.log(res.status, j.error ?? `ok -> ${String(j.avatar_url).slice(0, 80)}`);
