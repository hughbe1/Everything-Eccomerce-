// Copies A7's public markdown (content/policies, content/pages) into generated/content.json so the storefront
// bundles it at build time: no filesystem reads at runtime, and deploys that only ship store/storefront still work.
// Runs before dev, build, typecheck and test. CONTENT_DIR overrides the source folder (default: repo-root content/).
import { mkdir, readdir, readFile, writeFile } from "node:fs/promises";
import path from "node:path";

const root = path.dirname(path.dirname(new URL(import.meta.url).pathname));
const src = process.env.CONTENT_DIR ?? path.join(root, "..", "..", "content");
const out = path.join(root, "generated", "content.json");

const data = { policies: {}, pages: {} };
for (const section of Object.keys(data)) {
  let files = [];
  try {
    files = (await readdir(path.join(src, section))).filter((f) => f.endsWith(".md")).sort();
  } catch {
    console.warn(`[sync-content] ${path.join(src, section)} not found; ${section} will be empty.`);
  }
  for (const f of files) data[section][f] = await readFile(path.join(src, section, f), "utf8");
}
await mkdir(path.dirname(out), { recursive: true });
await writeFile(out, JSON.stringify(data, null, 1) + "\n");
console.log(`[sync-content] ${Object.keys(data.policies).length} policies, ${Object.keys(data.pages).length} pages → generated/content.json`);
