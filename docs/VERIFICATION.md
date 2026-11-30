# Verification evidence

What was actually run, on 2026-11-30, in this order. Copy-paste the commands to
reproduce; the results are trimmed to the lines that matter.

## 1. `docker compose up` from a fresh clone, no keys

**The container could not be started in this sandbox.** Docker is absent, and a
static daemon (27.3.1) installed here does start, but container creation fails
because `/sys/fs/cgroup` is mounted read-only — this environment is not a
privileged VM:

```
runc create failed: unable to apply cgroup configuration:
mkdir /sys/fs/cgroup/docker: read-only file system
```

So two other checks were run here and the real `up` is left to CI:

```sh
git clone https://github.com/WANAONTOP/kaagaz-saathi.git /tmp/fresh
docker-compose config          # compose v2.29.7, no daemon needed
```

```
name: kaagaz-saathi
services:
  app:
    build: { context: ..., dockerfile: Dockerfile }
    healthcheck: { test: [CMD, node, -e, "fetch('http://127.0.0.1:3000/')..."], interval: 5s, timeout: 4s, retries: 10 }
    ports: [{ target: 3000, published: "3000" }]
```

Then the **Dockerfile's exact stages** were replayed on that clean clone, with
only the files the image copies and no `.env`:

```sh
mkdir /tmp/stage && cp package.json package-lock.json serve.mjs /tmp/stage/
cp -r server dist /tmp/stage/ && cd /tmp/stage
npm ci --omit=dev --ignore-scripts      # found 0 vulnerabilities
KAAGAZ_HOST=0.0.0.0 KAAGAZ_PORT=3000 node serve.mjs
```

```
Kaagaz Saathi is ready at http://0.0.0.0:3000/
```

| Request | Result |
| --- | --- |
| the compose healthcheck command | `health 200 true` |
| `/`, `/lookup.html`, `/round2.html` | 200, 200, 200 |
| `/app.mjs`, `/styles.css`, `/content.mjs` | 200 |
| `/ocr/lang/eng.traineddata.gz`, `/ocr/tesseract.min.js` | 200, 200 |
| `/audio/hi/confirm-status-defective.mp3` | 200 |
| `/api/directory?source=scholarships` | 200, real JSON from `scholarships.gov.in` |

No key, token or `.env` file is read at runtime — `grep -rn process.env dist
server serve.mjs` finds only `KAAGAZ_PORT` and `KAAGAZ_HOST`.

**Real container run — green.** `.github/workflows/judge-start.yml` runs on every
push to a clean `ubuntu-latest` runner with no `.env` and no secrets. On commit
`1fc9264` ([run 46486080500](https://github.com/WANAONTOP/kaagaz-saathi/actions/runs/46486080500))
every step passed:

```
4  Unit, content and dialogue state-machine tests      success
5  The compose file is valid without any key           success
6  docker compose up --build                           success
7  Serve the app, its content, OCR models and audio    success
8  Install the browser used by the tests               success
9  The scholarship journey in a real browser           success
10 Layout, accessibility, OCR, save/resume and voice   success
11 On-device recognizer with the network blocked       success
12 Live directory lookup (public internet)             success
```

So `docker compose up` from a fresh clone, with no keys, is verified — by CI,
because this sandbox cannot create containers. The on-device recognizer step is
non-blocking (it passed here; a runner has no audio device on other days).

## 2. Tests

```sh
npm test
```

```
# tests 65
# pass 65
# fail 0
```

```sh
npm run test:browser     # server on :4177
```

```
# tests 20
# pass 20
# fail 0
ok 16 - the home screen speaks the prompt in every language and keeps large tap targets
ok 17 - typing the problem shows the three portal-status choices, and Rejected goes to the helpdesk
ok 18 - a wrong read-back is corrected out loud and lands on the helpdesk
ok 19 - one unclear word is asked about, and after two tries the app offers tap, type and photo
ok 20 - the microphone stays off while the app is reading aloud
```

## 3. Checklist walk-through (what each item was checked with)

| Checklist item | How it was checked | Result |
| --- | --- | --- |
| `docker compose up` from a fresh clone, no keys | compose config + Dockerfile stages replayed on a clean clone; CI job for the real run | stage run ✅, real container ⏳ not runnable here |
| Full scholarship flow: voice + tap + typed | `tests/spec.test.mjs` (typed, tap), `tests/browser.test.mjs` #11/#13 (voice with fake mic), `tests/dialogue.test.mjs` | ✅ |
| Rejected correction → helpdesk | `tests/spec.test.mjs` #17/#18 — asserts the link is `https://scholarships.gov.in/nsphelpdesk` | ✅ |
| Ration/pension gating question first | `tests/dialogue.test.mjs`, `tests/browser.test.mjs` #9 | ✅ |
| 4 languages, UI + spoken output | spec #16 (4 UI strings), clip audit for en/hi/ta/bn, `node tools/generate-audio.mjs --missing` | ✅ all clips present |
| Unclear word + 2-failure fallback | spec #19, dialogue test "one unclear word…" | ✅ |
| Mic pauses during playback | spec #20 (`speechSynthesis` path) and #13 (`overlap === 0` on the recorded-clip path) | ✅ |
| Automated dialogue tests | `npm test` → `tests/dialogue.test.mjs` | ✅ 65 pass |
| README + demo script | `README.md`, `DEMO.md` | ✅ |
| Pitch deck content | `PITCH.md` | ✅ |
| Live deploy link | not deployed — no platform credential in the sandbox | ❌ |

## 4. Live-source check

Each official URL in `content/guidance.json` was requested on 2026-11-30; all nine
returned HTTP 200. Three of them are still marked `"todo": true` in the content
file because the *wording* on the page (question number, menu labels, document
list) has to be confirmed by a human, not just the URL.
