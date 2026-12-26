// Nitro can omit the embedded database's sibling data files from a preview.
import { copyFile, access } from "node:fs/promises";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
if (!process.env.DATABASE_URL?.trim()) {
  const source = dirname(fileURLToPath(import.meta.resolve("@electric-sql/pglite")));
  const target = ".vercel/output/functions/__server.func/_libs";
  await access(target);
  for (const name of ["pglite.data", "pglite.wasm", "initdb.wasm"])
    await copyFile(join(source, name), join(target, name));
}
