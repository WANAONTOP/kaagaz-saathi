import assert from 'node:assert/strict';
import { test } from 'node:test';
import { createRequire } from 'node:module';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';

const require = createRequire(import.meta.url);
const playwright = process.env.KAAGAZ_PLAYWRIGHT_PATH ?
  pathToFileURL(resolve(process.env.KAAGAZ_PLAYWRIGHT_PATH)).href : 'playwright-core';
const { chromium } = await import(playwright);
const address = new URL('./', process.env.KAAGAZ_PREVIEW_URL ?? 'http://127.0.0.1:4177/').href;
let browser;

test.before(async () => { browser = await chromium.launch(); });
test.after(() => browser?.close());

async function session(action, options = {}) {
  const context = await browser.newContext({ ...options, permissions: [] });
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

const click = (page, name, root = page) => root.getByRole('button', { name, exact: true }).click();
const waitText = (page, text, root = page) => root.getByText(text, { exact: false }).first().waitFor();

test('the home screen speaks the prompt in every language and keeps large tap targets', async () => {
  await session(async (page) => {
    await page.goto(address);
    const prompt = page.getByRole('heading', { level: 1 });
    assert.equal(await prompt.innerText(), 'Where are you stuck?');
    const box = await page.locator('#mic').boundingBox();
    assert.ok(box.height >= 64, 'the speak button is a large target: ' + box.height);
    const labels = {
      en: ['Where are you stuck?', 'Tap to speak'],
      hi: ['आप कहाँ अटके हैं?', 'बोलने के लिए दबाएँ'],
      ta: ['எங்கே சிக்கல்?', 'பேசத் தட்டுங்கள்'],
      bn: ['কোথায় আটকে আছেন?', 'বলতে ট্যাপ করুন']
    };
    for (const [lang, [heading, mic]] of Object.entries(labels)) {
      await page.locator('#language').selectOption(lang);
      assert.equal(await prompt.innerText(), heading, lang);
      assert.equal((await page.locator('#mic-label').innerText()).trim(), mic, lang);
      assert.equal(await page.locator('#submit').innerText(), {
        en: 'Get next step', hi: 'अगला कदम जानें', ta: 'அடுத்த படியைப் பெறுங்கள்', bn: 'পরের ধাপ দেখুন'
      }[lang], lang);
    }
  }, { viewport: { width: 390, height: 844 } });
});

test('typing the problem shows the three portal-status choices, and Rejected goes to the helpdesk', async () => {
  await session(async (page) => {
    await page.goto(address);
    await page.fill('#message', 'Meri scholarship mein dikkat hai');
    await page.click('#submit');
    const reply = page.locator('#reply');
    await waitText(page, 'What does the portal status say', reply);
    const choices = await reply.locator('.choices button').allInnerTexts();
    assert.deepEqual(choices, ['Defective', 'Rejected', 'I’m not sure']);
    await click(page, 'Rejected', reply);
    await waitText(page, 'Check your exact application status', reply);
    assert.equal(await reply.locator('a.source-link').getAttribute('href'), 'https://scholarships.gov.in/nsphelpdesk');
    assert.match(await reply.locator('a[href^="tel:"]').innerText(), /0120/);
  });
});

test('a wrong read-back is corrected out loud and lands on the helpdesk', async () => {
  await session(async (page) => {
    await page.goto(address);
    await page.fill('#message', 'Meri scholarship mein dikkat hai');
    await page.click('#submit');
    const reply = page.locator('#reply');
    await click(page, 'Defective', reply);
    await waitText(page, 'I heard “Defective”. Is that right?', reply);
    await page.fill('#message', 'Nahi, rejected');
    await page.click('#submit');
    await waitText(page, 'Check your exact application status', reply);
    assert.equal(await reply.locator('a.source-link').getAttribute('href'), 'https://scholarships.gov.in/nsphelpdesk');
  });
});

test('one unclear word is asked about, and after two tries the app offers tap, type and photo', async () => {
  await session(async (page) => {
    await page.goto(address);
    await page.fill('#message', 'Meri scholarship mein dikkat hai');
    await page.click('#submit');
    const reply = page.locator('#reply');
    const feedback = (text) => waitText(page, text, reply);

    await page.fill('#message', 'portal par defektiv likha hai');
    await page.click('#submit');
    await feedback('I didn’t catch the word “defektiv”');
    assert.equal(await reply.locator('.choices button').count(), 3, 'the choices stay on screen');

    await page.fill('#message', 'phir se defektiv likha hai');
    await page.click('#submit');
    await waitText(page, 'Let’s try another way', reply);
    for (const name of ['Type it instead', 'Show the notice photo']) {
      assert.equal(await reply.getByRole('button', { name, exact: true }).count(), 1, name);
    }

    // The place was kept: tapping the answer continues the same conversation.
    await click(page, 'Defective', reply);
    await waitText(page, 'I heard “Defective”. Is that right?', reply);
    await click(page, 'Yes, that’s right', reply);
    await waitText(page, 'What does the correction remark ask you to change?', reply);
  });
});

test('the microphone stays off while the app is reading aloud', async () => {
  await session(async (page) => {
    await page.addInitScript(() => {
      const v = window.vt = { mic: false, sound: null, overlap: 0, utterance: null };
      window.SpeechRecognition = class {
        start() { if (v.sound) v.overlap += 1; v.mic = true; }
        stop() {}
        abort() { v.mic = false; }
      };
      window.SpeechSynthesisUtterance = class { constructor(text) { this.text = text; } };
      Object.defineProperty(window, 'speechSynthesis', {
        configurable: true,
        value: {
          getVoices: () => [{ lang: 'en-IN', localService: true }],
          speak(utterance) { v.sound = utterance; v.utterance = utterance; },
          cancel() { v.sound = null; }
        }
      });
    });
    await page.goto(address);
    await page.locator('#voice-mode').check();
    await page.locator('#local-voice').uncheck();
    await page.locator('#mic').click();
    // Playback has started and the microphone has not.
    assert.equal(await page.evaluate(() => !!window.vt.sound), true);
    assert.equal(await page.evaluate(() => window.vt.mic), false);
    const end = () => page.evaluate(() => {
      const active = window.vt.utterance;
      window.vt.sound = null;
      active.onend();
    });
    // Prompt, then the privacy reminder: still speaking, still not listening.
    await end();
    assert.equal(await page.evaluate(() => !!window.vt.sound), true);
    assert.equal(await page.evaluate(() => window.vt.mic), false, 'the second line also holds the microphone');
    await end();
    assert.equal(await page.evaluate(() => window.vt.mic), true, 'listening resumes after playback');
    await page.evaluate(() => { window.vt.mic = false; });
    assert.equal(await page.evaluate(() => window.vt.overlap), 0, 'speech and microphone never overlap');
  });
});
