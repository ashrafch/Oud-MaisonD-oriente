// Ritaglia le tavole 4x4 di ingredienti (sfondo blu) in sprite WebP trasparenti.
// Uso: node scripts/build-scent-sprites.mjs <tavola1> <tavola2> <tavola3>
import { mkdir } from 'node:fs/promises';
import sharp from 'sharp';

const sheets = [
  ['rose', 'petal', 'jasmine', 'orange-blossom', 'orchid', 'violet', 'lavender', 'tuberose', 'vanilla', 'cinnamon', 'anise', 'saffron', 'nutmeg', 'cardamom', 'black-pepper', 'pink-pepper'],
  ['orange', 'lemon', 'grapefruit', 'bergamot', 'apple', 'peach', 'pineapple', 'coconut', 'berries', 'lychee', 'almond', 'date', 'caramel', 'chocolate', 'coffee', 'honey'],
  ['oud', 'sandalwood', 'cedar', 'amber', 'tobacco', 'patchouli', 'mint', 'incense', 'cotton', 'oakmoss', 'ginger', 'leather', 'cream', 'tonka', 'praline', 'clove']
];
const out = 'public/scent/notes';
const files = process.argv.slice(2);
if (files.length !== sheets.length) throw new Error(`Servono ${sheets.length} tavole`);
await mkdir(out, { recursive: true });

for (const [index, file] of files.entries()) {
  const { width, height } = await sharp(file).metadata();
  const cellW = Math.floor(width / 4);
  const cellH = Math.floor(height / 4);
  for (const [cell, id] of sheets[index].entries()) {
    const { data, info } = await sharp(file)
      .extract({ left: (cell % 4) * cellW, top: Math.floor(cell / 4) * cellH, width: cellW, height: cellH })
      .ensureAlpha().raw().toBuffer({ resolveWithObject: true });
    const corner = (12 * info.width + 12) * 4;
    const bg = [data[corner], data[corner + 1], data[corner + 2]];
    const pureBlue = bg[2] - Math.max(bg[0], bg[1]) > 140;
    for (let i = 0; i < data.length; i += 4) {
      if (pureBlue) {
        const limit = Math.max(data[i], data[i + 1]);
        const excess = data[i + 2] - limit;
        const alpha = 1 - Math.min(1, Math.max(0, (excess - 70) / 90));
        data[i + 3] = Math.round(alpha * 255);
        if (excess > 0 && alpha < 1) data[i + 2] = limit;
        continue;
      }
      // Fondo azzurro non puro: la distanza dal colore reale preserva viola e lavanda.
      const distance = Math.hypot(data[i] - bg[0], data[i + 1] - bg[1], data[i + 2] - bg[2]);
      const alpha = Math.min(1, Math.max(0, (distance - 26) / 60));
      data[i + 3] = Math.round(alpha * 255);
      if (alpha > 0 && alpha < 1) for (let c = 0; c < 3; c++) data[i + c] = Math.min(255, Math.max(0, (data[i + c] - (1 - alpha) * bg[c]) / alpha));
    }
    const keyed = await sharp(data, { raw: info }).png().toBuffer();
    await sharp(keyed).trim({ threshold: 12 }).resize(320, 320, { fit: 'inside' }).webp({ quality: 82, alphaQuality: 90 }).toFile(`${out}/${id}.webp`);
  }
}
