# Kaagaz Saathi — pitch deck content

Build for Bharat, Round 2 · Demo: the scholarship correction flow.
Every claim here is about what the demo actually does; the two figures a judge
might expect (how many students are affected, how much time it saves) are marked
**verify before publishing**, because we have not measured them.

---

## Slide 1 · The problem — a status is not a next step

A student sees **“Defective”** on a scholarship application and does not know whether
to fix something or call someone. A worker who moved states wants to know whether
their existing ration card still works. An older adult preparing pension papers
needs instructions for their state, not a generic checklist.

**Kaagaz Saathi helps people understand what their paperwork says and take one
next step, with the official source in view.**

(*How widespread this is: verify before publishing — we have not measured it.*)

## Slide 2 · Who it is for — three paperwork moments

- **Students reading scholarship notices** start from the status they see, not
  what the app guesses.
- **Workers using a ration card after moving states** are asked whether they
  already hold an NFSA card before any portability guidance.
- **Older adults preparing pension papers** are asked which state they are
  applying in first; the demo covers Bihar specifically.

Mobile-first web app in **English, Hindi, Tamil and Bengali**, with spoken input
and read-aloud guidance where the browser supports them. Large tap choices and
on-screen text keep the flow usable without voice.

## Slide 3 · Live demo — confirm first, then guide

1. The student says **“Meri scholarship mein dikkat hai.”** The app asks what the
   portal shows and offers three large choices: **Defective / Rejected / I'm not sure**.
2. It reads back **“I heard ‘Defective’. Is that right?”** and waits. Nothing is
   acted on before the student agrees.
3. On confirmation it asks what the correction remark says, then reads and shows
   one verified step for opening the correction form — *My Applications → Proceed
   → Fill/Edit Application Form* — with the official source.
   **“Dobara sunao”** repeats the step; **“ho gaya”** advances. The app does not
   make the correction.
4. A correction to **Rejected** — or “I'm not sure” — goes to the official
   helpdesk (email and phone on screen) instead of correction instructions.

**One unclear word** is asked about on its own and the student keeps their place;
after two attempts they can tap, type, or show the notice photo. The microphone
is off whenever the app speaks.

## Slide 4 · What powers it — no API keys to run

- **Voice in and out:** browser Speech Recognition for input, `speechSynthesis`
  for read-aloud; recorded clips in four languages when no local voice exists.
  Availability and quality vary by browser and device.
- **Notice photos:** Tesseract OCR on the device. A scan helps read a notice; it
  cannot verify an application's status.
- **Setup:** `docker compose up`. No key, no account, no card.
- **Handoff:** official portals handle sign-in, personal status, corrections and
  submissions. We link, we do not act there.

## Slide 5 · Risks and limits — a guide, not a government portal

Kaagaz Saathi cannot read a personal application status, decide eligibility, or
submit a form. Speech recognition can mishear and OCR can misread a blurry
notice, so the demo reads the status back for confirmation and always keeps tap
choices and text available. On-device OCR does **not** mean voice is processed
on-device or works offline — that depends on the browser.

We publish only verified official links and steps, each with a **last verified**
date shown in the app. If a step or a source has not been checked, it is marked
**“TODO: verify”** in the submission notes instead of being presented as
guidance. For deadlines or amounts that vary by scheme, the app says it has no
verified answer and points at the portal.

## Slide 6 · Launch plan — start with one college help desk

Pilot the scholarship flow with a college scholarship desk, using sample or
redacted notices. Start there because it tests the demo's key decision: can a
student tell **Defective** from **Rejected** and reach the right next step
without a volunteer taking over? Then test ration portability with an RSETI or
Common Service Centre, and Bihar pension guidance with a Bihar CSC.

Measure whether users reach the correct official next step unaided, how long it
takes, how often they correct a speech or OCR error, and where they switch to
taps, ask for help, or stop. Ask each participant to explain what they will do
next in their own words. Break results down by language and input mode.

These are pilot measures, not impact claims. Any statistic about how widespread
the problem is or how much time the app saves: **verify before publishing.**

---

## 6-slide outline (for the deck itself)

1. **“Defective.”** — the word, on a phone, in a language the reader is not fluent in.
2. **Three people, three moments** — student, moved worker, older adult.
3. **The flow, four screens** — gate → read-back → remark → first step with source.
4. **The safety rule** — confirm before acting; Rejected goes to the helpdesk.
5. **Runs anywhere, no keys** — `docker compose up`, on-device OCR, browser voice,
   gov sources with dates; limits stated plainly.
6. **Pilot, measure, expand** — one flow in one place, then ration, with the
   read-back correction rate as the error signal.

## Talking points for the demo video

- The read-back screen is the product: it makes acting on a guess unacceptable.
- Portal words stay in English on purpose — that is what the student sees.
- “I'm not sure” is a valid answer, and it also goes to the helpdesk.
- The practice notice contains no personal data, so judges can try it.
- Every step carries a government URL and a last-verified date.
