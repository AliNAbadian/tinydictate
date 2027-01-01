export type Language = "fa" | "en";
export type ModelAsset = {
  name: string;
  path: string;
  sha256: string;
  decodedSha256: string;
  size: number;
};
export type ModelProgress = {
  name: string;
  loaded: number;
  total: number;
  phase: "download" | "cached" | "verify";
};
const revision = "caecfc07cc1ebc5cc13337642ae7641c56455a6d";
const base = `https://raw.githubusercontent.com/dkaraush/tinyasr/${revision}`;
const cacheName = `voice-to-website-asr-${revision}`;
const assets: ModelAsset[] = [
  {
    name: "tinyasr.wasm",
    path: "web/tinyasr.wasm",
    sha256: "feaf674f85b66ff80243397f3c10f103d5eef92ffae277490601ea45af2eb0e7",
    decodedSha256:
      "feaf674f85b66ff80243397f3c10f103d5eef92ffae277490601ea45af2eb0e7",
    size: 885977,
  },
  {
    name: "silero_vad.onnx.gz",
    path: "models/silero_vad.onnx.gz",
    sha256: "4f4fd094f7d05a852d037c5c190c91fd2c0b87047f4f788da63ad7322e7fbc13",
    decodedSha256:
      "f6f4407b41e05e277e7f5cfd9b9ae957b1dfe763c6076a934734c0b448e09b31",
    size: 1936861,
  },
  {
    name: "fa.tzf.gz",
    path: "models/fa.tzf.gz",
    sha256: "aaec798b1752cac92070a21f76ade1eb5773d118990345006f92891978a81514",
    decodedSha256:
      "a80a02ad9ebf8d07b44ab748f7117a76406dab060b4db24d919095e4aab18d8e",
    size: 35815700,
  },
  {
    name: "en-ru-uk.tzf.gz",
    path: "models/en-ru-uk.tzf.gz",
    sha256: "5215d4e6c90b9c119f1267862d83833ba5b6ea9c28c5df4ebefe4265e26f2f53",
    decodedSha256:
      "78ab8bfdf294829dcc804ec9403283bb9ce4e69483ea59812c49ea5934b7ee69",
    size: 33400935,
  },
];
export function assetRemoteUrl(name: string): string | undefined {
  const asset = assets.find((a) => a.name === name);
  return asset ? `${base}/${asset.path}` : undefined;
}
export const modelForLanguage = (language: Language) =>
  language === "fa" ? "fa.tzf.gz" : "en-ru-uk.tzf.gz";
async function verify(bytes: ArrayBuffer, asset: ModelAsset) {
  const digest = await crypto.subtle.digest("SHA-256", bytes);
  const sha = Array.from(new Uint8Array(digest), (x) =>
    x.toString(16).padStart(2, "0"),
  ).join("");
  if (sha !== asset.sha256 && sha !== asset.decodedSha256)
    throw new Error(`${asset.name}: checksum mismatch`);
}
export async function downloadVerifiedAsset(
  response: Response,
  asset: ModelAsset,
  onProgress: (loaded: number, total: number) => void,
): Promise<ArrayBuffer> {
  if (
    !response.ok ||
    response.headers.get("content-type")?.includes("text/html")
  )
    throw new Error(`${asset.name}: unavailable (${response.status})`);
  const total = Number(response.headers.get("Content-Length")) || asset.size;
  const reader = response.body?.getReader();
  let loaded = 0;
  let bytes: ArrayBuffer;
  if (reader) {
    const chunks: Uint8Array[] = [];
    try {
      for (;;) {
        const { done, value } = await reader.read();
        if (done) break;
        loaded += value.byteLength;
        if (loaded > 64 * 1024 * 1024)
          throw new Error("Model download exceeds limit");
        chunks.push(value);
        onProgress(loaded, Math.max(total, loaded));
      }
    } finally {
      reader.releaseLock();
    }
    const result = new Uint8Array(loaded);
    let offset = 0;
    for (const c of chunks) {
      result.set(c, offset);
      offset += c.byteLength;
    }
    bytes = result.buffer;
  } else {
    bytes = await response.arrayBuffer();
    loaded = bytes.byteLength;
    onProgress(loaded, Math.max(total, loaded));
  }
  await verify(bytes, asset);
  return bytes;
}
async function decode(bytes: ArrayBuffer) {
  const magic = new Uint8Array(bytes, 0, Math.min(2, bytes.byteLength));
  if (magic[0] !== 0x1f || magic[1] !== 0x8b) return bytes;
  return new Response(
    new Blob([bytes]).stream().pipeThrough(new DecompressionStream("gzip")),
  ).arrayBuffer();
}
export async function loadModelAsset(
  name: string,
  onProgress: (progress: ModelProgress) => void,
): Promise<ArrayBuffer> {
  const asset = assets.find((a) => a.name === name);
  if (!asset) throw new Error("Unknown TinyASR asset");
  // The executable engine and fixed VAD graph must be packaged, never
  // obtained from a remote source or from an old runtime cache.
  if (name === 'tinyasr.wasm' || name === 'silero_vad.onnx.gz') {
    try {
      const response=await fetch(`/asr/${name}`,{cache:'no-store',signal:AbortSignal.timeout(10000)});
      const bytes=await downloadVerifiedAsset(response,asset,(loaded,total)=>onProgress({name,loaded,total,phase:'download'}));
      return decode(bytes);
    } catch {
      throw new Error(`Packaged TinyASR asset missing or invalid (${name}). Rebuild and reload the extension.`);
    }
  }
  const url = `${base}/${asset.path}`;
  let cache: Cache | undefined;
  try {
    cache = await globalThis.caches?.open(cacheName);
  } catch {
    /* Browser private mode or quota: memory-only fallback. */
  }
  if (cache) {
    try {
      const cached = await cache.match(url);
      if (cached) {
        const bytes = await cached.arrayBuffer();
        await verify(bytes, asset);
        onProgress({
          name,
          loaded: asset.size,
          total: asset.size,
          phase: "cached",
        });
        return decode(bytes);
      }
    } catch {
      try {
        await cache.delete(url);
      } catch {
        /* Ignore unusable cache. */
      }
    }
  }
  let response: Response | undefined;
  try {
    const local = await fetch(`/asr/${name}`, {
      cache: "no-store",
      signal: AbortSignal.timeout(10000),
    });
    if (local.ok && !local.headers.get("content-type")?.includes("text/html"))
      response = local;
  } catch {
    /* Fresh setup falls back to pinned source. */
  }
  const report = (loaded: number, total: number) =>
    onProgress({ name, loaded, total, phase: "download" });
  let bytes: ArrayBuffer;
  if (response) {
    try {
      bytes = await downloadVerifiedAsset(response, asset, report);
    } catch {
      response = undefined;
    }
  }
  if (!response) {
    onProgress({name,loaded:0,total:asset.size,phase:'download'});
    const remote=await fetch(url,{credentials:'omit',signal:AbortSignal.timeout(180000)});
    bytes=await downloadVerifiedAsset(remote,asset,report);
  }
  onProgress({ name, loaded: asset.size, total: asset.size, phase: "verify" });
  if (cache) {
    try {
      await cache.put(url, new Response(bytes!.slice(0)));
    } catch {
      /* Cache quota does not prevent this recording. */
    }
  }
  return decode(bytes!);
}
