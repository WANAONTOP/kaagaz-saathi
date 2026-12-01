# Changes — Kaagaz Saathi, live English + Hindi answer engine

This round turns the prototype from a scripted walkthrough into a working
voice product: it understands free-form speech, answers in its own words from
the curated public-service content, cites the page it used and the date that
page was checked — with **no API key**. An optional model can reword the same
facts, but it is never required and can never widen what the app is allowed to
say.

## Why

Before this change the app could only answer the questions it had a screen for.
A student who asked *“defective ka matlab kya hai?”* or *“which documents?”*
got the generic “which service?” prompt, and the only spoken turns were the
scripted confirmations. That looked like a demo, not a product. The fix is a
small, testable answer layer over the content that already exists, plus a voice
mode that keeps listening between answers.

The safety property is unchanged and is tested: **the status read-back still
runs first.** A free-form question can step aside from the “which service?” or
status prompt only when it is clearly phrased as a question, and a bare
`defective` is still the answer to the read-back, never a request to explain it.

## What changed, file by file

### `content/guidance.json` (+ `dist/content.mjs`, regenerated)

- New `intents` block: localised titles for ten question kinds (status,
  rejected, correct, screen, documents, help, deadline, amount, next, clarify).
- New `answers` block: 19 curated answers across the three services, each with
  `topic`, the `intents` it answers, its `source` id and a `body` in all four
  languages. Every sentence restates what is already in the guides or the source
  notes — no new fact, no date, no amount.
- New `clarify` block: the one clarifying question used when a question names no
  service, with the myScheme source and its date.
- `tools/build-content.mjs` validates the new blocks (known topic, known intent,
  known source, four languages) and **refuses to build an answer containing a
  digit or `₹`** — a deadline or amount has to come from the portal, not from
  the app.

### `dist/agent-core.mjs` (new, pure)

The answer engine. No DOM, no network, no clock.

- `detectTopic(text, history)` — reuses the four-language service word lists in
  `dist/guidance.mjs`, then topic hints, then the conversation history.
- `detectIntent(text)` — deadline, amount, help, rejected, documents, screen,
  correct, status meaning, next — in English, Hinglish, Devanagari, Tamil and
  Bengali. Whole-word matching only: a loose rule turned “உதவி” (help) into a hit
  on “உதவித்தொகை” (scholarship).
- `answerLocally({text, lang, history})` — returns
  `{answer, source:{title,url,lastVerified}, kind, title, topic}`. Exact curated
  answer first, then a composition from the first curated guide step for
  screen/correct questions, then the clarifying question. The source is always
  an official `*.gov.in` page and always carries its `lastVerified` date.
- `freeFormIntent(text, history)` — what the browser uses before it calls the
  API: is this a question we can answer, and is it phrased as a question?
- `curatedContext(topic)` — the exact JSON an optional model may see.

### `server/agent.mjs` (new) and `POST /api/agent`

- `answerQuestion(input, {env, fetchImpl})` — the same shape in both modes.
  Without `KAAGAZ_LLM_KEY` it returns the local answer and **does not call any
  model**. With a key it calls an OpenAI-compatible chat endpoint
  (`KAAGAZ_LLM_URL`, `KAAGAZ_LLM_MODEL`) with the curated content as the only
  context and a strict system prompt.
- The model reply is accepted only as `{"answer","sourceId"}` JSON, with a
  source id that exists in the content and **no digit or `₹` in the answer**.
  A bad reply, an invented date or amount, an unknown source, a timeout or a
  network error all fall back to the local answer (`via: "local-fallback"`).
- The handler validates method, body size and shape; `GET` is `405`, malformed
  JSON or empty text is `400`, oversized bodies `413`, and every reply is
  `Cache-Control: no-store`.
- Wired into `serve.mjs` and re-exported as `api/agent.mjs` for Vercel.

### `dist/app.mjs`, `dist/index.html`, `dist/styles.css`, `dist/copy.mjs`

- **Answer card.** A free-form turn renders the composed answer with its
  official source, “Last verified” date and a *Start the steps* button that
  enters the guided flow through the normal gate.
- **Routing rule.** The engine runs before the command words but only when the
  deterministic router has nothing safer to offer (`freeFormEligible`). It never
  runs while a status read-back is waiting for its answer, and a question on
  screen is only set aside for a clearly phrased question.
- **Live conversation.** The existing voice session now sets
  `interimResults`, shows “Hearing: …” under the microphone while the browser is
  still guessing, and marks `data-speaking` so the mic/TTS interlock is
  observable. The microphone is off the moment an answer starts speaking.
- **One language retry.** A spoken turn that routes nowhere is listened to once
  more in the other live language (English ↔ Hindi) before the app falls back to
  tap or type.
- Conversation history keeps the topic, so “and which documents?” after a
  pension answer stays about pension.

### Tests

| File | What it covers |
| --- | --- |
| `tests/agent-core.test.mjs` | English and Hindi intents and sources, source + date on every answer, no deadline or amount in any answer in any language, clarify, history topic, the browser-side question detector |
| `tests/agent-server.test.mjs` | No key ⇒ no model call; the model path with a fake endpoint; custom URL/model; fallback on an invented date, an amount, an unknown source, malformed JSON and a network error; `POST /api/agent` status codes |
| `tests/agent-browser.test.mjs` | The answer card (English and Hindi) with source and date, topic memory, read-back not bypassed, live mode: interim words, mic off while speaking, one retry in the other language, clean stop |
| `tests/content.test.mjs` | The generated module still matches the JSON, now including `intents`, `answers` and `clarify` |

### Docs and CI

- `README.md`: a new “Ask in your own words” section with both screenshots, the
  optional-model contract, updated environment table, file map, test table and
  limitations.
- `.env.example`: the three optional `KAAGAZ_LLM_*` variables, with “leave
  unset” as the default.
- `PROGRESS.md`: session 2 entry.
- `.github/workflows/judge-start.yml`: the boot check now `POST`s to
  `/api/agent` in English and Hindi with no key, and a new step runs the live
  browser suite. The compose job still runs with no secrets.
- `docs/screenshots/answer-card.png`, `docs/screenshots/live-voice.png`.

## How to try each

```sh
git clone https://github.com/WANAONTOP/kaagaz-saathi.git
cd kaagaz-saathi
docker compose up --build          # no .env, no key
```

1. **Typed English answer** — type *What does defective mean?* under “Or type
   your question”. The card shows the meaning, the official portal manual link
   and *Last verified 2026-11-30*.
2. **Typed Hindi answer** — switch the language to हिन्दी and type
   *डिफेक्टिव का मतलब क्या है?* The answer, title and source title are Hindi.
3. **Documents / screen / deadline / help** — *What documents should I keep
   ready for my pension?*, *which screen do I open?*, *When is the last date?*,
   *Where can I get help?* Note the deadline answer: it says it has no verified
   deadline and links the page that lists them.
4. **Live voice** — tick *Live conversation: listens and speaks turn by turn*,
   tap the microphone, allow it, and speak. Interim words appear under the
   microphone; the microphone goes quiet while the answer is read; say *“What
   does defective mean?”* and the answer card appears and is spoken. Tap the
   microphone again to stop cleanly.
5. **The safety rule** — type *meri scholarship application defective hai*: the
   app still reads Defective back and waits. Then start over and ask a question;
   the *Start the steps* button takes you into that same read-back.
6. **Endpoint by hand** —

   ```sh
   curl -s -X POST http://localhost:3000/api/agent \
     -H 'Content-Type: application/json' \
     -d '{"text":"What does defective mean?","lang":"en"}'
   ```

7. **Optional model** — set `KAAGAZ_LLM_KEY` (and optionally `KAAGAZ_LLM_URL`,
   `KAAGAZ_LLM_MODEL`), restart, ask the same question: `"via"` becomes `"llm"`,
   the source is still one of the curated `*.gov.in` pages, and the answer shape
   is unchanged. Unset the key and it goes back to `"local"`.

## Tests and evidence

```
npm test            # 79 pass
npm run test:browser # 25 pass (needs the app on :4177 or KAAGAZ_PREVIEW_URL)
```

- The endpoint is exercised in CI against the real container with **no key**,
  in English and Hindi.
- `docker compose up` is unchanged: no new service, no new environment
  requirement, `npm ci --omit=dev` still installs one production dependency.

## What is not done

- **The optional model has no live-provider run in CI.** Its contract is tested
  with a fake endpoint (valid reply, invented number, unknown source, network
  failure). No key is stored in the repo, and no provider is called at build or
  test time.
- **Answers are as wide as the curated content.** The engine answers the three
  services in the brief; anything else gets one clarifying question. It
  composes paragraphs from `content/guidance.json` rather than generating new
  prose, so it cannot cover a fourth service without new curated content.
- **Live recognition still depends on the browser.** Hindi/Tamil/Bengali come
  from Chrome/Edge's speech service; the bundled on-device model is Indian
  English only, so the English ↔ Hindi retry needs a browser that supports both.
- **No streaming and no barge-in.** The answer is spoken after it is composed,
  and the user waits for the end of a sentence before speaking again. The mic is
  deliberately off during playback.
- **Answer audio uses the browser voice.** There is no recorded clip for a
  free-form answer (the guided steps keep their recorded fallback), so a phone
  with no installed voice shows the answer without reading it.
