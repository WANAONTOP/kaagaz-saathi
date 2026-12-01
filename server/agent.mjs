// The live answer endpoint.
//
// Two modes, one response shape:
//   · no KAAGAZ_LLM_KEY — the local engine composes the answer from the curated
//     content (dist/agent-core.mjs). This is the default and needs no account.
//   · KAAGAZ_LLM_KEY set — the same curated content, and only that content, is
//     handed to an optional OpenAI-compatible chat endpoint, which rewords the
//     answer in the user's language and cites one curated source. Any problem
//     (no network, a malformed reply, a number or date the content does not
//     contain) falls back to the local answer, so the endpoint never guesses.
import { answerLocally, curatedContext, isKnownLanguage, languageName } from '../dist/agent-core.mjs';
import { intents, sources } from '../dist/content.mjs';

const DEFAULT_URL = 'https://api.openai.com/v1/chat/completions';
const DEFAULT_MODEL = 'gpt-4o-mini';
const MAX_BODY = 16 * 1024;
const TIMEOUT_MS = 15_000;

export function llmSettings(env = process.env) {
  const key = String(env.KAAGAZ_LLM_KEY ?? '').trim();
  return {
    key,
    url: String(env.KAAGAZ_LLM_URL ?? '').trim() || DEFAULT_URL,
    model: String(env.KAAGAZ_LLM_MODEL ?? '').trim() || DEFAULT_MODEL
  };
}

const rules = (language) => [
  'You answer questions about Indian public-service paperwork for Kaagaz Saathi.',
  'Use ONLY the facts in CONTEXT. CONTEXT is the complete list of true statements you may use.',
  `Answer in ${language}, in two or three plain sentences, for someone reading on a phone.`,
  'Never state a deadline, a date, an amount or an eligibility rule that is not written in CONTEXT.',
  'If CONTEXT does not answer the question, say so plainly and point to the official source.',
  'Choose sourceId from CONTEXT.sources. The reply must be JSON only, with no prose around it:',
  '{"answer": "…", "sourceId": "<one id from CONTEXT.sources>"}'
].join('\n');

function historyMessages(history) {
  const messages = [];
  for (const turn of history.slice(-8)) {
    const text = String(turn?.text ?? '').trim();
    if (!text) continue;
    const role = turn?.role === 'assistant' ? 'assistant' : 'user';
    messages.push({ role, content: text.slice(0, 800) });
  }
  return messages;
}

// A model's wording may only be used when it carries no number at all: a
// date, an amount or a scheme year is exactly the kind of fact this product
// must never invent, and the curated text can always say it better.
function acceptable(answer) {
  if (typeof answer !== 'string') return false;
  const text = answer.trim();
  if (text.length < 20 || text.length > 1200) return false;
  if (/\p{Nd}|₹/u.test(text)) return false;
  return true;
}

function parseJsonReply(content) {
  const raw = String(content ?? '').trim().replace(/^```(?:json)?/iu, '').replace(/```$/u, '').trim();
  try {
    const parsed = JSON.parse(raw);
    if (parsed && typeof parsed.answer === 'string' && typeof parsed.sourceId === 'string') return parsed;
  } catch {
    // Fall through: a reply that is not the agreed JSON is not usable.
  }
  return null;
}

async function askModel(input, local, settings, fetchImpl) {
  const language = languageName(isKnownLanguage(input.lang) ? input.lang : 'en');
  const messages = [
    { role: 'system', content: rules(language) + '\n\nCONTEXT:\n' + curatedContext(local.topic) },
    ...historyMessages(Array.isArray(input.history) ? input.history : []),
    { role: 'user', content: String(input.text ?? '').slice(0, 800) }
  ];
  const response = await fetchImpl(settings.url, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: 'Bearer ' + settings.key
    },
    body: JSON.stringify({ model: settings.model, messages, temperature: 0.2, max_tokens: 350 }),
    signal: AbortSignal.timeout(TIMEOUT_MS)
  });
  if (!response.ok) return null;
  const data = await response.json();
  const content = data?.choices?.[0]?.message?.content;
  const parsed = parseJsonReply(content);
  if (!parsed || !acceptable(parsed.answer)) return null;
  const source = sources[parsed.sourceId];
  if (!source) return null;
  const lang = isKnownLanguage(input.lang) ? input.lang : 'en';
  const kind = local.kind === 'clarify' ? 'answer' : local.kind;
  return {
    answer: parsed.answer.trim(),
    source: {
      title: source.title[lang] ?? source.title.en,
      url: source.url,
      lastVerified: source.lastVerified
    },
    kind,
    title: intents[kind]?.title?.[lang] ?? local.title ?? intents.clarify.title[lang],
    topic: local.topic ?? null
  };
}

export async function answerQuestion(input = {}, options = {}) {
  const env = options.env ?? process.env;
  const fetchImpl = options.fetchImpl ?? globalThis.fetch;
  const local = answerLocally(input);
  const settings = llmSettings(env);
  if (!settings.key) return { ...local, via: 'local' };
  try {
    const model = await askModel(input, local, settings, fetchImpl);
    if (model) return { ...model, via: 'llm' };
  } catch {
    // A missing key, a dead endpoint or a slow model never blocks an answer.
  }
  return { ...local, via: 'local-fallback' };
}

function send(response, status, payload) {
  const body = JSON.stringify(payload);
  response.writeHead(status, {
    'Content-Type': 'application/json; charset=utf-8',
    'Content-Length': Buffer.byteLength(body),
    'Cache-Control': 'no-store',
    'X-Content-Type-Options': 'nosniff'
  });
  response.end(body);
}

function readBody(request) {
  return new Promise((resolve, reject) => {
    let size = 0;
    const chunks = [];
    request.on('data', (chunk) => {
      size += chunk.length;
      if (size > MAX_BODY) {
        reject(Object.assign(new Error('too_large'), { code: 'too_large' }));
        request.destroy();
        return;
      }
      chunks.push(chunk);
    });
    request.on('end', () => resolve(Buffer.concat(chunks).toString('utf8')));
    request.on('error', reject);
  });
}

export function validInput(body) {
  if (!body || typeof body !== 'object') return null;
  const text = typeof body.text === 'string' ? body.text.trim() : '';
  if (!text || text.length > 1500) return null;
  const lang = isKnownLanguage(body.lang) ? body.lang : 'en';
  const history = Array.isArray(body.history) ? body.history.slice(-10).map((turn) => ({
    role: turn?.role === 'assistant' ? 'assistant' : 'user',
    text: String(turn?.text ?? '').slice(0, 800),
    ...(typeof turn?.topic === 'string' ? { topic: turn.topic } : {})
  })) : [];
  return { text, lang, history };
}

export async function agentHandler(request, response) {
  if (request.method !== 'POST') {
    response.writeHead(405, { Allow: 'POST' }).end();
    return;
  }
  try {
    // Vercel Node functions may hand the body over already parsed.
    const raw = request.body === undefined || request.body === null
      ? await readBody(request)
      : (typeof request.body === 'string' ? request.body : JSON.stringify(request.body));
    let parsed;
    try {
      parsed = JSON.parse(raw);
    } catch {
      send(response, 400, { error: 'bad_request' });
      return;
    }
    const input = validInput(parsed);
    if (!input) {
      send(response, 400, { error: 'bad_request' });
      return;
    }
    const result = await answerQuestion(input);
    send(response, 200, result);
  } catch (error) {
    if (error?.code === 'too_large') {
      send(response, 413, { error: 'too_large' });
      return;
    }
    send(response, 500, { error: 'server_error' });
  }
}
