// Trasforma un video-rotazione su fondo uniforme in un foglio di 36 fotogrammi trasparenti.
// Uso: node scripts/build-bottle-turntable.mjs <slug> <video.mp4> [secondi da usare]
import { execFileSync } from 'node:child_process';
import { mkdir, mkdtemp, readdir, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import sharp from 'sharp';

const COLS = 9, ROWS = 4, COUNT = COLS * ROWS;
const BOX = { width: 480, height: 800 };
const [slug, video, seconds = '3.9'] = process.argv.slice(2);
if (!slug || !video) throw new Error('Uso: <slug> <video.mp4> [secondi]');

const tmp = await mkdtemp(join(tmpdir(), 'turntable-'));
const out = join('public/scent/bottles', slug);
await mkdir(out, { recursive: true });

function matte(data, w, h) {
  let r = 0, g = 0, b = 0, n = 0;
  for (let y = 0; y < h; y += 4) for (const x of [4, 12, w - 13, w - 5]) {
    const i = (y * w + x) * 4; r += data[i]; g += data[i + 1]; b += data[i + 2]; n++;
  }
  r /= n; g /= n; b /= n;
  const dist = new Float32Array(w * h);
  for (let p = 0, i = 0; p < dist.length; p++, i += 4) dist[p] = Math.hypot(data[i] - r, data[i + 1] - g, data[i + 2] - b);
  // Solo la componente connessa più grande: scarta polvere e artefatti di compressione.
  const label = new Int32Array(w * h), stack = [];
  let best = 0, bestSize = 0, current = 0;
  for (let s = 0; s < dist.length; s++) {
    if (label[s] || dist[s] < 22) continue;
    current++; let size = 0; label[s] = current; stack.push(s);
    while (stack.length) {
      const p = stack.pop(), x = p % w; size++;
      for (const q of [x ? p - 1 : -1, x < w - 1 ? p + 1 : -1, p - w, p + w]) {
        if (q >= 0 && q < dist.length && !label[q] && dist[q] >= 22) { label[q] = current; stack.push(q); }
      }
    }
    if (size > bestSize) { bestSize = size; best = current; }
  }
  // Il vetro lascia vedere il fondo: ogni riga è piena fra i due bordi del flacone.
  const left = new Int32Array(h).fill(-1), right = new Int32Array(h).fill(-1);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) if (label[y * w + x] === best) { if (left[y] < 0) left[y] = x; right[y] = x; }
  const median = (edge, y) => { const v = []; for (let d = -2; d <= 2; d++) if (edge[y + d] >= 0) v.push(edge[y + d]); v.sort((a, c) => a - c); return v[v.length >> 1]; };
  const box = { x0: w, x1: 0, y0: h, y1: 0 };
  for (let y = 0; y < h; y++) {
    const l = left[y] < 0 ? w : median(left, y), e = left[y] < 0 ? -1 : median(right, y);
    for (let x = 0; x < w; x++) data[(y * w + x) * 4 + 3] = Math.round(255 * Math.min(1, Math.max(0, Math.min(x - l, e - x) / 2)));
    if (e >= 0) { box.x0 = Math.min(box.x0, l); box.x1 = Math.max(box.x1, e); box.y0 = Math.min(box.y0, y); box.y1 = Math.max(box.y1, y); }
  }
  return box;
}

try {
  execFileSync('ffmpeg', ['-v', 'error', '-t', seconds, '-i', video, '-vf', `fps=${COUNT}/${seconds}`, '-frames:v', String(COUNT), join(tmp, '%03d.png')]);
  const files = (await readdir(tmp)).sort();
  if (files.length !== COUNT) throw new Error(`Fotogrammi estratti: ${files.length}, attesi ${COUNT}`);
  const frames = [];
  for (const file of files) {
    const { data, info } = await sharp(join(tmp, file)).ensureAlpha().raw().toBuffer({ resolveWithObject: true });
    frames.push({ data, info, box: matte(data, info.width, info.height) });
  }
  const x0 = Math.min(...frames.map(f => f.box.x0)), x1 = Math.max(...frames.map(f => f.box.x1));
  const y0 = Math.min(...frames.map(f => f.box.y0)), y1 = Math.max(...frames.map(f => f.box.y1));
  const crop = { left: x0, top: y0, width: x1 - x0 + 1, height: y1 - y0 + 1 };
  const fit = (frame, scale) => sharp(frame.data, { raw: frame.info }).extract(crop)
    .resize(BOX.width * scale, BOX.height * scale, { fit: 'contain', position: 'bottom', background: { r: 0, g: 0, b: 0, alpha: 0 } });
  const tiles = await Promise.all(frames.map(async (frame, i) => ({ input: await fit(frame, 1).png().toBuffer(), left: (i % COLS) * BOX.width, top: Math.floor(i / COLS) * BOX.height })));
  const sheet = await sharp({ create: { width: BOX.width * COLS, height: BOX.height * ROWS, channels: 4, background: { r: 0, g: 0, b: 0, alpha: 0 } } }).composite(tiles).webp({ quality: 74, alphaQuality: 85, effort: 6 }).toFile(join(out, 'turn.webp'));
  const poster = await fit(frames[0], 1.8).webp({ quality: 84 }).toFile(join(out, 'poster.webp'));
  console.log(slug, crop, `turn ${Math.round(sheet.size / 1024)}KB`, `poster ${Math.round(poster.size / 1024)}KB`);
} finally {
  await rm(tmp, { recursive: true, force: true });
}
