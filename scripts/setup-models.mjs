import { createHash } from "node:crypto";
import { mkdir, readFile, rename, rm, writeFile } from "node:fs/promises";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
const revision = "caecfc07cc1ebc5cc13337642ae7641c56455a6d";
const base = `https://raw.githubusercontent.com/dkaraush/tinyasr/${revision}`;
export const assets = [
  {
    name: "tinyasr.wasm",
    path: "web/tinyasr.wasm",
    sha256: "feaf674f85b66ff80243397f3c10f103d5eef92ffae277490601ea45af2eb0e7",
  },
  {
    name: "silero_vad.onnx.gz",
    path: "models/silero_vad.onnx.gz",
    sha256: "4f4fd094f7d05a852d037c5c190c91fd2c0b87047f4f788da63ad7322e7fbc13",
  },
  {
    name: "fa.tzf.gz",
    path: "models/fa.tzf.gz",
    sha256: "aaec798b1752cac92070a21f76ade1eb5773d118990345006f92891978a81514",
  },
  {
    name: "en-ru-uk.tzf.gz",
    path: "models/en-ru-uk.tzf.gz",
    sha256: "5215d4e6c90b9c119f1267862d83833ba5b6ea9c28c5df4ebefe4265e26f2f53",
  },
];
const hash = (bytes) => createHash("sha256").update(bytes).digest("hex");
export async function ensureAsset(destination, asset, fetcher = fetch) {
  await mkdir(destination, { recursive: true });
  const target = join(destination, asset.name);
  const temp = target + ".part";
  try {
    const current = await readFile(target);
    if (hash(current) === asset.sha256) {
      console.log(`Verified ${asset.name} (cached)`);
      return;
    }
  } catch (e) {
    if (e.code !== "ENOENT") throw e;
  }
  console.log(`Downloading ${asset.name}...`);
  const response = await fetcher(`${base}/${asset.path}`, {
    signal: AbortSignal.timeout(180000),
  });
  if (!response.ok) throw new Error(`${asset.name}: HTTP ${response.status}`);
  const bytes = Buffer.from(await response.arrayBuffer());
  if (hash(bytes) !== asset.sha256)
    throw new Error(`${asset.name}: checksum mismatch`);
  await writeFile(temp, bytes);
  try {
    await rename(temp, target);
  } finally {
    await rm(temp, { force: true });
  }
  console.log(
    `Verified ${asset.name} (${(bytes.length / 1024 / 1024).toFixed(1)} MiB)`,
  );
}
const scriptPath = fileURLToPath(import.meta.url);
if (process.argv[1] && resolve(process.argv[1]) === scriptPath) {
  const dest = resolve(dirname(scriptPath), "../public/asr");
  try {
    for (const asset of assets) await ensureAsset(dest, asset);
    console.log("TinyASR assets are ready.");
  } catch (e) {
    console.error(
      `Setup failed: ${e instanceof Error ? e.message : String(e)}`,
    );
    process.exitCode = 1;
  }
}
