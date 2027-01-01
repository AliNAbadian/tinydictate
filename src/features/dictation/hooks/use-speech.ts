import { useEffect, useRef, useState } from "react";
import {microphoneError} from "../model/microphone";
import type { ModelProgress } from "../api/model-loader";
import {
  mergeTranscript,
  committedPhrases,
  resample,
  toText,
  type Transcript,
} from "../api/audio";
export function useSpeech(
  onText: (s: string) => void,
  onPhrase?: (s: string) => void,
) {
  const [recording, setRecording] = useState(false);
  const [loading, setLoading] = useState(false);
  const [progress, setProgress] = useState<ModelProgress | null>(null);
  const [status, setStatus] = useState("Ready. Nothing recorded yet.");
  const worker = useRef<Worker | null>(null);
  const stream = useRef<MediaStream | null>(null);
  const context = useRef<AudioContext | null>(null);
  const processor = useRef<AudioWorkletNode | null>(null);
  const current = useRef<Transcript>({ committed: [], partial: [] });
  const active = useRef(false);
  const paused = useRef(false);
  const listening = useRef(false);
  const resetting = useRef(false);
  const resetId = useRef(0);
  const captureEpoch = useRef(0);
  const languageRef = useRef<"fa" | "en">("fa");
  const callback = useRef(onText);
  callback.current = onText;
  const phraseCallback = useRef(onPhrase);
  phraseCallback.current = onPhrase;
  function release() {
    active.current = false;
    listening.current = false;
    if (processor.current) {
      processor.current.port.onmessage = null;
      processor.current.port.close();
      processor.current.disconnect();
    }
    processor.current = null;
    stream.current?.getTracks().forEach((t) => t.stop());
    stream.current = null;
    void context.current?.close();
    context.current = null;
  }
  useEffect(
    () => () => {
      release();
      worker.current?.terminate();
      worker.current = null;
    },
    [],
  );
  async function start(language: "fa" | "en") {
    if (active.current) return;
    active.current = true;
    ++captureEpoch.current;
    paused.current = false;
    resetting.current = false;
    languageRef.current = language;
    setLoading(true);
    setProgress(null);
    setStatus("Preparing TinyASR model…");
    current.current = { committed: [], partial: [] };
    try {
      if (!navigator.mediaDevices?.getUserMedia)
        throw new Error("Microphone requires HTTPS or localhost.");
      const w =
        worker.current ??
        new Worker(new URL("../api/tinyasr.worker.ts", import.meta.url), {
          type: "module",
        });
      worker.current = w;
      await new Promise<void>((resolve, reject) => {
        const timeout = window.setTimeout(
          () => reject(new Error("Speech model setup timed out")),
          240000,
        );
        w.onmessage = ({ data }) => {
          if (data.type === "ready") {
            window.clearTimeout(timeout);
            resolve();
          } else if (data.type === "error") {
            window.clearTimeout(timeout);
            reject(new Error(data.message));
          } else if (data.type === "progress") {
            setProgress(data.progress);
            setStatus(
              data.progress.phase === "cached"
                ? "Loading cached model…"
                : data.progress.phase === "verify"
                  ? "Preparing verified model…"
                  : `Downloading ${data.progress.name}…`,
            );
          } else if (data.type === "events") {
            current.current = mergeTranscript(current.current, data.events);
            for (const phrase of committedPhrases(data.events))
              phraseCallback.current?.(phrase);
            callback.current(
              toText([
                ...current.current.committed,
                ...current.current.partial,
              ]),
            );
          }
        };
        w.onerror = () => {
          window.clearTimeout(timeout);
          reject(new Error("TinyASR worker failed"));
        };
        w.postMessage({ type: "start", language });
      });
      if (!active.current) return;
      setStatus("Allow microphone access…");
      const media = await navigator.mediaDevices.getUserMedia({
        audio: { channelCount: 1, echoCancellation: true },
      });
      if (!active.current) {
        media.getTracks().forEach((t) => t.stop());
        return;
      }
      stream.current = media;
      const ac = new AudioContext();
      context.current = ac;
      await ac.resume();
      if (!active.current) return;
      setProgress(null);
      if (!ac.audioWorklet) throw new Error("AudioWorklet is unavailable. Use a current Chrome version.");
      await ac.audioWorklet.addModule(new URL("audio/pcm-worklet.js", location.href).href);
      if (!active.current) return;
      const source = ac.createMediaStreamSource(media);
      const node = new AudioWorkletNode(ac, "tinydictate-pcm", {
        numberOfInputs: 1,
        numberOfOutputs: 1,
        outputChannelCount: [1],
        channelCount: 1,
        channelCountMode: "explicit",
        processorOptions: { epoch: captureEpoch.current, enabled: !paused.current },
      });
      processor.current = node;
      node.port.onmessage = ({ data }) => {
        if (!active.current || paused.current || resetting.current || data.epoch !== captureEpoch.current) return;
        if (!(data.samples instanceof Float32Array)) return;
        const pcm = resample(data.samples, ac.sampleRate);
        if (pcm.length) w.postMessage({ type: "audio", pcm }, [pcm.buffer]);
      };
      node.onprocessorerror = () => {
        release();
        worker.current?.terminate();
        worker.current = null;
        setRecording(false);
        setLoading(false);
        setStatus("Audio processing failed. Start dictation again.");
      };
      const muted = ac.createGain();
      muted.gain.value = 0;
      source.connect(node);
      node.connect(muted);
      muted.connect(ac.destination);
      w.onmessage = ({ data }) => {
        if (data.type === "reset-done" && data.id === resetId.current) {
          resetting.current = false;
          if (active.current && !paused.current) processor.current?.port.postMessage({type:"capture",epoch:captureEpoch.current,enabled:true});
        } else if (data.type === "events" && !paused.current && !resetting.current) {
          current.current = mergeTranscript(current.current, data.events);
          for (const phrase of committedPhrases(data.events))
            phraseCallback.current?.(phrase);
          callback.current(
            toText([...current.current.committed, ...current.current.partial]),
          );
        } else if (data.type === "stopped") {
          setStatus(
            "Speech processed locally. Edit the command before applying.",
          );
          setRecording(false);
          setLoading(false);
        } else if (data.type === "error") {
          release();
          setRecording(false);
          setLoading(false);
          setStatus(`Speech error: ${data.message}`);
        }
      };
      listening.current = true;
      setStatus("Listening locally…");
      setRecording(true);
      setLoading(false);
    } catch (e) {
      release();
      worker.current?.terminate();
      worker.current = null;
      setRecording(false);
      setLoading(false);
      setProgress(null);
      setStatus(microphoneError(e));
    }
  }
  function pauseSegment() {
    paused.current = true;
    processor.current?.port.postMessage({type:"capture",epoch:++captureEpoch.current,enabled:false});
    current.current = { committed: [], partial: [] };
  }
  function resumeSegment() {
    current.current = { committed: [], partial: [] };
    if (listening.current && worker.current) {
      resetting.current = true;
      worker.current.postMessage({type:"reset", language:languageRef.current, id:++resetId.current});
    }
    paused.current = false;
  }
  function stop() {
    release();
    if(loading&&!recording){worker.current?.terminate();worker.current=null;setLoading(false);setProgress(null);setStatus("Dictation stopped.");return;}
    setStatus("Finishing transcript…");
    setLoading(true);
    worker.current?.postMessage({ type: "stop" });
  }
  return { recording, loading, status, progress, start, stop, pauseSegment, resumeSegment };
}
