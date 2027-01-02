// The site's own embedding model: all-MiniLM-L6-v2 (Apache 2.0), compressed to
// 8-bit whole numbers and run on the server with WebAssembly. Search used to ask
// a paid API for every vector, so it stopped the day the account ran out.
//
// The files are in models/minilm, and next.config.ts ships them with the server.

import fs from "node:fs";
import path from "node:path";
import type * as Ort from "onnxruntime-web";
import { normalize } from "@/lib/vectors";

/** What the vectors were made with, for anything that keeps them: change it with the model. */
export const MINILM = "minilm-l6-v2-int8";

const DIR = path.join(process.cwd(), "models/minilm");
// the most the model was trained to read at once, in word pieces
const LONGEST = 256;
const SIZE = 384;

interface Model {
  ort: typeof Ort;
  session: Ort.InferenceSession;
  vocab: Map<string, number>;
}
let model: Promise<Model> | null = null;

async function load(): Promise<Model> {
  const ort = await import("onnxruntime-web");
  // one thread: more would need workers, which a server function can't count on
  ort.env.wasm.numThreads = 1;
  const [bytes, words] = await Promise.all([
    fs.promises.readFile(path.join(DIR, "model.onnx")),
    fs.promises.readFile(path.join(DIR, "vocab.txt"), "utf8"),
  ]);
  const session = await ort.InferenceSession.create(bytes, { executionProviders: ["wasm"] });
  return { ort, session, vocab: new Map(words.split("\n").map((w, i) => [w.trimEnd(), i])) };
}

const ready = () =>
  (model ??= load().catch((err) => {
    model = null; // the next search tries again
    throw err;
  }));

/** Text as the numbered word pieces the model reads, as BERT's own tokenizer makes them. */
export function pieces(text: string, vocab: Map<string, number>): number[] {
  const id = (token: string) => vocab.get(token)!;
  const words =
    text
      .replace(/[\u0000\ufffd]/g, "")
      .toLowerCase()
      .normalize("NFD")
      .replace(/\p{Mn}/gu, "")
      .match(/[\p{P}$+<=>^`|~]|\p{Script=Han}|[^\s\p{P}$+<=>^`|~\p{Script=Han}\p{Cc}\p{Cf}]+/gu) ?? [];
  const out = [id("[CLS]")];
  for (const word of words) {
    const split: number[] = [];
    for (let from = 0; from < word.length; ) {
      let to = word.length;
      while (to > from && !vocab.has((from ? "##" : "") + word.slice(from, to))) to--;
      if (to === from) {
        split.splice(0, split.length, id("[UNK]"));
        break;
      }
      split.push(id((from ? "##" : "") + word.slice(from, to)));
      from = to;
    }
    out.push(...split);
    if (out.length >= LONGEST - 1) break;
  }
  return [...out.slice(0, LONGEST - 1), id("[SEP]")];
}

async function embedOne({ ort, session, vocab }: Model, text: string): Promise<number[]> {
  const ids = pieces(text, vocab);
  const tensor = (fill: (i: number) => number) =>
    new ort.Tensor("int64", BigInt64Array.from(ids, (_, i) => BigInt(fill(i))), [1, ids.length]);
  const out = await session.run({
    input_ids: tensor((i) => ids[i]),
    attention_mask: tensor(() => 1),
    token_type_ids: tensor(() => 0),
  });
  const states = out[session.outputNames[0]].data as Float32Array;
  const sum = new Array<number>(SIZE).fill(0);
  for (let i = 0; i < states.length; i++) sum[i % SIZE] += states[i];
  return normalize(sum);
}

/** One vector per text, each of length 1. */
export async function embedHere(texts: string[]): Promise<number[][]> {
  const m = await ready();
  const out: number[][] = [];
  // in turn: the one thread would run them that way regardless
  for (const text of texts) out.push(await embedOne(m, text));
  return out;
}
