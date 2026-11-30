# Kaagaz Saathi — pitch deck content

Build for Bharat, Round 2 · Theme: public infrastructure and civic services ·
Demo: the scholarship correction flow.

---

## Slide 1 · The sentence that decides a year

> “Application Status: **Defective**.”

One English word on a government portal decides whether a student gets a
scholarship this year. The portal assumes the reader knows that *Defective* means
“you may fix it and resubmit”, that *Rejected* means “go to the helpdesk”, and
which of the two their application shows. Most first-generation students opening
that page do not — and the wrong next step can cost them the cycle.

**Kaagaz Saathi reads the paperwork with them, confirms what it understood, and
gives one next step in their language, with the official source.**

(*Any statistic about how many students this affects needs a source before it
goes on the slide — we have not measured it ourselves, so the deck states the
situation, not a number.*)

## Slide 2 · Who we built it for

| Person | Moment | What they need |
| --- | --- | --- |
| Student, 19, first in the family to apply | Portal says *Defective* | Know what the remark means, and which screen to open |
| Worker who moved states | Ration card from home state | Know whether their NFSA card works where they now live |
| Older adult in Bihar, 63 | Preparing pension papers | Know which documents, and where the official form is |

What they share: a phone, a language other than English, low trust in forms,
and no one to ask. Not “digital literacy” — *decision* literacy.

## Slide 3 · How it works, in one flow

1. Say **“Meri scholarship mein dikkat hai.”**
2. App: **“What does the portal status say?”** — Defective / Rejected / I'm not sure.
3. **“I heard ‘Defective’. Is that right?”** — nothing happens until the student
   agrees; a correction to *Rejected* goes to the official helpdesk.
4. **“What does the correction remark say?”** → **“Scheme form mein course year
   galat hai.”**
5. App reads and shows the first verified step — *My Applications → Proceed →
   Fill/Edit Application Form* — with the official NSP link, a last-verified
   date, and **“dobara sunao” / “ho gaya”** to repeat or tick it off.

Safety rule: **the status is confirmed by read-back before any action.** Acting
on “Rejected” with a correction checklist is worse than saying nothing.

Robustness: one unclear word is asked about on its own, the place is kept, and
after two failures the student can tap, type, or show the notice photo. The
microphone pauses whenever the app speaks.

## Slide 4 · What it depends on (be honest)

| Dependency | Why it matters | What happens without it |
| --- | --- | --- |
| Browser Web Speech API (`SpeechRecognition`) | Free voice input, no key | Typing and photo still work |
| `speechSynthesis` + recorded clips in the repo | Spoken guidance | Text guidance, recorded prompts |
| tesseract.js, on device | Read a notice photo without uploading | Type the words instead |
| Official `*.gov.in` pages | Every instruction's source | We link out, never guess |
| Signed-in portals | Personal status, submission | The student reads the status; we confirm it |

We do **not** need an LLM API, an account, or a card to run: `docker compose up`
on a clean machine, no keys. That is a deliberate constraint — a tool for Bharat
cannot depend on a per-request bill.

## Slide 5 · Risks, and how we handle them

- **A wrong instruction is worse than none.** Every step has a gov URL and a
  last-verified date; sources we have not confirmed carry a visible “Source to be
  verified” marker, and those are listed in the README.
- **Speech in Indian accents and code-mixing.** Portal words stay in English
  inside Hindi/Tamil/Bengali sentences; unclear words are repaired, not replaced.
- **Privacy.** Photos and transcripts stay in the tab; identifiers are masked
  before they reach speech or storage. Nothing is uploaded to us.
- **Not a government service.** We route to the issuer for every decision and
  say so on screen.

## Slide 6 · Launch plan

**Weeks 0–4 · One flow, one place.** Pilot with a college scholarship cell and a
CSC (Common Service Centre) in Bihar. Measure: share of sessions that reach a
verified first step, and share where the read-back was corrected (that is our
error rate, and our best learning signal).

**Weeks 4–8 · Second journey.** Ration portability with a workers' helpline;
add the state-level pointers we already link to.

**Weeks 8–12 · Trust and reach.** Publish the content file as a reviewable
artefact (every source, every date), add Hindi-first onboarding, and get a
partner to confirm the TODO sources before scaling the wording.

**Not in this build:** authenticated status lookups, payments, offline voice in
Hindi/Tamil/Bengali, and any claim about eligibility.

---

## 6-slide outline for the deck

1. **“Defective.”** — the one word, on a phone, in a language the reader is not
   fluent in.
2. **Three people, three moments** — student, moved worker, older adult.
3. **The flow, four screens** — gate → read-back → remark → first step with source.
4. **The safety rule** — why we confirm before acting; Rejected goes to the helpdesk.
5. **Runs anywhere, no keys** — `docker compose up`, on-device OCR, browser voice,
   gov sources with dates.
6. **Pilot, measure, expand** — one flow in one place, then ration, with the error
   rate from read-back corrections as the metric.

## Talking points for the demo video

- The read-back screen is the product: it is what makes acting on a guess
  unacceptable.
- Portal words stay in English on purpose — that is what the student sees.
- “I'm not sure” is a valid answer, and it also goes to the helpdesk.
- The practice notice contains no personal data, so judges can try it.
