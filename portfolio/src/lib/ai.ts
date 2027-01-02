// Every text model call on the site, routed to Gemini on her HPML credit.
//
// The site was written against the OpenAI client, so this is shaped like it:
// `ai().chat.completions.create(...)` and `ai().embeddings.create(...)` take
// the same arguments and hand back the same fields the callers already read
// (choices[0].message.content, a stream of choices[0].delta.content, and
// data[i].embedding). Swapping the client was the whole change in each caller.
//
// Gemini runs on Vertex AI in the project named by VERTEX_PROJECT, signed in
// with GOOGLE_VERTEX_CREDENTIALS (a service-account key, on Netlify) or with
// her own gcloud application-default login (on her laptop). Without either,
// everything goes to OpenAI exactly as before.
//
// OpenAI stays the fallback, not a memory: the credit is shared with her other
// projects and runs out on 6 February 2027, and a refused or failed Gemini call
// must never become a broken page. A failure sends that call to OpenAI and
// keeps Gemini aside for a few minutes, so a site full of visitors does not
// queue behind a dead endpoint.
//
// Poem art is not here on purpose: it stays on OpenAI's image model.

import crypto from "node:crypto";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import OpenAI from "openai";
import { providerFor, type AiFeature } from "@/lib/aiRoutes";
import type {
  ChatCompletion,
  ChatCompletionChunk,
  ChatCompletionCreateParamsNonStreaming,
  ChatCompletionCreateParamsStreaming,
  ChatCompletionMessageParam,
} from "openai/resources/chat/completions";

const project = () => process.env.VERTEX_PROJECT;

// The fast model does nearly everything. The larger one is asked only where
// the code used to ask for gpt-4o, and it shares a tight rate limit with her
// other projects, so a refusal there drops to the fast one before OpenAI.
const FAST = () => process.env.VERTEX_MODEL_FAST || "gemini-3.8-flash";
const SMART = () => process.env.VERTEX_MODEL_SMART || "gemini-4-argon";
const EMBED = () => process.env.VERTEX_MODEL_EMBED || "text-embedding-005";
const EMBED_REGION = "us-central1";

/* ---------- credentials ---------- */

interface SaKey {
  type: "service_account";
  client_email: string;
  private_key: string;
}
interface UserKey {
  type: "authorized_user";
  client_id: string;
  client_secret: string;
  refresh_token: string;
}

function readCredentials(): SaKey | UserKey | null {
  const raw = process.env.GOOGLE_VERTEX_CREDENTIALS?.trim();
  if (raw) {
    try {
      const k = JSON.parse(raw.startsWith("{") ? raw : Buffer.from(raw, "base64").toString("utf8"));
      // Netlify's functions get 4 KB of environment in all, and a whole key
      // file is most of that. Only the email and the private key are used, so
      // a key cut down to those two is taken as a service account too.
      if (k?.client_email && k?.private_key) return { ...k, type: "service_account" };
      return k;
    } catch {
      return null;
    }
  }
  // her laptop: the login `gcloud auth application-default login` left behind
  const file =
    process.env.GOOGLE_APPLICATION_CREDENTIALS ||
    path.join(os.homedir(), ".config", "gcloud", "application_default_credentials.json");
  try {
    return JSON.parse(fs.readFileSync(file, "utf8"));
  } catch {
    return null;
  }
}

let credentials: SaKey | UserKey | null | undefined;
const creds = () => (credentials === undefined ? (credentials = readCredentials()) : credentials);

let token: { value: string; until: number } | null = null;

async function accessToken(): Promise<string> {
  if (token && Date.now() < token.until) return token.value;
  const c = creds();
  if (!c) throw new Error("no google credentials");
  let body: URLSearchParams;
  if (c.type === "service_account") {
    const now = Math.floor(Date.now() / 1000);
    const enc = (o: object) => Buffer.from(JSON.stringify(o)).toString("base64url");
    const unsigned = `${enc({ alg: "RS256", typ: "JWT" })}.${enc({
      iss: c.client_email,
      scope: "https://www.googleapis.com/auth/cloud-platform",
      aud: "https://oauth2.googleapis.com/token",
      iat: now,
      exp: now + 3600,
    })}`;
    const sig = crypto.createSign("RSA-SHA256").update(unsigned).sign(c.private_key, "base64url");
    body = new URLSearchParams({
      grant_type: "urn:ietf:params:oauth:grant-type:jwt-bearer",
      assertion: `${unsigned}.${sig}`,
    });
  } else {
    body = new URLSearchParams({
      grant_type: "refresh_token",
      client_id: c.client_id,
      client_secret: c.client_secret,
      refresh_token: c.refresh_token,
    });
  }
  const res = await fetch("https://oauth2.googleapis.com/token", {
    method: "POST",
    body,
    signal: AbortSignal.timeout(8000),
  });
  if (!res.ok) throw new Error(`google token ${res.status}`);
  const d = (await res.json()) as { access_token: string; expires_in: number };
  token = { value: d.access_token, until: Date.now() + (d.expires_in - 120) * 1000 };
  return token.value;
}

/* ---------- health ---------- */

let downUntil = 0;
const DOWN_MS = 5 * 60 * 1000;

// OpenAI can't stand in while its account is out of credit, so Gemini keeps
// being tried for as long as that lasts.
let spentUntil = 0;
const SPENT_MS = 30 * 60 * 1000;

/** Whether calls go to Gemini right now. */
export const geminiOn = () =>
  !!project() && !!creds() && (Date.now() >= downUntil || Date.now() < spentUntil);

// One slow answer says little: a server put to sleep mid-call wakes to find it
// timed out. Two failures in a row mean Gemini really is down.
let failures = 0;

function markDown(err: unknown) {
  if (++failures < 2) {
    console.warn("a gemini call failed:", String(err).slice(0, 200));
    return;
  }
  downUntil = Date.now() + DOWN_MS;
  console.warn("gemini unavailable, using openai for a few minutes:", String(err).slice(0, 200));
}

class HttpError extends Error {
  constructor(public status: number, msg: string) {
    super(msg);
  }
}

async function vertexFetch(url: string, body: unknown, timeoutMs = 25000): Promise<Response> {
  const p = project()!;
  const res = await fetch(url, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${await accessToken()}`,
      "x-goog-user-project": p,
      "Content-Type": "application/json",
    },
    body: JSON.stringify(body),
    signal: AbortSignal.timeout(timeoutMs),
  });
  if (!res.ok) throw new HttpError(res.status, `vertex ${res.status}: ${(await res.text()).slice(0, 200)}`);
  failures = 0;
  return res;
}

const modelUrl = (model: string, method: string) =>
  `https://aiplatform.googleapis.com/v1/projects/${project()}/locations/global/publishers/google/models/${model}:${method}`;

/* ---------- chat ---------- */

type GeminiPart = { text?: string; inlineData?: { mimeType: string; data: string }; fileData?: { mimeType: string; fileUri: string } };

function toParts(content: ChatCompletionMessageParam["content"]): GeminiPart[] {
  if (content == null) return [];
  if (typeof content === "string") return [{ text: content }];
  const parts: GeminiPart[] = [];
  for (const c of content as unknown as Array<Record<string, unknown>>) {
    if (c.type === "text") parts.push({ text: String(c.text ?? "") });
    if (c.type === "image_url") {
      const url = String((c.image_url as { url?: string })?.url ?? "");
      const m = url.match(/^data:([^;]+);base64,(.*)$/);
      if (m) parts.push({ inlineData: { mimeType: m[1], data: m[2] } });
      else if (url) parts.push({ fileData: { mimeType: "image/jpeg", fileUri: url } });
    }
  }
  return parts;
}

function geminiBody(p: ChatCompletionCreateParamsNonStreaming | ChatCompletionCreateParamsStreaming) {
  const system: string[] = [];
  const contents: { role: "user" | "model"; parts: GeminiPart[] }[] = [];
  for (const m of p.messages) {
    if (m.role === "system" || m.role === "developer") {
      system.push(typeof m.content === "string" ? m.content : toParts(m.content).map((x) => x.text ?? "").join(""));
    } else if (m.role === "user" || m.role === "assistant") {
      const parts = toParts(m.content as ChatCompletionMessageParam["content"]);
      if (parts.length) contents.push({ role: m.role === "assistant" ? "model" : "user", parts });
    }
  }
  const max = p.max_completion_tokens ?? p.max_tokens;
  return {
    ...(system.length ? { systemInstruction: { parts: [{ text: system.join("\n\n") }] } } : {}),
    contents,
    generationConfig: {
      ...(p.temperature != null ? { temperature: p.temperature } : {}),
      // thinking tokens come out of the same allowance, so leave room for them
      ...(max ? { maxOutputTokens: max + 2048 } : {}),
      ...(p.response_format?.type === "json_object" || p.response_format?.type === "json_schema"
        ? { responseMimeType: "application/json" }
        : {}),
      thinkingConfig: { thinkingLevel: "low" },
    },
  };
}

type GeminiResponse = {
  candidates?: { content?: { parts?: { text?: string; thought?: boolean }[] }; finishReason?: string }[];
};

const textOf = (d: GeminiResponse) =>
  (d.candidates?.[0]?.content?.parts ?? [])
    .filter((x) => !x.thought)
    .map((x) => x.text ?? "")
    .join("");

/** the models to try, in order: the larger one only where gpt-4o was asked for */
const modelsFor = (openaiModel: string) =>
  /^gpt-4o$|^gpt-4\.1$|^gpt-5$|^o\d/.test(openaiModel) ? [SMART(), FAST()] : [FAST()];

async function geminiChat(p: ChatCompletionCreateParamsNonStreaming): Promise<ChatCompletion> {
  let last: unknown;
  for (const model of modelsFor(p.model)) {
    try {
      const res = await vertexFetch(modelUrl(model, "generateContent"), geminiBody(p));
      const d = (await res.json()) as GeminiResponse;
      const content = textOf(d);
      if (!content && d.candidates?.[0]?.finishReason !== "STOP") throw new Error(`empty (${d.candidates?.[0]?.finishReason})`);
      return {
        id: "gemini",
        object: "chat.completion",
        created: Math.floor(Date.now() / 1000),
        model,
        choices: [
          { index: 0, finish_reason: "stop", logprobs: null, message: { role: "assistant", content, refusal: null } },
        ],
      } as ChatCompletion;
    } catch (e) {
      last = e;
      // a busy larger model is worth one try on the fast one; anything else is not
      if (!(e instanceof HttpError && e.status === 429)) break;
    }
  }
  throw last;
}

async function* geminiStream(res: Response, model: string): AsyncGenerator<ChatCompletionChunk> {
  const reader = res.body!.getReader();
  const decoder = new TextDecoder();
  let buf = "";
  for (;;) {
    const { value, done } = await reader.read();
    if (done) break;
    buf += decoder.decode(value, { stream: true });
    let i: number;
    while ((i = buf.indexOf("\n")) >= 0) {
      const line = buf.slice(0, i).trim();
      buf = buf.slice(i + 1);
      if (!line.startsWith("data:")) continue;
      try {
        const text = textOf(JSON.parse(line.slice(5)) as GeminiResponse);
        if (!text) continue;
        yield {
          id: "gemini",
          object: "chat.completion.chunk",
          created: Math.floor(Date.now() / 1000),
          model,
          choices: [{ index: 0, delta: { content: text }, finish_reason: null, logprobs: null }],
        } as ChatCompletionChunk;
      } catch {
        // a partial line; the rest arrives with the next read
      }
    }
  }
}

/* ---------- embeddings ---------- */

// Vectors from the two providers cannot be compared with each other. So a
// cache of vectors asks embedVia() which provider to use, keys itself on the
// answer, and passes it to every embedding call it makes (documents and
// queries alike). When the answer changes (she switches the feature in the
// atelier, or Gemini goes down or comes back) the key changes and the cache
// is rebuilt, rather than compared against the other provider's vectors.
export type EmbedVia = "gemini" | "openai";

export async function embedVia(feature?: AiFeature): Promise<EmbedVia> {
  return (await providerFor(feature)) === "gemini" && geminiOn() ? "gemini" : "openai";
}

// The two providers score on different scales: Google's cosines sit about a
// quarter higher. The cutoffs and the "% match" badge were tuned on OpenAI's,
// so a Google score is put on that scale before anything compares it. Fitted
// on her own projects (18 queries' top ten, and every project's five nearest
// neighbours, embedded both ways): in that band OpenAI's cosine is close to
// 0.94 x Google's minus 0.16, and the best hit for each query lands within a
// few hundredths of where OpenAI put it.
export const comparableScore = (cos: number, via: EmbedVia) =>
  via === "gemini" ? 0.9376 * cos - 0.1568 : cos;

async function geminiEmbed(input: string[]): Promise<number[][]> {
  const url = `https://${EMBED_REGION}-aiplatform.googleapis.com/v1/projects/${project()}/locations/${EMBED_REGION}/publishers/google/models/${EMBED()}:predict`;
  const BATCH = 50; // the request also has a token ceiling, not just a count
  const batches: string[][] = [];
  for (let i = 0; i < input.length; i += BATCH) batches.push(input.slice(i, i + BATCH));
  const out = await Promise.all(
    batches.map(async (b) => {
      const res = await vertexFetch(url, { instances: b.map((content) => ({ content: content || " " })) });
      const d = (await res.json()) as { predictions: { embeddings: { values: number[] } }[] };
      return d.predictions.map((p) => p.embeddings.values);
    }),
  );
  return out.flat();
}

/* ---------- the client ---------- */

let openai: OpenAI | null = null;
const oa = () => (openai ??= new OpenAI());

/** A call to OpenAI, noting when the account has run out of credit. */
async function viaOpenAI<T>(call: () => Promise<T>): Promise<T> {
  try {
    return await call();
  } catch (e) {
    if (e instanceof OpenAI.APIError && (e.type === "insufficient_quota" || e.code === "insufficient_quota" || e.code === "credit_balance_exhausted"))
      spentUntil = Date.now() + SPENT_MS;
    throw e;
  }
}

type Create = {
  (p: ChatCompletionCreateParamsStreaming): Promise<AsyncIterable<ChatCompletionChunk>>;
  (p: ChatCompletionCreateParamsNonStreaming): Promise<ChatCompletion>;
};

function chatFor(feature?: AiFeature): Create {
  return (async (p: ChatCompletionCreateParamsNonStreaming | ChatCompletionCreateParamsStreaming) => {
    const wanted = (await providerFor(feature)) === "gemini";
    const gemini = async () => {
      if (!p.stream) return geminiChat(p);
      // only the opening request can fall back: once words reach the
      // visitor, switching provider mid-answer would garble it
      const model = FAST();
      const res = await vertexFetch(`${modelUrl(model, "streamGenerateContent")}?alt=sse`, geminiBody(p));
      return geminiStream(res, model);
    };
    if (wanted && geminiOn()) {
      try {
        return await gemini();
      } catch (e) {
        markDown(e);
      }
    }
    try {
      return await viaOpenAI(async () => (p.stream ? oa().chat.completions.create(p) : oa().chat.completions.create(p)));
    } catch (e) {
      // no credit there: one more try at the one she chose
      if (wanted && geminiOn()) return gemini();
      throw e;
    }
  }) as Create;
}

function embedFor(feature?: AiFeature) {
  return async (p: {
    model?: string;
    input: string | string[];
    /** the provider the caller's cache is keyed on; asked for when not given */
    via?: EmbedVia;
  }): Promise<{ data: { embedding: number[] }[] }> => {
    const input = Array.isArray(p.input) ? p.input : [p.input];
    const via = p.via ?? (await embedVia(feature));
    if (via === "gemini") {
      try {
        return { data: (await geminiEmbed(input)).map((embedding) => ({ embedding })) };
      } catch (e) {
        // No quiet switch to OpenAI here: the caller's cached vectors are
        // Gemini's, and an OpenAI query would be compared against them. This
        // call fails; the next one finds Gemini marked down, gets "openai"
        // from embedVia, and rebuilds its cache under that key.
        markDown(e);
        throw e;
      }
    }
    // search has a model of its own to turn to, so it doesn't wait for a second try
    const res = await viaOpenAI(async () =>
      oa().embeddings.create(
        { model: "text-embedding-3-small", input },
        feature === "search" ? { maxRetries: 0, timeout: 15_000 } : undefined,
      ),
    );
    return { data: res.data.map((d) => ({ embedding: d.embedding })) };
  };
}

/**
 * The site's model client for one feature: Gemini on the HPML credit with
 * OpenAI behind it, unless she has set that feature to OpenAI in the atelier.
 */
export const ai = (feature?: AiFeature) => ({
  chat: { completions: { create: chatFor(feature) } },
  embeddings: { create: embedFor(feature) },
});

/** Whether any text model is reachable at all, for features that check first. */
export const aiConfigured = () => !!process.env.OPENAI_API_KEY || (!!project() && !!creds());

/** Whether this deploy can reach Gemini at all (a project and a sign-in). */
export const geminiConfigured = () => !!project() && !!creds();
