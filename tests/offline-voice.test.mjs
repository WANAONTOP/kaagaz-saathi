import test from 'node:test';
import assert from 'node:assert/strict';
import { resolve } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const pw = process.env.KAAGAZ_PLAYWRIGHT_PATH
  ? pathToFileURL(resolve(process.env.KAAGAZ_PLAYWRIGHT_PATH)).href : 'playwright-core';
const { chromium } = await import(pw);
const origin = process.env.KAAGAZ_PREVIEW_URL ?? 'http://127.0.0.1:4177/';
const recording = fileURLToPath(new URL('./fixtures/student.wav', import.meta.url));

test('a real English audio waveform starts a scholarship lookup without a network speech service', {timeout:110000}, async () => {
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
    await page.check('#local-voice');
    const lookup = page.waitForRequest(r => new URL(r.url()).pathname === '/api/directory' &&
      new URL(r.url()).search === '?source=scholarships', {timeout:90000});
    await page.click('#mic');
    await page.waitForFunction(() => /scholarship/i.test(document.querySelector('#message').value), null, {timeout:90000});
    console.log('Local recognizer heard:', await page.inputValue('#message'));
    assert.equal((await lookup).method(), 'GET');
  } finally {
    await browser.close();
  }
});
