# Kaagaz Saathi

A voice-led Indian paperwork assistant. The home page searches official directories on demand and reads dates, amounts and requested actions from the notice you supply. The interface supports English, Hindi, Tamil and Bengali.

**Live website** · [Kaagaz Saathi](https://kaagaz-saathi-bharat.vercel.app/)

## Using the live website

Choose **Find a public service**, then speak or type a scheme or state name. You can also pick a source and select **Look up** with the question empty to browse its published entries. **Read my notice** accepts pasted text and your own photo. It shows the original lines containing dates, amounts and actions. Check those lines against the notice before acting.

For a National Scholarship Portal correction, say **“My scholarship application says defective.”** Wait for **Listening** before speaking. Open the correction remark on the portal, then tell the assistant **“a field in the scheme form”** or **“my Basic Information”**. The next step links to question 8 of the [official student manual](https://scholarships.gov.in/public/FAQ/NSP_FAQsORApplicationUsermanul_V2.2.pdf#page=4). Choose **Scholarship dates · NSP** for the published dates for your scheme. You can also get correction help from an uploaded or pasted notice that mentions the issue.

| Live source | Data used |
| --- | --- |
| [National Scholarship Portal](https://scholarships.gov.in/All-Scholarships) | Scheme names, separately labelled application and verification dates, and guideline links |
| [National Food Security Portal](https://nfsa.gov.in/portal/ration_card_state_portals_aa) | State and union territory ration-card report directories |
| [National Portal benefits](https://www.india.gov.in/category/benefits-social-development) and [identity services](https://www.india.gov.in/category/citizenship-visa-passports) | Service entries currently featured in those categories |
| [Integrated Government Online Directory](https://igod.gov.in/sg/states) | State and union territory directories for finding the responsible department |

The server retrieves public pages and reuses each successful retrieval for up to five minutes. The results display the retrieval time in IST. If the publisher is unavailable or changes its page format, the app offers its official link. Only the selected source name goes to the lookup endpoint. Search terms, document photos and extracted text stay in the tab. Regional browser dictation may use the browser vendor’s speech service.

Public feeds do not expose personal application status, approval decisions or submission rights. Those tasks belong in the issuer’s authenticated portal. Original source records remain in their published language. On-device voice input supports Indian English, and spoken readback of live text requires a suitable installed voice.

## Start with Docker

```sh
docker compose up --build
```

Open **http://localhost:3000/**. Choose a public-service lookup or read your own notice. The first build downloads the Node base image and npm dependencies. The local speech model and OCR files ship with the checkout. No API key or `.env` file is required. To change the host port, set `KAAGAZ_PUBLIC_PORT` as shown in `.env.example`. Run `docker compose down` to stop.

## Try the Round 2 voice journey

Open [the archived Round 2 walkthrough](https://kaagaz-saathi-bharat.vercel.app/round2.html) for the original sample scenarios or previously saved checklists.

Keep **English** selected and turn on **Use on-device Indian English speech recognition**. For hands-free use, select **Continue by voice after each reply**, then tap the microphone. Allow microphone access and wait for **Listening…**.

Try “My scholarship application says defective.” Listen to the proposed action and say **yes** to confirm or **no** to correct a misunderstanding. When asked what the remark says, say “a field in the scheme form,” then “yes.” The app reads the first correction step and links to the National Scholarship Portal. While following a checklist, say **repeat** or **done**. The microphone pauses for playback. Tap the main voice button or switch tabs to end the session.

Use fictional details. The app masks common numeric identifiers in returned speech and photo text. Your browser’s speech service may already have processed the raw audio. Saving a step keeps the checklist and its progress in this browser. The practice notice is fictional.

The on-device English option downloads about 42 MiB of model and engine assets on first use. If the mic is unavailable, type a question or choose **Open a practice notice**.

**Theme:** Public infrastructure and civic services. The Round 2 demonstration focuses on scholarship paperwork.

## Screenshots

![Live ration-card directory lookup for Bihar](docs/screenshots/live-directory.png)

<details>
<summary>Mobile walkthrough in Tamil · ration after moving</summary>

![Tamil mobile screen showing the first ration portability step and its official source](docs/screenshots/mobile-tamil-result.png)

</details>

## Run without Docker

Open a terminal in the project folder and run `npm ci` to install the HTML parser for the live lookup endpoint. The server defaults to port 4177. On macOS or Linux, this command starts it on port 3000.

```sh
KAAGAZ_PORT=3000 node serve.mjs
```

On Windows, use PowerShell.

```powershell
$env:KAAGAZ_PORT = '3000'
node serve.mjs
```

Open <http://localhost:3000/>. The local server and Vercel both serve `GET /api/directory?source=scholarships`. No API key is required. A static-file-only deployment cannot serve live lookups.


## Known limitations

- On-device recognition supports Indian English only. Hindi, Tamil, and Bengali dictation use the browser’s speech service. Recognition results depend on browser support, microphone permission, and service availability.
- Kaagaz Saathi provides guidance only. Official portals handle applications and decisions.

## Source layout

The browser loads the authored JavaScript modules directly from `dist/`, so the project has no separate `src/` directory or compilation step.

| Path | Purpose |
| --- | --- |
| `dist/live.mjs`, `dist/paperwork.mjs`, `dist/live-copy.mjs` | Live search, document evidence, voice, and localized controls |
| `server/directory.mjs`, `api/directory.mjs` | Shared official-source reader and its Vercel entry point |
| `server/igod-intermediates.crt` | Public ISRG certificate intermediates for IGOD’s incomplete TLS chain. Hostname and root verification are enabled. |
| `dist/app.mjs` | Conversation, voice controls, and interface state |
| `dist/voice.mjs` and `dist/privacy.mjs` | Spoken choices, action readback, and numeric masking |
| `dist/guidance.mjs` | Topic matching, follow-up routing, and progress commands |
| `dist/catalog.mjs` | Translated scenarios, steps, and official sources |
| `dist/saved.mjs` | Validation and storage of checklist codes and progress |
| `dist/photo.mjs` and `dist/ocr/` | In-browser text extraction and packaged models |
| `dist/copy.mjs` | Interface translations |
| `dist/audio/` | Speech clips for browsers without a matching native voice |
| `tests/` | Route, storage, browser, and accessibility checks |

## Run the checks

```sh
npm test
```

For browser and accessibility tests, keep the app running in one terminal. The tests assume port 4177. If you started the app on port 3000, set `KAAGAZ_PREVIEW_URL` to `http://localhost:3000/` in the test terminal. Then install the development tools and run the browser suite.

```sh
npm install
npx playwright-core install chromium --only-shell
npm run test:browser
```

Run `node --test tests/offline-voice.test.mjs` with the same server running to send the synthetic student recording through Chromium's virtual microphone. The test runs the packaged speech model and checks the route using the actual recognized words. The `Judge startup` GitHub Actions workflow builds and boots Docker Compose on a fresh Ubuntu runner.

The written routing fixtures are in `tests/routing-cases.json`. Run `node tools/check-scholarship-links.mjs` with a network connection and the browser tools installed to check the two official scholarship pages.

The browser tests save screenshots under `.qa/`. After changing spoken copy or case guidance, regenerate the included speech clips using FFmpeg and the [eSpeak NG Emscripten package](https://github.com/echogarden-project/espeak-ng-emscripten).

```sh
npm install --no-save @echogarden/espeak-ng-emscripten@0.3.5
node tools/generate-audio.mjs
```
