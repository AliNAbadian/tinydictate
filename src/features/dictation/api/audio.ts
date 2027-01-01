export type Word = { text: string; join?: boolean };
export type SpeechEvent =
  | { type: "commit" | "replace"; words: Word[] }
  | { type: "partial"; open: Word[]; tail: Word[] };
export type Transcript = { committed: Word[]; partial: Word[] };
export function resample(input: Float32Array, rate: number): Float32Array {
  if (rate === 16000) return input.slice();
  const ratio = rate / 16000;
  const output = new Float32Array(Math.floor(input.length / ratio));
  for (let i = 0; i < output.length; i++) {
    const a = Math.floor(i * ratio),
      b = Math.min(input.length, Math.max(a + 1, Math.floor((i + 1) * ratio)));
    let sum = 0;
    for (let j = a; j < b; j++) sum += input[j]!;
    output[i] = sum / (b - a);
  }
  return output;
}
export function mergeTranscript(
  state: Transcript,
  events: SpeechEvent[],
): Transcript {
  let { committed, partial } = state;
  for (const e of events) {
    if (e.type === "partial") partial = [...e.open, ...e.tail];
    else if (e.type === "commit") {
      committed = [...committed, ...e.words];
      partial = [];
    } else if (e.type === "replace") {
      committed = [...e.words];
      partial = [];
    }
  }
  return { committed, partial };
}
export function toText(words: Word[]): string {
  return words.map((w, i) => (i && !w.join ? " " : "") + w.text).join("");
}

export function committedPhrases(events: SpeechEvent[]): string[] {
  return events
    .filter(
      (e): e is Extract<SpeechEvent, { type: "commit" | "replace" }> =>
        e.type === "commit",
    )
    .map((e) => toText(e.words).trim())
    .filter(Boolean);
}
