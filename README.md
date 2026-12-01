# Kaagaz Saathi

**Paperwork, in your own words.** A mobile-first, voice-first web app that helps
people in India understand public-service paperwork and take the next step.

Built for the **Build for Bharat** hackathon (Round 2). One flow works end to
end: a student whose scholarship application says **Defective**. Ration
portability and Bihar pension are the same conversation with different
questions.

- **Voice in, voice out**, in English, Hindi, Tamil and Bengali.
- **No API keys, no accounts.** Voice uses the browser's Web Speech API; notice
  photos are read on the device with tesseract.js.
- **Starts with one command:** `docker compose up`.

![Home screen](docs/screenshots/home-mobile.png)

## The one flow (and why it is shaped this way)

A student says *“Meri scholarship mein dikkat hai.”*

1. **The app asks what the portal actually says**, with three large buttons:
   **Defective**, **Rejected**, **I'm not sure**.
2. **It reads the status back — “I heard ‘Defective’. Is that right?” — and does
   nothing until the student agrees.** If they correct it (*“Nahi, rejected”*),
   the answer is routed to the official National Scholarship Portal helpdesk
   instead of a correction checklist. This read-back is the safety rule: a
   rejected application and a defective one need completely different actions,
   and acting on the wrong one wastes a student's only chance in that cycle.
3. **If Defective is confirmed**, it asks what the correction remark says
   (*“Scheme form mein course year galat hai”*), then reads out the first
   verified step for opening that form — **“On the National Scholarship Portal,
   open My Applications… Fill/Edit Application Form”** — showing the same
   instruction in large text with its official source.

Voice commands work throughout: **“dobara sunao”** repeats the step, **“ho gaya”**
ticks it off. Every step carries an official `*.gov.in` link, its **last verified**
date, and a visible marker when that source still needs a human check.

| Gate | Read-back | First step |
| --- | --- | --- |
| ![Status gate](docs/screenshots/status-gate.png) | ![Read-back](docs/screenshots/readback.png) | ![First step](docs/screenshots/first-step.png) |

## When speech is unclear

If one word cannot be placed, the app asks about **that word only** and keeps
the student where they were — the three choices stay on screen
([screenshot](docs/screenshots/unclear-hindi.png)). After two failed attempts it
offers three other ways in: **tap a choice**, **type the words**, or **show the
notice photo**. The microphone is always switched off while the app is speaking,
and English portal words inside Hindi, Tamil or Bengali sentences
(*“पोर्टल पर Defective लिखा है”*) are understood as portal words.

Try the whole conversation without personal data: **Open a practice notice** at
the bottom of the home screen loads a fictional scholarship notice, reads it on
the device, and lets you correct any word it misread before continuing.

## Ask in your own words — live answers

The guided flow is the safety net; it is not the only way in. Any free-form
English or Hindi question about the three services is answered from the same
curated content, in the user's own language, with its official source and the
date that source was checked:

| Question | Answer (composed from `content/guidance.json`) |
| --- | --- |
| “What does defective mean?” | what the portal status means, what to open, and what to tell the app next |
| “Defective ka matlab kya hai?” | the same answer in Hindi |
| “What do I need to correct?” / “which screen?” | the exact portal path and the field named in the remark |
| “What documents should I keep ready?” | the curated document list for that service, or an honest “the verified content does not list one” |
| “What if my application is rejected?” | the portal helpdesk route, with its page |
| “Where can I get help?” | the official helpdesk page |
| “When is the last date?” | “I don't have a verified deadline”, with the portal that lists the dates — never a guessed date |
| “Kya karna hai?” | the next step, with a button into the guided flow |

![Answer card](docs/screenshots/answer-card.png)

The engine (`dist/agent-core.mjs`) is a pure function over the curated JSON: it
detects the service and the kind of question, then returns the matching
paragraph, its source URL and that URL's `lastVerified` date. It is tested in
English and Hindi, including that a deadline or an amount is never invented.

**Live conversation.** Tick *Live conversation: listens and speaks turn by turn*
and the app keeps the microphone open between answers: interim words appear
under the microphone while the browser is still guessing, the microphone is
switched off the instant the answer starts speaking, and a turn that routes
nowhere gets one retry in the other live language (English ↔ Hindi) before the
app offers tap or type.

![Live conversation](docs/screenshots/live-voice.png)

The deterministic gates always run first: the status read-back is never skipped
by a free-form question, and a question is only answered in place of the
“which service?” / status prompt when it is clearly phrased as a question.

### Optional model, no key required

`POST /api/agent` answers locally by default. If `KAAGAZ_LLM_KEY` is set, the
same curated content is the *only* context handed to an OpenAI-compatible chat
endpoint, with a strict system prompt (use only these facts, cite a source, reply
in the user's language, say when unsure). The reply is accepted only as JSON
with a source id that exists in the content and no number in it; anything else
falls back to the local answer. So the key is an upgrade, never a requirement,
and the answer shape is identical either way.

## Run it

### Docker (this is the supported path, and needs no keys)

```sh
git clone https://github.com/WANAONTOP/kaagaz-saathi.git
cd kaagaz-saathi
docker compose up --build
```

Open **http://localhost:3000/**. First build downloads the Node base image and
one npm dependency; the speech model, OCR models and audio clips ship in the
repo. There is no `.env` to create and no key to paste.

```sh
docker compose down        # stop
KAAGAZ_PUBLIC_PORT=8080 docker compose up   # different host port
```

### Without Docker

```sh
npm ci
KAAGAZ_PORT=3000 node serve.mjs
```

Node 22+. The server serves `dist/` and two API routes: `/api/agent` (the live
answer endpoint) and `/api/directory` (used by the optional lookup page).

### Environment variables

| Variable | Default | Purpose |
| --- | --- | --- |
| `KAAGAZ_PUBLIC_PORT` | `3000` | Host port published by Docker Compose |
| `KAAGAZ_HOST` | `127.0.0.1` (`0.0.0.0` in the image) | Bind address |
| `KAAGAZ_PORT` | `4177` (tests use this) | Port for `node serve.mjs` |
| `KAAGAZ_LLM_KEY` | *unset* | Optional. When set, `/api/agent` asks an OpenAI-compatible model to reword the curated answer; unset means the local engine answers |
| `KAAGAZ_LLM_URL` | `https://api.openai.com/v1/chat/completions` | Optional chat-completions endpoint |
| `KAAGAZ_LLM_MODEL` | `gpt-4o-mini` | Optional model name |

**No key is required to run or demo anything.** Voice uses the browser's Web
Speech API, notices are read on the device, and the answer engine composes from
the curated content. `KAAGAZ_LLM_KEY` only adds optional rewording, and any
model failure falls back to the local answer.

## Screens

| Page | What it is |
| --- | --- |
| `/` | The voice conversation (scholarship, ration, pension) |
| `/lookup.html` | Optional live official-directory lookup (NSP, NFSA, India.gov.in, IGOD) |
| `/round2.html` | Redirect to `/` for older links |

## How it is built

```
content/guidance.json   every instruction, its official URL, lastVerified, TODO note
tools/build-content.mjs validates the JSON and generates dist/content.mjs
dist/guidance.mjs       the dialogue state machine (pure functions, unit tested)
dist/agent-core.mjs     free-form answer engine over the curated content (pure)
server/agent.mjs        POST /api/agent: local answers, optional model, same shape
dist/app.mjs            conversation UI, live voice, answer card, mic/TTS interlock
dist/catalog.mjs        services, prompts, wording in four languages
dist/copy.mjs           interface strings in four languages
dist/voice.mjs          spoken confirmations and choice matching
dist/photo.mjs, ocr/    on-device notice reading (tesseract.js + per-script models)
dist/audio/             recorded fallback voice for browsers without a local voice
server/directory.mjs    small server-side reader for the optional live lookup
tests/                  state machine, content, and real-browser tests
```

The dialogue is a small explicit state machine. `guideFor()` answers a turn,
`confirmTransition()` handles the read-back, and both are pure functions, so the
whole conversation is tested without a browser:

| Test | What it proves |
| --- | --- |
| `tests/dialogue.test.mjs` | The scripted scholarship journey, tap vs voice, the Rejected correction, unclear-word repair, both gates, four languages |
| `tests/guidance.test.mjs` | 32 routing fixtures, spoken menu labels, saved-case storage |
| `tests/content.test.mjs` | Every instruction has a gov URL + last-verified date and a note saying what was confirmed; generated module matches the JSON |
| `tests/spec.test.mjs` | Real browser: home prompt in 4 languages, three choices, correction to helpdesk, unclear + two-failure fallback, microphone off during playback |
| `tests/agent-core.test.mjs` | Free-form English and Hindi answers, source + date on every answer, no invented deadline or amount, the browser-side question detector |
| `tests/agent-server.test.mjs` | No-key answers with no model call, the model path with a fake endpoint, fallback on an invented number/date or a bad reply, `POST /api/agent` status codes |
| `tests/browser.test.mjs` | Mobile/desktop layout, accessibility (axe), OCR, save/resume, audio |
| `tests/agent-browser.test.mjs` | The answer card with its source and date (English and Hindi), topic memory across turns, read-back not bypassed, live mode: interim words, mic off while speaking, one language retry, clean stop |
| `tests/offline-voice.test.mjs` | The bundled on-device recognizer hears a real recording, with the network blocked |

## Content rules

- Every instruction lives in `content/guidance.json`, with an official source
  URL and a `lastVerified` date.
- The app never states a deadline or amount it cannot source. Asked for a
  deadline, it says it does not have a verified one and points at the portal.
  `tests/agent-core.test.mjs` fails if any curated answer contains a digit or a
  rupee sign, and `tools/build-content.mjs` refuses to build one.
- A source can be marked `"todo": true`, which shows **“Source to be verified”**
  in the app instead of a date. No source is marked that way today; the three
  that were (NSP manual, Bihar form, ONORC FAQ) were confirmed on 2026-11-30.
- Changing content: edit the JSON, run `npm run content`, run `npm test`.

## Tests

```sh
npm test                 # state machine + content + routing (no browser)
npm run test:browser     # real Chromium; keep the app running on :4177
npm run test:voice       # on-device recognizer with a fake microphone and the network blocked
```

Browser tests need Playwright's Chromium:

```sh
npx playwright-core install chromium --only-shell
```

## Limitations (read these before judging the demo)

- **Voice recognition quality is the browser's.** Chrome/Edge send audio to
  their speech service (Hindi, Tamil, Bengali); the bundled on-device model
  understands Indian English only, so an offline phone gets English dictation
  and recorded prompts in the other languages.
- **Speech synthesis depends on installed voices.** Where no local voice exists,
  the app plays its recorded clips; new wording needs new clips
  (`node tools/generate-audio.mjs --missing`).
- **We cannot read a personal application status.** Public portals require
  sign-in; the student reads the status and tells the app, which reads it back.
- **One correction path is verified end to end** (Defective → scheme form). The
  Basic Information branch and the other two journeys are shorter checklists,
  not a full product.
- **The free-form answers are as wide as the curated content.** The engine has
  answers for the three services only; anything else gets one clarifying
  question. It composes paragraphs from the curated JSON rather than generating
  new prose, so a question outside that content is pointed at the official page
  instead of answered.
- **Live mode needs a browser speech service for Hindi.** Recognition uses the
  browser's engine, so the English ↔ Hindi retry only works where that engine
  supports both; the on-device model is English-only.
- **The optional model is not exercised end to end against a live provider in
  CI.** Its contract is tested with a fake endpoint (valid reply, invented
  number, unknown source, network failure); no key is stored in the repo.
- **The live lookup page needs the network** and reuses a page for five minutes;
  when a publisher is unavailable it links out rather than guessing.
- Reading a notice photo is Tesseract on the device: handwriting and bad light
  are out of scope, and the student must check the words before continuing.

## Official sources, and what is still open

Every instruction links a `*.gov.in` page that was opened and checked on
**2026-11-30**; the app shows that date under the link. The confirmed facts:

| Flow | Source | What it confirms |
| --- | --- | --- |
| Scholarship correction | `scholarships.gov.in/public/FAQ/NSP_FAQsORApplicationUsermanul_V2.2.pdf` | Defective applications: My Applications → Proceed → Fill/Edit Application Form; Basic Information rules |
| Scholarship rejected | `scholarships.gov.in/nsphelpdesk` | Helpdesk email and phone (0120 6619540), shown on the helpdesk card |
| Ration portability | `nfsa.gov.in/doc/FAQ_for_Mera_Ration_2.pdf` | An existing NFSA card works at any fair price shop in the country (ONORC); Mera Ration 2.0 features |
| Bihar pension | `sspmis.bihar.gov.in/RegisterNewBeneficiary.action`, `/CheckBeneficiaryStatus` | Document uploads (Aadhaar, passbook, voter ID, photo), status lookup, helpline 18003456262 |
| Scheme dates | `scholarships.gov.in/All-Scholarships` | Published application and verification dates per scheme |

**Deliberately generic, because the value varies by scheme and year:** deadlines,
scholarship amounts, grain entitlements and pension amounts. The app says it has
no verified deadline and points at the portal instead of guessing.

**Still open before a public launch (in the submission notes, not in the app):**

1. `dfpd.gov.in` pages render with JavaScript and could not be read by the
   crawler; the app links the NFSA FAQ PDF instead. If DFPD is linked directly,
   re-check it first.
2. The Mera Ration 2.0 Android listing
   (`play.google.com/store/apps/details?id=com.nic.onenationonecard`) is NIC's
   official app; confirm in the store that it is the 2.0 release before linking
   it anywhere.
3. The Basic Information branch is one instruction, not a checklist — a human
   should decide how much of the withdraw/reapply rule to spell out.

## Demo, pitch and build log

- [`DEMO.md`](DEMO.md) — the 3-minute script, with what to say and click.
- [`PITCH.md`](PITCH.md) — problem, users, dependencies, launch plan, slide outline.
- [`PROGRESS.md`](PROGRESS.md) — what was built, what is failing, what is next.

## Licence

MIT. Not a government service; official portals decide every application.
