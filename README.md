# Kaagaz Saathi

A voice-led public-service paperwork prototype for Build for Bharat. The app covers scholarship correction, Bihar old-age pension paperwork, and interstate ration portability. The interface and guidance are authored in English, Hindi, Tamil, and Bengali.

**Live demo** · `<VERCEL_URL_HERE>`

## Start with Docker

```sh
docker compose up --build
```

Open **http://localhost:3000/**. The microphone button, language picker and practice notice are on the first screen. Docker downloads the Node base image on the first build. The speech model, spoken guidance and OCR files ship with the checkout. No key or .env file is required. To use a different host port, set KAAGAZ_PUBLIC_PORT as shown in .env.example. Run `docker compose down` to stop.

## Try the Round 2 voice journey

Keep **English** selected and turn on **Use on-device Indian English speech recognition**. For hands-free use, select **Continue by voice after each reply**, then tap the microphone. Allow microphone access and wait for **Listening…**.

Try “My scholarship application says defective.” Listen to the proposed action and say **yes** to confirm or **no** to correct a misunderstanding. When asked what the remark says, say “a field in the scheme form,” then “yes.” The app reads the first correction step and links to the National Scholarship Portal. While following a checklist, say **repeat** or **done**. The microphone pauses for playback. Tap the main voice button or switch tabs to end the session.

Use fictional details. The app masks common numeric identifiers in returned speech and photo text. Your browser’s speech service may already have processed the raw audio. Saving a step keeps the checklist and its progress in this browser. The practice notice is fictional.

The on-device English option downloads about 42 MiB of model and engine assets on first use. If the mic is unavailable, type a question or choose **Open a practice notice**.

**Theme:** Public infrastructure and civic services. The Round 2 demonstration focuses on scholarship paperwork.

## Screenshots

![Desktop home screen with the microphone and three public-service scenarios](docs/screenshots/desktop.png)

<details>
<summary>Mobile walkthrough in Tamil · ration after moving</summary>

![Tamil mobile screen showing the first ration portability step and its official source](docs/screenshots/mobile-tamil-result.png)

</details>

## Run without Docker

Open a terminal in the project folder. The server defaults to port 4177. On macOS or Linux, this command starts it on port 3000.

```sh
KAAGAZ_PORT=3000 node serve.mjs
```

On Windows, use PowerShell.

```powershell
$env:KAAGAZ_PORT = '3000'
node serve.mjs
```

Open <http://localhost:3000/>. The browser app and its assets ship together. Runtime use requires no npm install or API key. The app also works when the contents of `dist/` are served from a static HTTPS host.

Typed questions, practice scenarios, and local OCR provide other ways to start. Spoken guidance uses a matching on-device browser voice or the bundled audio clips. For an immediate walkthrough, choose **Scholarship correction** or **Open a practice notice**.

## Known limitations

- On-device recognition supports Indian English only. Hindi, Tamil, and Bengali dictation use the browser’s speech service. Recognition results depend on browser support, microphone permission, and service availability.
- Kaagaz Saathi provides guidance only. Official portals handle applications and decisions.

## Source layout

The browser loads the authored JavaScript modules directly from `dist/`, so the project has no separate `src/` directory or compilation step.

| Path | Purpose |
| --- | --- |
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
