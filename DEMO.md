# 3-minute demo script

Record at 390 px width (phone or responsive mode) so the large buttons read
well. Speak slowly; the app is supposed to sound patient.

**Before recording**

```sh
docker compose up --build      # then open http://localhost:3000/
```

- Chrome or Edge, microphone allowed, **Language: English**.
- Have the practice notice ready: it is at the bottom of the home screen
  (*Open a practice notice*) and at `dist/practice-notice.png`.
- Close other tabs so no notification sound interrupts the voice.

---

### 0:00 – 0:20 · The problem, over the home screen

> “In India, a scholarship notice says one English word — *Defective* — and that
> word decides whether a student gets money this year. The student may read
> Hindi, may be on a phone, may not know what the portal wants. Kaagaz Saathi
> takes that paperwork and turns it into one next step, in their language, from
> an official source.”

Point at the screen: language selector, **Where are you stuck?**, one big
**Tap to speak** button.

### 0:20 – 0:45 · Speak the problem

Tap **Tap to speak**, allow the microphone (do this once before recording so the
permission prompt is not in the video). Say:

> “Meri scholarship mein dikkat hai.”

The app asks, out loud and on screen: **“What does the portal status say?”** with
three large buttons. Say the point out loud:

> “Three choices only. Defective, Rejected, or I'm not sure. No forms, no jargon.”

### 0:45 – 1:10 · The safety rule

Say:

> “Defective dikha raha hai.”

The app reads it back: **“I heard ‘Defective’. Is that right?”**

> “This is the part that matters. A rejected application and a defective one
> need opposite actions. So it never acts on a guess — it reads the word back
> and waits. If I had said rejected, it goes to the official helpdesk instead.”

Tap **No — it says Rejected** for two seconds to show the helpdesk screen, then
**Start over** and repeat the Defective path (or record the two takes and cut).

### 1:10 – 1:50 · The correction remark and the first step

Confirm with **Yes, that's right**. The app asks what the remark says. Say:

> “Scheme form mein course year galat hai.”

Hear it read the first step, then show the same instruction in large text with
**Official source** and **Last verified 2026-11-30**.

> “One step at a time, read aloud, with the official link. Say *dobara sunao* to
> hear it again, *ho gaya* when it is done.” Say **“dobara sunao”**, let it
> repeat, then say **“ho gaya”** and let the checklist advance.

### 1:50 – 2:15 · When the phone mishears

Type (or say) something garbled:

> “portal par defektiv likha hai”

The app asks about that one word — **“I didn't catch the word ‘defektiv’”** — and
keeps the three choices on screen. Submit the same line again: after two tries
it offers **tap**, **type** and **photo**, and the conversation continues from
the same place.

> “Nothing restarts. The student never loses their place.”

### 2:15 – 2:35 · The other two people we built for

Tap the **Ration after moving** example: the first question is *“Do you already
have an NFSA ration card?”* — portability guidance only after that. Then **Pension
paperwork**: the first question is *“Which state is the pension application for?”*
— and Bihar gets Bihar's steps.

### 2:35 – 2:50 · Four languages, same flow

Switch the language to **हिन्दी**, then **தமிழ்**, then **বাংলা**. The prompt, the
choices and the read-back change; the portal words (*Defective*, *Rejected*)
stay in English because that is what the portal shows.

### 2:50 – 3:00 · Close

> “On the device: the notice photo is read by OCR in the browser, no upload to
> our servers, no key, no account. One command starts it:
> `docker compose up`. This is one flow done properly, not a product — and it is
> the flow that stops a student from pressing the wrong button.”

End on the first-step screen.

---

## Backup plan if the microphone misbehaves on the day

The typed path is the same conversation: type **“Meri scholarship mein dikkat
hai”**, press **Get next step**, and click the three buttons. The voice-specific
claims are: read-aloud, *dobara sunao* / *ho gaya*, and the microphone pausing
during playback — demonstrate at least one of those by clicking **Listen** on a
step and pointing out that the microphone is off while it speaks.

## Shot list (for editing)

1. Home, 4 s, hold on the prompt.
2. Gate with three choices, 6 s.
3. Read-back, 6 s.
4. Helpdesk screen, 3 s.
5. First step with source + last verified, 8 s.
6. Unclear word then fallback card, 8 s.
7. Ration gate, 3 s. Pension gate, 3 s.
8. Language switch, 4 s.
9. Final step card, 3 s.
