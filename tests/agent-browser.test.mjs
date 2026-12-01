import assert from 'node:assert/strict';
import { test } from 'node:test';
import { mkdir } from 'node:fs/promises';
import { resolve, sep } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const playwright = process.env.KAAGAZ_PLAYWRIGHT_PATH
  ? pathToFileURL(resolve(process.env.KAAGAZ_PLAYWRIGHT_PATH)).href
  : 'playwright-core';
const { chromium } = await import(playwright);
const address = new URL('./', process.env.KAAGAZ_PREVIEW_URL ?? 'http://127.0.0.1:4177/').href;
const shotDir = process.env.KAAGAZ_TEST_OUTPUT
  ? pathToFileURL(resolve(process.env.KAAGAZ_TEST_OUTPUT) + sep)
  : null;
let browser;

test.before(async () => {
  await mkdir(shotDir ?? fileURLToPath(new URL('../.qa/', import.meta.url)), { recursive: true });
  browser = await chromium.launch();
});
test.after(() => browser?.close());

async function session(options, action) {
  const context = await browser.newContext(options);
  const page = await context.newPage();
  const failures = [];
  page.on('pageerror', (error) => failures.push(error.message));
  try {
    await action(page, context);
    assert.deepEqual(failures, [], 'Unhandled page errors');
  } finally {
    await context.close();
  }
}

const reply = (page) => page.locator('#reply');
const shot = (page, name) => shotDir
  ? page.screenshot({ path: fileURLToPath(new URL(name, shotDir)) })
  : Promise.resolve();

test('a typed question gets a composed answer with its official source and date', async () => {
  await session({ viewport: { width: 390, height: 844 } }, async (page) => {
    await page.goto(address);
    await page.fill('#message', 'What does defective mean?');
    await page.click('#submit');
    const card = reply(page);
    await card.locator('.answer-text').waitFor();
    assert.equal(await card.locator('h3').first().innerText(), 'What the status means');
    assert.match(await card.locator('.answer-text').innerText(), /Defective/u);
    assert.match(await card.locator('.answer-text').innerText(), /National Scholarship Portal/u);
    assert.equal(
      await card.locator('a.source-link').getAttribute('href'),
      'https://scholarships.gov.in/public/FAQ/NSP_FAQsORApplicationUsermanul_V2.2.pdf'
    );
    assert.equal((await card.locator('.source-stamp').innerText()).trim(), 'Last verified 2026-11-30');
    await shot(page, 'answer-card.png');

    // The card can hand over to the guided flow, and that flow still asks for
    // the portal status before it changes anything.
    await card.getByRole('button', { name: 'Start the steps', exact: true }).click();
    await page.getByText('What does the portal status say', { exact: false }).waitFor();
    assert.equal(await card.locator('.answer-text').count(), 0);
  });
});

test('a typed Hindi question is answered in Hindi, with its source', async () => {
  await session({ viewport: { width: 390, height: 844 } }, async (page) => {
    await page.goto(address);
    await page.locator('#language').selectOption('hi');
    await page.fill('#message', 'डिफेक्टिव का मतलब क्या है?');
    await page.click('#submit');
    const card = reply(page);
    await card.locator('.answer-text').waitFor();
    assert.equal(await card.locator('h3').first().innerText(), 'स्थिति का मतलब');
    assert.match(await card.locator('.answer-text').innerText(), /[\u0900-\u097f]/u);
    assert.match(await card.locator('a.source-link').getAttribute('href'), /scholarships\.gov\.in/u);
    assert.match(await card.locator('.source-stamp').innerText(), /2026-11-30/u);
  });
});

test('a follow-up question keeps the topic of the conversation', async () => {
  await session({ viewport: { width: 390, height: 844 } }, async (page) => {
    await page.goto(address);
    await page.fill('#message', 'What does defective mean?');
    await page.click('#submit');
    await reply(page).locator('.answer-text').waitFor();
    await page.fill('#message', 'and which documents should I keep ready?');
    await page.click('#submit');
    await page.getByRole('heading', { name: 'Documents to keep ready' }).waitFor();
    assert.match(await reply(page).locator('.answer-text').innerText(), /does not list a separate document checklist/u);
  });
});

test('a free-form turn never bypasses the status read-back', async () => {
  await session({ viewport: { width: 390, height: 844 } }, async (page) => {
    await page.goto(address);
    await page.fill('#message', 'meri scholarship application defective hai');
    await page.click('#submit');
    await reply(page).getByText('I heard “Defective”. Is that right?', { exact: false }).waitFor();
    assert.equal(await reply(page).locator('.answer-text').count(), 0);
  });
});

test('live mode listens turn after turn, shows interim words, and mutes the mic while it speaks', async () => {
  await session({ viewport: { width: 390, height: 844 } }, async (page) => {
    await page.addInitScript(() => {
      const voice = window.voiceTest = { mic: null, sound: null, overlap: 0, said: [], langs: [], utterance: null };
      window.SpeechRecognition = class {
        start() {
          if (voice.sound || voice.mic) voice.overlap += 1;
          voice.mic = this;
          voice.langs.push(this.lang);
          window.lastListener = this;
        }
        abort() { if (voice.mic === this) voice.mic = null; }
        stop() {}
      };
      window.SpeechSynthesisUtterance = class { constructor(text) { this.text = text; } };
      const synth = window.speechSynthesis;
      Object.defineProperty(synth, 'getVoices', { value: () => [{ lang: 'en-IN', localService: true, name: 'Test' }], configurable: true });
      Object.defineProperty(synth, 'speak', {
        configurable: true,
        value(utterance) {
          voice.sound = utterance;
          voice.utterance = utterance;
          voice.said.push(utterance.text);
        }
      });
      Object.defineProperty(synth, 'cancel', { configurable: true, value() { voice.sound = null; } });
    });
    await page.goto(address);
    const finishSpeech = () => page.evaluate(() => {
      const utterance = window.voiceTest.utterance;
      window.voiceTest.utterance = null;
      window.voiceTest.sound = null;
      utterance?.onend?.();
    });
    const say = (text) => page.evaluate((transcript) => {
      window.lastListener.onresult({ results: [[{ transcript }]] });
    }, text);

    await page.locator('#voice-mode').check();
    await page.locator('#local-voice').uncheck();
    await page.locator('#mic').click();
    await finishSpeech(); // spoken prompt
    await finishSpeech(); // privacy reminder
    assert.equal(await page.locator('body').getAttribute('data-voice'), 'live');
    assert.equal(await page.evaluate(() => window.lastListener.lang), 'en-IN');
    assert.equal(await page.evaluate(() => Boolean(window.voiceTest.mic)), true);

    // The interim transcript appears under the microphone before the sentence
    // is final.
    await page.evaluate(() => {
      const result = Object.assign([{ transcript: 'What does defective' }], { isFinal: false });
      window.lastListener.onresult({ results: [result] });
    });
    await page.getByText('Hearing: What does defective', { exact: false }).waitFor();
    assert.equal(await page.locator('#live-transcript').isVisible(), true);

    await say('What does defective mean?');
    await reply(page).locator('.answer-text').waitFor();
    await shot(page, 'live-voice.png');
    assert.equal(await page.locator('#reply h3').first().innerText(), 'What the status means');
    assert.equal(await page.locator('body').getAttribute('data-speaking'), 'true');
    assert.equal(await page.evaluate(() => Boolean(window.voiceTest.mic)), false, 'mic is off while the answer is read');
    assert.match(await page.evaluate(() => window.voiceTest.said.at(-1)), /The portal marks an application Defective/u);
    assert.equal(await page.evaluate(() => window.voiceTest.overlap), 0);

    // When the answer finishes, the microphone comes back for the next turn.
    await finishSpeech();
    await page.waitForFunction(() => Boolean(window.voiceTest.mic));
    assert.equal(await page.evaluate(() => window.voiceTest.langs.at(-1)), 'en-IN');

    // A turn that routes nowhere is retried once in the other language.
    await say('zzz qqq');
    await page.waitForFunction(() => window.voiceTest.said.at(-1)?.includes('Let me listen in'));
    await finishSpeech();
    await page.waitForFunction(() => window.voiceTest.langs.at(-1) === 'hi-IN');
    assert.equal(await page.evaluate(() => Boolean(window.voiceTest.mic)), true);

    // A clean stop leaves no microphone, no sound and no overlap.
    await page.locator('#mic').click();
    assert.deepEqual(
      await page.evaluate(() => [Boolean(window.voiceTest.mic), Boolean(window.voiceTest.sound), window.voiceTest.overlap]),
      [false, false, 0]
    );
    assert.equal(await page.locator('body').getAttribute('data-voice'), 'off');
  });
});
