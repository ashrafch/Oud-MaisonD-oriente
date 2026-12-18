// Trasforma un video-rotazione su fondo uniforme in un'oscillazione continua a 60 fps.
// Il video finale ha il colore nella metà alta e la trasparenza in quella bassa: così funziona
// in tutti i browser, Safari compreso. Uso: <slug> <video.mp4> [secondi da usare]
import { execFileSync, spawn } from 'node:child_process';
import { once } from 'node:events';
import { closeSync, openSync, readSync, statSync } from 'node:fs';
import { mkdir, mkdtemp, readdir, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import sharp from 'sharp';

const BOX = { width: 480, height: 800 };
const FPS = 60, BETWEEN = 8, TRAIL = BETWEEN / 2;
const [slug, video, seconds = '3.9'] = process.argv.slice(2);
if (!slug || !video) throw new Error('Uso: <slug> <video.mp4> [secondi]');

const tmp = await mkdtemp(join(tmpdir(), 'turntable-'));
const out = join('public/scent/bottles', slug);
await mkdir(out, { recursive: true });

/** Bordo sinistro e destro del flacone, riga per riga. */
function silhouette(data, w, h) {
  let r = 0, g = 0, b = 0, n = 0;
  for (let y = 0; y < h; y += 4) for (const x of [4, 12, w - 13, w - 5]) {
    const i = (y * w + x) * 3; r += data[i]; g += data[i + 1]; b += data[i + 2]; n++;
  }
  r /= n; g /= n; b /= n;
  const dist = new Float32Array(w * h);
  for (let p = 0, i = 0; p < dist.length; p++, i += 3) dist[p] = Math.hypot(data[i] - r, data[i + 1] - g, data[i + 2] - b);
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
  const box = { x0: w, x1: 0, y0: h, y1: 0 };
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) if (label[y * w + x] === best) { if (left[y] < 0) left[y] = x; right[y] = x; }
    if (left[y] < 0) continue;
    box.x0 = Math.min(box.x0, left[y]); box.x1 = Math.max(box.x1, right[y]); box.y0 = Math.min(box.y0, y); box.y1 = Math.max(box.y1, y);
  }
  const median = (edge, y) => { const v = []; for (let d = -2; d <= 2; d++) if (edge[y + d] >= 0) v.push(edge[y + d]); v.sort((a, c) => a - c); return v[v.length >> 1]; };
  const middle = (box.x0 + box.x1) / 2;
  return {
    box, background: [r, g, b],
    left: Float32Array.from(left, (value, y) => (value < 0 ? middle : median(left, y))),
    right: Float32Array.from(right, (value, y) => (value < 0 ? middle : median(right, y)))
  };
}

// I bordi vengono ammorbiditi nel tempo: senza, il contorno tremolerebbe durante la rotazione.
function steady(frames, side) {
  return frames.map((_, t) => {
    const edge = new Float32Array(frames[0][side].length);
    let total = 0;
    for (let d = -5; d <= 5; d++) {
      const weight = Math.exp(-(d * d) / 8), source = frames[Math.min(frames.length - 1, Math.max(0, t + d))][side];
      total += weight;
      for (let y = 0; y < edge.length; y++) edge[y] += source[y] * weight;
    }
    return edge.map(value => value / total);
  });
}

const mix = (a, b, t) => a + (b - a) * t;

// Il video di partenza a volte si ferma e poi salta: qui ogni posa riceve il tempo che le spetta
// rispetto alle vicine, così la velocità resta costante.
function evenPace(steps) {
  const times = [0];
  steps.forEach((step, i) => {
    const near = steps.slice(Math.max(0, i - 4), i + 5).sort((a, b) => a - b);
    times.push(times[i] + Math.min(3, Math.max(0.02, step / (near[near.length >> 1] || 1))));
  });
  return times;
}

try {
  execFileSync('ffmpeg', ['-v', 'error', '-t', seconds, '-i', video, join(tmp, '%03d.png')]);
  const files = (await readdir(tmp)).filter(name => name.endsWith('.png')).sort();
  const shapes = [], steps = [];
  let size, previous;
  for (const file of files) {
    const { data, info } = await sharp(join(tmp, file)).removeAlpha().raw().toBuffer({ resolveWithObject: true });
    size = info;
    if (previous) {
      let change = 0;
      for (let i = 1; i < data.length; i += 12) change += Math.abs(data[i] - previous[i]);
      steps.push(change / (data.length / 12));
    }
    previous = data;
    shapes.push(silhouette(data, info.width, info.height));
  }
  const left = steady(shapes, 'left'), right = steady(shapes, 'right');
  const x0 = Math.min(...shapes.map(s => s.box.x0)), x1 = Math.max(...shapes.map(s => s.box.x1));
  const y0 = Math.min(...shapes.map(s => s.box.y0)), y1 = Math.max(...shapes.map(s => s.box.y1));
  const crop = { left: x0, top: y0, width: x1 - x0 + 1, height: y1 - y0 + 1 };
  const scale = Math.min(BOX.width / crop.width, BOX.height / crop.height);
  const fitted = { width: Math.floor((crop.width * scale) / 2) * 2, height: Math.floor((crop.height * scale) / 2) * 2 };
  const offset = { x: (BOX.width - fitted.width) / 2, y: BOX.height - fitted.height };
  const background = shapes[0].background.map(value => Math.round(value).toString(16).padStart(2, '0')).join('');

  const raw = join(tmp, 'colour.rgb');
  execFileSync('ffmpeg', ['-v', 'error', '-framerate', '24', '-i', join(tmp, '%03d.png'), '-vf',
    `crop=${crop.width}:${crop.height}:${crop.left}:${crop.top},scale=${fitted.width}:${fitted.height}:flags=lanczos,pad=${BOX.width}:${BOX.height}:${offset.x}:${offset.y}:0x${background},minterpolate=fps=${24 * BETWEEN}:mi_mode=mci:mc_mode=aobmc:me_mode=bidir:vsbmc=1:scd=none`,
    '-pix_fmt', 'rgb24', '-f', 'rawvideo', raw]);
  const flat = Buffer.from(background, 'hex');
  const bytes = BOX.width * BOX.height * 3;
  const available = Math.floor(statSync(raw).size / bytes);
  const last = Math.min(files.length - 1, Math.floor((available - 1) / BETWEEN));
  const times = evenPace(steps);

  const alphaRow = (l, r, x) => Math.min(1, Math.max(0, Math.min(x - l, r - x) / 1.4));
  const duration = 4 + Number(seconds) * 1.6;
  const total = Math.round(duration * FPS);
  const encoder = spawn('ffmpeg', ['-v', 'error', '-y', '-f', 'rawvideo', '-pix_fmt', 'rgb24', '-s', `${BOX.width}x${BOX.height * 2}`, '-r', String(FPS), '-i', '-',
    '-vf', 'scale=out_color_matrix=bt709:out_range=tv', '-c:v', 'libx264', '-preset', 'slow', '-crf', '22', '-pix_fmt', 'yuv420p', '-color_primaries', 'bt709', '-color_trc', 'bt709', '-colorspace', 'bt709', '-color_range', 'tv', '-g', '120', '-movflags', '+faststart', '-an', join(out, 'turn.mp4')], { stdio: ['pipe', 'inherit', 'inherit'] });
  const finished = once(encoder, 'close');
  const handle = openSync(raw, 'r'), blur = new Float32Array(bytes), cache = new Map();
  const between = index => {
    let data = cache.get(index);
    if (!data) {
      data = Buffer.alloc(bytes);
      readSync(handle, data, 0, bytes, index * bytes);
      cache.set(index, data);
      if (cache.size > 24) cache.delete(cache.keys().next().value);
    }
    return data;
  };
  for (let i = 0; i < total; i++) {
    // Coseno: velocità nulla agli estremi, quindi l'inversione e il riavvio del video non si notano.
    const moment = ((1 - Math.cos((2 * Math.PI * i) / total)) / 2) * times[last];
    let pose = 0;
    while (pose < last - 1 && times[pose + 1] <= moment) pose++;
    const position = Math.min(last, pose + (moment - times[pose]) / (times[pose + 1] - times[pose]));
    const frame = Buffer.alloc(bytes * 2);
    // Scia di movimento larga quanto una posa, come in una ripresa vera: senza, si alternano fotogrammi
    // nitidi e interpolati e la rotazione sembra procedere a scatti.
    const exact = Math.min(available - 1, position * BETWEEN), low = Math.floor(exact), part = exact - low;
    blur.fill(0);
    for (let k = -TRAIL; k <= TRAIL + 1; k++) {
      const weight = (k === -TRAIL ? 1 - part : k === TRAIL + 1 ? part : 1) / (2 * TRAIL + 1);
      if (!weight) continue;
      const source = between(Math.min(available - 1, Math.max(0, low + k)));
      for (let n = 0; n < bytes; n++) blur[n] += source[n] * weight;
    }
    for (let n = 0; n < bytes; n++) frame[n] = blur[n] + 0.5;
    const a = Math.floor(position), b = Math.min(files.length - 1, a + 1), t = position - a;
    for (let y = offset.y; y < BOX.height; y++) {
      const row = Math.min(size.height - 1, crop.top + Math.round((y - offset.y) / scale));
      const l = offset.x + (mix(left[a][row], left[b][row], t) - crop.left) * scale;
      const r = offset.x + (mix(right[a][row], right[b][row], t) - crop.left) * scale;
      for (let x = 0; x < BOX.width; x++) {
        const value = Math.round(255 * alphaRow(l, r, x)), at = bytes + (y * BOX.width + x) * 3;
        frame[at] = value; frame[at + 1] = value; frame[at + 2] = value;
        // Fondo piatto lontano dal flacone: non si vede e non occupa spazio nel video.
        if (x < l - 6 || x > r + 6) flat.copy(frame, at - bytes);
      }
    }
    if (!encoder.stdin.write(frame)) await once(encoder.stdin, 'drain');
  }
  closeSync(handle);
  encoder.stdin.end();
  const [code] = await finished;
  if (code) throw new Error(`ffmpeg: ${code}`);

  const first = await sharp(join(tmp, files[0])).ensureAlpha().raw().toBuffer();
  for (let y = 0; y < size.height; y++) for (let x = 0; x < size.width; x++) first[(y * size.width + x) * 4 + 3] = Math.round(255 * alphaRow(left[0][y], right[0][y], x));
  const still = await sharp(first, { raw: { width: size.width, height: size.height, channels: 4 } }).extract(crop)
    .resize(fitted.width * 2, fitted.height * 2, { fit: 'fill' })
    .extend({ left: offset.x * 2, right: offset.x * 2, top: offset.y * 2, bottom: 0, background: { r: 0, g: 0, b: 0, alpha: 0 } })
    .webp({ quality: 84 }).toFile(join(out, 'poster.webp'));
  console.log(slug, `${files.length} pose, ${duration.toFixed(1)} s, video ${Math.round(statSync(join(out, 'turn.mp4')).size / 1024)}KB, poster ${Math.round(still.size / 1024)}KB`);
} finally {
  await rm(tmp, { recursive: true, force: true });
}
