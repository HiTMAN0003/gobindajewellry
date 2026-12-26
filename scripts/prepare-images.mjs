// Generate responsive variants only for the bundled photographs.
import { mkdir, readdir, stat } from "node:fs/promises";
import { join } from "node:path";
import sharp from "sharp";

const root = "public/images",
  out = join(root, "previews");
await mkdir(out, { recursive: true });
const scriptTime = (await stat(import.meta.filename)).mtimeMs;
for (const name of (await readdir(root)).sort()) {
  const hero = /^hero-[1-5]\.jpg$/.test(name);
  if (!hero && !/^(gold|silver)-[a-z-]+\.jpg$/.test(name)) continue;
  const input = join(root, name);
  const changed = Math.max(scriptTime, (await stat(input)).mtimeMs);
  for (const width of hero ? [480, 960, 1440] : [450]) {
    const target = join(out, name.replace(".jpg", "-" + width + ".webp"));
    const old = await stat(target).catch(() => null);
    if (old && old.mtimeMs >= changed) continue;
    const height = hero ? (width * 9) / 16 : (width * 16) / 9;
    await sharp(input)
      .resize(width, height, { fit: "contain", background: "#00000000" })
      .webp({ quality: hero ? 82 : 80, effort: 4 })
      .toFile(target);
  }
}
