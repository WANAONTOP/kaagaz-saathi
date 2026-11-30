import test from 'node:test';
import assert from 'node:assert/strict';
import { resolve } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const pw = process.env.KAAGAZ_PLAYWRIGHT_PATH
  ? pathToFileURL(resolve(process.env.KAAGAZ_PLAYWRIGHT_PATH)).href : 'playwright-core';
const { chromium } = await import(pw);
const origin = process.env.KAAGAZ_PREVIEW_URL ?? 'http://127.0.0.1:4177/';
const recording = fileURLToPath(new URL('./fixtures/student.wav', import.meta.url));

test('a spoken defective application reaches the official correction steps without a network speech service', {timeout:110000}, async () => {
  const browser = await chromium.launch({args: [
    '--use-fake-ui-for-media-stream', '--use-fake-device-for-media-stream',
    '--use-file-for-fake-audio-capture=' + recording
  ]});
  try {
    const page = await browser.newPage({permissions:['microphone']});
    await page.route('**/*', route => {
      const url = new URL(route.request().url());
      if (url.origin === new URL(origin).origin || ['data:', 'blob:'].includes(url.protocol)) return route.continue();
      return route.abort();
    });
    await page.goto(origin);
    assert.ok(await page.isChecked('#local-voice'), 'first visit defaults to device speech');
    await page.click('#mic');
    await page.waitForFunction(() => /scholarship/i.test(document.querySelector('#message').value), null, {timeout:90000});
    const heard = await page.inputValue('#message');
    console.log('Local recognizer heard:', heard);
    // Dictation lands in the editable box, so the student can fix it first.
    await page.click('#submit');
    // The recognized status is read back before any step is shown.
    const readback = page.getByRole('button', { name: 'Yes, that’s right', exact: true });
    if (await readback.count()) await readback.click();
    await page.getByRole('heading', { name: /correction remark/i }).waitFor();
    await page.getByRole('button', { name: 'A field in the scheme form' }).click();
    assert.match(await page.locator('#reply').innerText(), /Fill\/Edit Application Form/);
    assert.match(await page.locator('#reply a').first().getAttribute('href'),
      /^https:\/\/scholarships\.gov\.in\/public\/faq\//);
  } finally {
    await browser.close();
  }
});
