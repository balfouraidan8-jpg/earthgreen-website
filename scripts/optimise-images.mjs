/**
 * Shrinks photos to a sensible size before committing them.
 * Phone photos are often 4000px+ and 5–10 MB; this resizes to max 1800px
 * on the long edge, strips location (GPS) metadata, and re-compresses.
 *
 *   npm run images
 *
 * Processes: src/assets/photos and src/content/gallery/images
 * Converts .heic/.png photos is NOT done automatically — export as JPG first.
 */
import sharp from 'sharp';
import { readdir, stat, writeFile } from 'node:fs/promises';
import { join, extname } from 'node:path';

const DIRS = ['src/assets/photos', 'src/content/gallery/images'];
const MAX = 1800;

for (const dir of DIRS) {
  let files = [];
  try { files = await readdir(dir); } catch { continue; }
  for (const f of files) {
    if (!['.jpg', '.jpeg', '.webp'].includes(extname(f).toLowerCase())) continue;
    const path = join(dir, f);
    const before = (await stat(path)).size;
    const img = sharp(path).rotate(); // apply EXIF orientation, then metadata is dropped
    const meta = await img.metadata();
    if ((meta.width ?? 0) <= MAX && (meta.height ?? 0) <= MAX && before < 600_000) continue;
    const buf = await img
      .resize({ width: MAX, height: MAX, fit: 'inside', withoutEnlargement: true })
      .jpeg({ quality: 82, mozjpeg: true })
      .toBuffer();
    await writeFile(path, buf);
    console.log(`${path}: ${(before / 1024).toFixed(0)} KB -> ${(buf.length / 1024).toFixed(0)} KB`);
  }
}
