import assert from 'node:assert/strict';
import { test } from 'node:test';
import { mkdir } from 'node:fs/promises';
import { createRequire } from 'node:module';
import { resolve, sep } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const require = createRequire(import.meta.url);
const playwright = process.env.KAAGAZ_PLAYWRIGHT_PATH ?
  pathToFileURL(resolve(process.env.KAAGAZ_PLAYWRIGHT_PATH)).href : 'playwright-core';
const { chromium } = await import(playwright);
const address = new URL('./', process.env.KAAGAZ_PREVIEW_URL ?? 'http://127.0.0.1:4177/').href;
const screenshotDir = process.env.KAAGAZ_TEST_OUTPUT ?
  pathToFileURL(resolve(process.env.KAAGAZ_TEST_OUTPUT) + sep) : new URL('../.qa/', import.meta.url);
const practiceFile = fileURLToPath(new URL('../dist/practice-notice.png', import.meta.url));
const axeFile = process.env.KAAGAZ_AXE_PATH ?? require.resolve('axe-core/axe.min.js');
let browser;

test.before(async () => {
  await mkdir(screenshotDir, { recursive: true });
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

const click = (page, name, root = page) => root.getByRole('button', { name, exact: true }).click();
// The safety rule in the UI: name a status, then confirm the read-back.
async function confirmDefective(page, root = page) {
  // The example text already names Defective, so it lands on the read-back;
  // a typed problem statement lands on the three-choice gate instead.
  const gate = page.getByRole('button', { name: 'Defective', exact: true });
  if (await gate.count()) await gate.click();
  await click(page, 'Yes, that’s right', root);
}
const waitText = (page, text, root = page) => root.getByText(text, { exact: false }).first().waitFor();

test('desktop and 360px mobile layout, including the long Tamil UI', async () => {
  await session({ viewport: { width: 1440, height: 900 } }, async (page) => {
    await page.goto(address);
    await page.getByRole('heading', { name: 'Where are you stuck?' }).waitFor();
    await page.locator('.examples-list button').last().waitFor();
    await page.screenshot({ path: fileURLToPath(new URL('desktop.png', screenshotDir)), fullPage: true });
    assert.equal(await page.locator('.examples-list button').count(), 3);

    await page.setViewportSize({ width: 360, height: 800 });
    await page.screenshot({ path: fileURLToPath(new URL('mobile.png', screenshotDir)), fullPage: true });
    assert.equal(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), true);
    await page.locator('#language').selectOption('ta');
    await page.locator('[data-sample="ration"]').click();
    await page.locator('.choices button').first().click();
    await page.getByRole('link', { name: /மேரா ரேஷன்/ }).waitFor();
    await page.screenshot({ path: fileURLToPath(new URL('mobile-tamil-result.png', screenshotDir)), fullPage: true });
    assert.equal(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), true);
  });
});

test('automated accessibility checks on home, advice, and saved case dialog', async () => {
  await session({ viewport: { width: 360, height: 800 } }, async (page) => {
    await page.goto(address);
    await page.locator('[data-sample="scholarship"]').waitFor();
    await page.addScriptTag({ path: axeFile });
    const audit = () => page.evaluate(async () => {
      const result = await axe.run({ runOnly: { type: 'tag', values: ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa'] } });
      return result.violations.map(({ id, nodes }) => ({ id, nodes: nodes.map((item) => item.target) }));
    });
    assert.deepEqual(await audit(), []);
    await page.locator('[data-sample="scholarship"]').click();
    await confirmDefective(page);
    await click(page, 'A field in the scheme form');
    await click(page, 'Save step');
    assert.deepEqual(await audit(), []);
    await page.locator('#saved-open').click();
    assert.deepEqual(await audit(), []);
  });
});

test('scholarship checklist can save, resume, advance, share, and remove', async () => {
  await session({ viewport: { width: 1280, height: 850 } }, async (page) => {
    await page.goto(address);
    await page.locator('[data-sample="scholarship"]').click();
    const reply = page.locator('#reply');
    await confirmDefective(page, reply);
    await click(page, 'A field in the scheme form', reply);
    await waitText(page, 'Open the form for editing', reply);
    assert.match(await reply.locator('a.source-link').getAttribute('href'), /scholarships\.gov\.in/);
    await click(page, 'Save step', reply);
    assert.equal(await page.evaluate(() => JSON.parse(localStorage.getItem('kaagaz-saathi.cases.v1'))[0].completed), 0);
    await click(page, 'I’ve done this', reply);
    await waitText(page, 'Make the requested correction and submit', reply);
    await page.screenshot({ path: fileURLToPath(new URL('resumed-step.png', screenshotDir)), fullPage: true });
    await page.reload();
    await page.locator('#saved-open').click();
    await click(page, 'Continue', page.locator('#saved-dialog'));
    await waitText(page, 'Make the requested correction and submit', reply);
    await click(page, 'Share checklist', reply);
    assert.match(await page.inputValue('#share-text'), /Update the field named/);
    assert.match(await page.inputValue('#share-text'), /scholarships\.gov\.in/);
    const shareUrl = new URL(await page.locator('#share-whatsapp').getAttribute('href'));
    assert.equal(shareUrl.origin, 'https://wa.me');
    assert.equal(shareUrl.searchParams.get('text'), await page.inputValue('#share-text'));
    await click(page, 'Close', page.locator('#share-dialog'));
    await click(page, 'I’ve done this', reply);
    await waitText(page, 'Checklist complete', reply);
    await page.locator('#saved-open').click();
    await click(page, 'Remove', page.locator('#saved-dialog'));
    await waitText(page, 'No saved steps yet.', page.locator('#saved-dialog'));
  });
});

test('reads a real image locally, routes the extracted text, and rejects malformed image files', async () => {
  await session({}, async (page, context) => {
    const crossOrigin = [];
    await context.route('**/*', async (route) => {
      const url = new URL(route.request().url());
      if (url.origin === new URL(address).origin || url.protocol === 'blob:') await route.continue();
      else {
        crossOrigin.push(url.origin);
        await route.abort();
      }
    });
    await page.goto(address);
    await page.locator('#image-upload').setInputFiles(practiceFile);
    await page.getByText('Photo read. Check the text').waitFor({ timeout: 32_000 });
    assert.match(await page.inputValue('#message'), /course year/i);
    await click(page, 'Get next step');
    // A notice that names a portal status is read back before any step is shown.
    const readback = page.getByRole('button', { name: 'Yes, that’s right', exact: true });
    if (await readback.count()) await readback.click();
    await waitText(page, 'Open the form for editing');
    await waitText(page, 'The remark you shared mentions the course year.');
    await click(page, 'Save step');
    const record = await page.evaluate(() => localStorage.getItem('kaagaz-saathi.cases.v1'));
    assert.match(record, /"detail":"course-year"/);
    assert.doesNotMatch(record, /Fictional|Correct the course year in/);
    await page.locator('#image-upload').setInputFiles({ name: 'broken.jpg', mimeType: 'image/jpeg', buffer: Buffer.from('not an image') });
    await waitText(page, 'The text wasn’t clear enough');
    assert.deepEqual(crossOrigin, []);
  });
});

test('can read a printed Tamil test image with the selected script model', async () => {
  await session({}, async (page) => {
    await page.goto(address);
    await page.locator('#language').selectOption('ta');
    const data = await page.evaluate(() => {
      const canvas = document.createElement('canvas');
      canvas.width = 1280;
      canvas.height = 430;
      const ctx = canvas.getContext('2d');
      ctx.fillStyle = 'white';
      ctx.fillRect(0, 0, 1280, 430);
      ctx.fillStyle = 'black';
      ctx.font = '52px "Nirmala UI", sans-serif';
      ctx.fillText('பயிற்சி அறிவிப்பு', 60, 90);
      ctx.fillText('உதவித்தொகை விண்ணப்பம்', 60, 205);
      ctx.fillText('திட்டம் சார்ந்த திருத்தம்', 60, 325);
      return canvas.toDataURL('image/png').split(',')[1];
    });
    await page.locator('#image-upload').setInputFiles({ name: 'tamil-fixture.png', mimeType: 'image/png', buffer: Buffer.from(data, 'base64') });
    await page.getByText('படம் படிக்கப்பட்டது.').waitFor({ timeout: 35_000 });
    assert.match(await page.inputValue('#message'), /உதவித்தொகை|விண்ணப்பம்/u);
    await page.locator('#submit').click();
    await page.locator('#reply').getByText(/திட்ட விண்ணப்பப் படிவத்தில்|திருத்தக் குறிப்பில்|தளத்தில் நிலை/).waitFor();
  });
});

test('a new rejected status overrides a request to repeat the previous correction', async () => {
  await session({}, async (page) => {
    await page.goto(address);
    await page.locator('[data-sample="scholarship"]').click();
    await confirmDefective(page);
    await click(page, 'A field in the scheme form');
    await page.locator('#message').fill('Now it says rejected. What next?');
    await page.locator('#submit').click();
    await waitText(page, 'Check your exact application status', page.locator('#reply'));
    assert.equal(await page.locator('#reply a.source-link').getAttribute('href'), 'https://scholarships.gov.in/nsphelpdesk');
  });
});

test('a low-contrast compressed notice is readable, identifiers are masked, and OCR loads on demand', async () => {
  await session({ viewport: { width: 375, height: 812 } }, async (page) => {
    const requests = [];
    page.on('request', (req) => requests.push(new URL(req.url()).pathname));
    await page.goto(address, { waitUntil: 'networkidle' });
    assert.ok(!requests.some((path) => /\/ocr\/|\/audio\//u.test(path)));
    const data = await page.evaluate(() => {
      const canvas = document.createElement('canvas');
      canvas.width = 1200;
      canvas.height = 360;
      const ctx = canvas.getContext('2d');
      ctx.fillStyle = '#bcbcbc';
      ctx.fillRect(0, 0, canvas.width, canvas.height);
      ctx.fillStyle = '#898989';
      ctx.font = '44px Arial';
      ctx.fillText('NSP Scholarship: scheme section', 45, 85);
      ctx.fillText('Correct the course year.', 45, 180);
      ctx.fillText('OTP: 123456', 45, 280);
      return canvas.toDataURL('image/jpeg', 0.43).split(',')[1];
    });
    await page.locator('#image-upload').setInputFiles({ name: 'compressed.jpg', mimeType: 'image/jpeg', buffer: Buffer.from(data, 'base64') });
    await page.getByText('Photo read. Check the text').waitFor({ timeout: 35000 });
    const transcript = await page.inputValue('#message');
    assert.match(transcript, /course year/i);
    assert.match(transcript, /••••/);
    assert.doesNotMatch(transcript, /123456/);
    assert.ok(requests.some((path) => path.includes('eng.traineddata')));
    assert.ok(!requests.some((path) => /(?:hin|tam|ben)\.traineddata/u.test(path)));
  });
});

test('finding a scholarship remark continues the saved case instead of completing it', async () => {
  await session({}, async (page) => {
    await page.goto(address);
    const reply = page.locator('#reply');
    await page.locator('[data-sample="scholarship"]').click();
    await confirmDefective(page, reply);
    await click(page, 'I’m not sure', reply);
    await click(page, 'Save step', reply);
    await click(page, 'I found the remark', reply);
    await waitText(page, 'What does the correction remark ask', reply);
    await click(page, 'A field in the scheme form', reply);
    await waitText(page, 'Open the form for editing', reply);
    assert.deepEqual(await page.evaluate(() => JSON.parse(localStorage.getItem('kaagaz-saathi.cases.v1')).map(({ guideId, completed }) =>
      [guideId, completed])), [['scholarship-scheme', 0]]);
  });
});

test('pension jurisdiction and ration route avoid sending users to the wrong service', async () => {
  await session({}, async (page) => {
    await page.goto(address);
    const reply = page.locator('#reply');
    await page.locator('[data-sample="pension"]').click();
    await click(page, 'Another state or territory', reply);
    await waitText(page, 'Find the pension rules for your state', reply);
    assert.equal(await reply.locator('.source-link').getAttribute('href'), 'https://www.myscheme.gov.in/');
    await page.locator('[data-sample="pension"]').click();
    await click(page, 'Bihar', reply);
    await waitText(page, 'bank passbook', reply);
    await page.locator('[data-sample="ration"]').click();
    await click(page, 'Yes, I have one', reply);
    await waitText(page, 'Find an enabled Fair Price Shop', reply);
    await click(page, 'I’ve done this', reply);
    await waitText(page, 'Ask to use your existing NFSA card', reply);
    await page.locator('#message').fill('When is the deadline?');
    await click(page, 'Get next step');
    await waitText(page, 'I don’t have a verified deadline');
  });
});

test('actual prerecorded Hindi audio loads and plays', async () => {
  await session({}, async (page) => {
    await page.addInitScript(() => {
      const RealAudio = window.Audio;
      window.Audio = function (source) {
        const recording = new RealAudio(source);
        recording.addEventListener('playing', () => document.body.dataset.audioPlayed = 'true');
        return recording;
      };
      window.speechSynthesis.getVoices = () => [];
    });
    await page.goto(address);
    await page.locator('#language').selectOption('hi');
    await page.locator('[data-sample="scholarship"]').click();
    // The Hindi sample names डिफेक्टिव, so the first spoken reply is the read-back.
    const mp3 = page.waitForResponse((res) => /\/audio\/hi\/(question-scholarshipStatus|confirm-status-defective)\.mp3$/u.test(res.url()) && res.ok());
    await page.locator('[data-listen]').click();
    await mp3;
    await page.waitForFunction(() => document.body.dataset.audioPlayed === 'true');
    await click(page, 'आवाज़ रोकें');
  });
});

test('mic events update the editable transcript and use the selected locale', async () => {
  await session({}, async (page) => {
    await page.addInitScript(() => {
      window.SpeechRecognition = class {
        start() {
          document.body.dataset.recognitionLocale = this.lang;
          queueMicrotask(() => {
            this.onresult({ results: [[{ transcript: 'मेरी छात्रवृत्ति का आवेदन डिफेक्टिव है' }]] });
            this.onend();
          });
        }
        stop() {}
        abort() {}
      };
      window.speechSynthesis.getVoices = () => [];
    });
    await page.goto(address);
    await page.locator('#language').selectOption('hi');
    await page.locator('#mic').click();
    assert.equal(await page.locator('body').getAttribute('data-recognition-locale'), 'hi-IN');
    assert.match(await page.inputValue('#message'), /छात्रवृत्ति/);
    await page.locator('#submit').click();
    // The spoken status is read back in Hindi before any correction step.
    await waitText(page, 'मैंने “Defective” सुना');
    await click(page, 'हाँ, सही है');
    await waitText(page, 'सुधार की टिप्पणी में क्या बदलने');
    await page.locator('.choices button').first().click();
    await waitText(page, 'सुधार के लिए फ़ॉर्म खोलें');
  });
});

test('a stalled microphone times out and the text fallback stays usable', async () => {
  await session({}, async (page) => {
    await page.clock.install();
    await page.addInitScript(() => {
      window.SpeechRecognition = class {
        start() {}
        stop() {}
        abort() {}
      };
    });
    await page.goto(address);
    await page.locator('#local-voice').uncheck();
    await page.locator('#mic').click();
    assert.equal(await page.locator('#submit').isDisabled(), true);
    await page.clock.fastForward(12_500);
    await waitText(page, 'Voice input didn’t respond');
    assert.equal(await page.locator('#submit').isEnabled(), true);
    await page.locator('#message').fill('Bihar old-age pension documents');
    await click(page, 'Get next step');
    await waitText(page, 'Compare your documents');
  });
});

test('opt-in conversation confirms, retries and advances without taps or overlapping speech', async () => {
  await session({}, async (page) => {
    await page.addInitScript(() => {
      const v = window.voiceTest = { mic: null, sound: null, overlap: 0, heard: [] };
      window.SpeechRecognition = class {
        start() { if (v.sound || v.mic) v.overlap++; v.mic = this; }
        abort() { v.mic = null; }
      };
      // Exercise the recorded voice fallback. The driver controls utterance end.
      window.speechSynthesis.getVoices = () => [];
      HTMLMediaElement.prototype.play = function () {
        if (v.mic || v.sound) v.overlap++;
        v.sound = this;
        v.heard.push(this.src.split('/').at(-1));
        return Promise.resolve();
      };
      HTMLMediaElement.prototype.pause = function () { if (v.sound === this) v.sound = null; };
    });
    await page.goto(address);
    const finishAudio = () => page.evaluate(() => {
      const active = window.voiceTest.sound;
      window.voiceTest.sound = null;
      active.dispatchEvent(new Event('ended'));
    });
    const say = (text) => page.evaluate((transcript) => {
      window.voiceTest.mic.onresult({ results: [[{ transcript }]] });
    }, text);
    await page.locator('#voice-mode').check();
    await page.locator('#local-voice').uncheck();
    await page.locator('#mic').click();
    await finishAudio();   // spoken prompt
    await finishAudio();   // privacy reminder
    await say('Bihar pension papers. OTP is 123456.');
    assert.doesNotMatch(await page.inputValue('#message'), /123456/);
    assert.match(await page.locator('#input-feedback').innerText(), /Compare your documents/i);
    assert.equal(await page.locator('#reply').isVisible(), false);
    await finishAudio();
    await say('nahi');
    assert.equal(await page.inputValue('#message'), '');
    await finishAudio();
    await say('mere paas NFSA card hai');
    await finishAudio();
    await say('maybe');
    assert.equal(await page.locator('#reply').isVisible(), false);
    await finishAudio();
    await say('haan');
    await waitText(page, 'Step 1', page.locator('#reply'));
    await finishAudio();
    assert.equal(await page.evaluate(() => window.voiceTest.heard.at(-1)), 'voiceStepHint.mp3');
    await finishAudio();
    await say('ho gaya');
    await finishAudio();
    await say('yes');
    await waitText(page, 'Step 2', page.locator('#reply'));
    await finishAudio();
    await finishAudio();
    await say('dobara sunao');
    await finishAudio();
    await say('yes');
    assert.equal(await page.evaluate(() => window.voiceTest.heard.at(-1)), 'ration-existing-1.mp3');
    await page.locator('#mic').click();
    assert.deepEqual(await page.evaluate(() => [!!window.voiceTest.mic, !!window.voiceTest.sound, window.voiceTest.overlap]), [false, false, 0]);
  });
});
