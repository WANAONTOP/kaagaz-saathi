# PROGRESS

Working log for the Build for Bharat Round 2 build. Newest first.

## 2026-12-01 — session 2: live English + Hindi answer engine

### Done, verified by running
- **Free-form answers, no key.** `dist/agent-core.mjs` (pure) + `server/agent.mjs`
  + `POST /api/agent` compose an answer from `content/guidance.json`, in the
  user's language, with the official source and its `lastVerified` date. The
  answer card shows both and can hand over to the guided flow.
- **19 curated answers + 10 intent titles** in the content file, all four
  languages. A build error (and a unit test) rejects any answer carrying a digit
  or `₹`, so a deadline or amount can never be invented.
- **Optional model.** With `KAAGAZ_LLM_KEY` the same curated content is the only
  context; a reply is accepted only as JSON with a real source id and no number,
  otherwise the local answer is returned. No key is the default and is what CI
  runs.
- **Live conversation.** Interim transcripts under the microphone, mic off while
  the app speaks, one retry in the other live language (EN ↔ HI) when a turn
  routes nowhere, clean stop. The status read-back still runs first.
- **Tests:** `npm test` 79 pass; `npm run test:browser` 25 pass, including the
  new answer-card, Hindi, topic-memory, read-back and live-mode tests.
- **Docs:** README section + environment table + test table, `.env.example`,
  `CHANGES.md`, `docs/screenshots/answer-card.png`, `docs/screenshots/live-voice.png`.
  CI now curls `/api/agent` in English and Hindi on the booted container and runs
  the new browser suite.

### Known gaps
- No live-provider run of the optional model (fake endpoint only; no key in the
  repo).
- Answers cover the three services; anything else gets one clarifying question.
- Hindi recognition still needs the browser's speech service; the on-device
  model is English-only.
- No streaming or barge-in; the answer is spoken after it is composed.

## 2026-11-30 — session 1

### Done, verified by running
- **Audit first.** The repo existed and ran, but it was a live directory-search
  prototype with an "archived" walkthrough page — not the Round 2 conversation.
  Kept its voice stack, OCR, i18n, audio assets and server; rebuilt the
  conversation layer and made it the home page.
- **Scholarship journey** now matches the script: portal-status gate with three
  large choices → read-back confirmation (`confirmTransition`, the safety rule)
  → correction remark → first verified step with its official source. A
  correction to Rejected, or "I'm not sure", goes to the NSP helpdesk.
- **Ration** asks about the NFSA card first; **pension** asks for the state first
  and gives Bihar-specific steps only for Bihar.
- **Robustness**: one unclear word is asked about on its own with the place kept;
  after two attempts the app offers tap, type and photo. Portal words
  (Defective/Rejected) are recognised inside Hindi/Tamil/Bengali sentences. The
  microphone never runs during playback.
- **Content** moved to `content/guidance.json`: every source has a URL, a
  `lastVerified` date and an explicit `todo` + note; `tools/build-content.mjs`
  validates it and generates `dist/content.mjs`; `tests/content.test.mjs` fails
  on drift. Three sources are marked TODO because their wording still needs a
  human check.
- **Tests**: `npm test` 65 pass (state machine, routing, content);
  `npm run test:browser` 20 pass (real Chromium: four languages, gate,
  read-back, correction, unclear fallback, mic pause, OCR, a11y).
- Docs: README, DEMO.md (3-minute script), PITCH.md, docs/VERIFICATION.md.

### Known gaps / what is not done
- **Not pushed**: this sandbox holds no GitHub credential; the access card is
  with Peo. Everything is committed locally.
- **`docker compose up` not executed here**: no Docker daemon in the sandbox.
  Verified by replaying the Dockerfile stages on a clean clone, validating the
  compose file, and adding a CI job that runs the real container. See
  docs/VERIFICATION.md.
- **No live deploy link**: no hosting credential.
- Only the scholarship correction and the first step of each journey are built
  out; the Basic Information branch is a single instruction, not a checklist.

### Next session
1. Push `main` once the GitHub Service is enabled, and read the CI run.
2. Replace the three TODO source notes with human-confirmed wording.
3. If there is time: `opena11y`/voice testing on a real Android Chrome, and the
   Basic Information branch.

### Session 1 addendum
- Spoken prompt now plays before the privacy reminder when a voice session starts,
  so the microphone opens only after both lines.
- Docker: a static daemon (27.3.1) was installed and did start, but containers
  cannot be created here (`/sys/fs/cgroup` is read-only). Real `docker compose up`
  stays with CI; see docs/VERIFICATION.md.
- Live preview of this build is running on port 3000 under pm2 (`kaagaz-saathi`).
