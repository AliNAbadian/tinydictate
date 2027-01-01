/// <reference lib="webworker" />
// TinyASR public C/WASM API; derived from upstream web demo (Apache-2.0) at pinned revision.
// Copyright TinyASR contributors. No audio leaves this worker.
import { loadModelAsset, modelForLanguage } from "./model-loader";
type Engine = WebAssembly.Exports & {
  memory: WebAssembly.Memory;
  tinyasr_alloc: (n: number) => number;
  tinyasr_dealloc: (p: number, n: number) => void;
  tinyasr_load: (
    a: number,
    an: number,
    v: number,
    vn: number,
    e: number,
    en: number,
  ) => number;
  tinyasr_clock: () => number;
  tinyasr_session_new: (
    m: number,
    l: number,
    t: number,
    b: number,
    o: number,
    e: number,
    en: number,
  ) => number;
  tinyasr_session_push: (s: number, p: number, n: number) => number;
  tinyasr_session_finish: (s: number) => number;
  tinyasr_session_free: (s: number) => void;
};
let x: Engine,
  session = 0;
const models: Record<string, number> = {};
let vad: Uint8Array;
const ctx = self as unknown as DedicatedWorkerGlobalScope;
function mem() {
  return new Uint8Array(x.memory.buffer);
}
function decode(p: number) {
  if (!p) return "";
  const b = mem();
  let end = p;
  while (end < b.length && b[end]) end++;
  return new TextDecoder().decode(b.slice(p, end));
}
function put(b: Uint8Array): [number, number] {
  const p = x.tinyasr_alloc(b.length);
  mem().set(b, p);
  return [p, b.length];
}
function free([p, n]: [number, number]) {
  x.tinyasr_dealloc(p, n);
}
async function asset(name: string) {
  return loadModelAsset(name, (progress) =>
    ctx.postMessage({ type: "progress", progress }),
  );
}
async function load(file: string) {
  if (models[file]) return models[file]!;
  const a = put(new Uint8Array(await asset(file))),
    v = put(vad),
    err = x.tinyasr_alloc(256);
  try {
    const m = x.tinyasr_load(a[0], a[1], v[0], v[1], err, 256);
    if (!m) throw new Error(decode(err) || "Could not load speech model");
    models[file] = m;
    return m;
  } finally {
    free(a);
    free(v);
    x.tinyasr_dealloc(err, 256);
  }
}
function emit(p: number) {
  if (p) {
    const events = JSON.parse(decode(p));
    ctx.postMessage({ type: "events", events });
  }
}
function stop() {
  if (session) {
    emit(x.tinyasr_session_finish(session));
    x.tinyasr_session_free(session);
    session = 0;
  }
  ctx.postMessage({ type: "stopped" });
}
ctx.onmessage = async ({ data: m }) => {
  try {
    if (m.type === "start" || m.type === "reset") {
      if (session) { x.tinyasr_session_free(session); session = 0; }
      if (!x) {
        const [wasm, v] = await Promise.all([
          asset("tinyasr.wasm"),
          asset("silero_vad.onnx.gz"),
        ]);
        vad = new Uint8Array(v);
        x = (
          await WebAssembly.instantiate(wasm, {
            env: { now: () => performance.now() / 1000 },
          })
        ).instance.exports as Engine;
      }
      const model = await load(modelForLanguage(m.language));
      const lang = put(new TextEncoder().encode(m.language + "\0")),
        err = x.tinyasr_alloc(512);
      try {
        mem()[err] = 0;
        session = x.tinyasr_session_new(
          model,
          lang[0],
          x.tinyasr_clock(),
          1,
          0,
          err,
          512,
        );
        if (!session)
          throw new Error(decode(err) || "Could not start speech recognition");
      } finally {
        free(lang);
        x.tinyasr_dealloc(err, 512);
      }
      ctx.postMessage(m.type === "reset" ? { type: "reset-done", id: m.id } : { type: "ready" });
    } else if (m.type === "audio" && session) {
      const pcm = m.pcm as Float32Array;
      const p = x.tinyasr_alloc(pcm.length * 4);
      try {
        new Float32Array(x.memory.buffer, p, pcm.length).set(pcm);
        emit(x.tinyasr_session_push(session, p, pcm.length));
      } finally {
        x.tinyasr_dealloc(p, pcm.length * 4);
      }
    } else if (m.type === "stop") stop();
  } catch (e) {
    ctx.postMessage({
      type: "error",
      message: e instanceof Error ? e.message : String(e),
    });
  }
};
