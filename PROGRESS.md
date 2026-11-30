# PROGRESS

Working log for the Build for Bharat Round 2 build. Newest first.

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
