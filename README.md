# Kaagaz Saathi

A voice-led public-service paperwork prototype for Build for Bharat. The app covers scholarship correction, Bihar old-age pension paperwork, and interstate ration portability. The interface and guidance are authored in English, Hindi, Tamil, and Bengali.

## Start with Docker

```sh
docker compose up --build
```

Open **http://localhost:3000/**. The microphone button, language picker and practice notice are on the first screen. Docker downloads the Node base image on the first build. The speech model, spoken guidance and OCR files ship with the checkout. No key or .env file is required. To use a different host port, set KAAGAZ_PUBLIC_PORT as shown in .env.example. Run `docker compose down` to stop.

## Try the Round 2 voice journey

Keep **English** selected. Turn on **Use on-device Indian English speech recognition** and **Continue by voice after each reply**, then tap **Tap to speak**. Allow microphone access and wait for **Listening…**. Try “My scholarship application says defective.” Say “yes” to confirm. When asked what the remark says, say “a field in the scheme form,” then “yes.” The app reads the first correction step and links to the National Scholarship Portal. Say “repeat” or “done” at the end of the spoken prompt. Say “no” at confirmation to correct a misunderstanding. Use fictional details.

The on-device English option downloads about 42 MiB of model and engine assets from this app on first use. Regional-language dictation uses the browser's speech service. If the mic is unavailable, type a question or choose **Open a practice notice**. Raw speech and photos are excluded from saved checklists. This prototype provides guidance. Official portals handle applications.

**Theme:** Public infrastructure and civic services. The Round 2 demonstration focuses on scholarship paperwork.

## Run without Docker

Extract the project and open a terminal in its folder. Run the local server with Node.js.

```sh
node serve.mjs
```

Open [Kaagaz Saathi on localhost](http://127.0.0.1:4177/). The browser app and its assets are already built. Runtime use requires no npm install or API key. The app also works when the contents of `dist/` are served from a static HTTPS host.

Microphone transcription uses the browser's speech recognition API and depends on browser support, permission, and the configured recognition service. Typed questions, practice scenarios, and local OCR provide other ways to start. Spoken guidance uses a matching on-device browser voice or the bundled audio clips. For an immediate walkthrough, choose **Scholarship correction** or **Open a practice notice**.

## Source layout

For hands-free use, select **Continue by voice after each reply**, then tap the microphone. Listen to the proposed action and say **yes** or **no**. While following a checklist, say **repeat** or **done**. The microphone pauses for playback. The main voice button ends the session, and switching away from the tab also stops it. Common numeric identifiers are masked in returned speech and photo text. Your browser's speech service may already have processed the raw audio.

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

Keep personal identity numbers and credentials out of the app. It stores checked steps only after the user chooses to save. The scholarship practice image is fictional. Application actions happen through official government services.

## Run the checks

```sh
npm test
```

For browser and accessibility tests, keep the app running in one terminal. In another terminal, install the development tools and run the browser suite.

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
