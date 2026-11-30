# PROGRESS

Working log for the Build for Bharat Round 2 build. Newest first.

## 2026-11-30 — session 1

### Done (verified by running)
- Audited the existing repo: it was a live directory-search prototype, not the
  Round 2 scholarship conversation. Kept its voice, OCR, i18n and audio assets;
  rebuilt the conversation layer.
- Scholarship journey now starts with the portal-status gate
  (Defective / Rejected / I'm not sure), reads the status back before acting
  (`confirmTransition`), and routes a correction to Rejected — or an unsure
  answer — to the official helpdesk.
- Ration asks about the NFSA card first; pension asks for the state first.
- Unclear-word repair: one word is asked about on its own, the place is kept,
  and after two failed attempts the app offers tap choices, typing and the
  notice photo.
- English portal terms (Defective, Rejected) are recognised inside Hindi, Tamil
  and Bengali sentences; replies stay in the selected language.
- Microphone is stopped for playback and refuses to start while audio plays.
- The journey is now the home page (`/`); the live directory lookup moved to
  `/lookup.html`; `/round2.html` redirects home.
- Tests: 62 unit/state-machine tests (`npm test`) and 20 browser tests
  (`npm run test:browser`), all passing.

### Next
- Curated JSON content file with `lastVerified` and TODO markers.
- Docker verification evidence, README, demo script, pitch deck.
- Push to GitHub (blocked: this sandbox has no GitHub credential).
