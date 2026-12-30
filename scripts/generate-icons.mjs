// Reproducible, dependency-free rasterization of Doc.it's document-and-check mark.
import fs from 'node:fs';
import zlib from 'node:zlib';
const geometry = JSON.parse(fs.readFileSync('assets/brand/geometry.json', 'utf8'));
const segments = geometry.mark.flatMap((points) =>
  points
    .slice(1)
    .map((p, i) => [points[i], p].map(([x, y]) => [(x - 16) / 60 + 0.5, (y - 20) / 60 + 0.5])),
);
function distance(x, y, a, b) {
  const dx = b[0] - a[0],
    dy = b[1] - a[1];
  const t = Math.max(0, Math.min(1, ((x - a[0]) * dx + (y - a[1]) * dy) / (dx * dx + dy * dy)));
  return Math.hypot(x - a[0] - t * dx, y - a[1] - t * dy);
}
function crc32(bytes) {
  let crc = 0xffffffff;
  for (const byte of bytes) {
    crc ^= byte;
    for (let bit = 0; bit < 8; bit++) crc = (crc >>> 1) ^ (crc & 1 ? 0xedb88320 : 0);
  }
  return (crc ^ 0xffffffff) >>> 0;
}
function chunk(type, data) {
  const name = Buffer.from(type);
  const size = Buffer.alloc(4);
  size.writeUInt32BE(data.length);
  const crc = Buffer.alloc(4);
  crc.writeUInt32BE(crc32(Buffer.concat([name, data])));
  return Buffer.concat([size, name, data, crc]);
}
function generate(size, transparent, path) {
  const data = Buffer.alloc((size * 4 + 1) * size);
  for (let y = 0; y < size; y++)
    for (let x = 0; x < size; x++) {
      const d = Math.min(
        ...segments.map(([a, b]) => distance((x + 0.5) / size, (y + 0.5) / size, a, b)),
      );
      const coverage = Math.min(1, Math.max(0, (0.019 - d) * size + 0.5));
      const i = y * (size * 4 + 1) + 1 + x * 4;
      [217, 45, 58].forEach((bg, c) => {
        data[i + c] = transparent ? 255 : Math.round(bg + (255 - bg) * coverage);
      });
      data[i + 3] = transparent ? Math.round(255 * coverage) : 255;
    }
  const header = Buffer.alloc(13);
  header.writeUInt32BE(size, 0);
  header.writeUInt32BE(size, 4);
  header[8] = 8;
  header[9] = 6;
  fs.writeFileSync(
    path,
    Buffer.concat([
      Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]),
      chunk('IHDR', header),
      chunk('IDAT', zlib.deflateSync(data)),
      chunk('IEND', Buffer.alloc(0)),
    ]),
  );
}
generate(1024, false, 'assets/images/docit-icon.png');
generate(1024, true, 'assets/images/docit-mark.png');
generate(64, false, 'assets/images/docit-favicon.png');

// Editable vector masters share the same geometry as the in-app brand.
for (const [theme, ink] of [
  ['light', '#151518'],
  ['dark', '#F5F5F7'],
]) {
  const red = theme === 'dark' ? '#FF5A65' : '#D92D3A';
  const mark = geometry.mark
    .map((points) => `<polyline points="${points.map((p) => p.join(',')).join(' ')}"/>`)
    .join('');
  const paths = geometry.word.map((d) => `<path d="${d}"/>`).join('');
  const accent = geometry.accent.map((d) => `<path d="${d}"/>`).join('');
  const dots = geometry.dots
    .map(([cx, cy]) => `<circle cx="${cx}" cy="${cy}" r="3.5" fill="${red}"/>`)
    .join('');
  fs.writeFileSync(
    `assets/brand/docit-logo-${theme}.svg`,
    `<svg xmlns="http://www.w3.org/2000/svg" width="900" height="288" viewBox="0 0 300 96" role="img" aria-labelledby="title"><title id="title">Doc.it — ${geometry.tagline}</title><g transform="translate(12 13) scale(1.6)" fill="none" stroke="${red}" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round">${mark}</g><g transform="translate(78 8) scale(1.25)"><g fill="none" stroke="${ink}" stroke-width="7" stroke-linecap="round" stroke-linejoin="round">${paths}</g><g fill="none" stroke="${red}" stroke-width="7" stroke-linecap="round" stroke-linejoin="round">${accent}</g>${dots}</g><text x="82" y="87" fill="${ink}" font-size="12" font-family="Arial, sans-serif">${geometry.tagline}</text></svg>\n`,
  );
}
