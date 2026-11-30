import assert from 'node:assert/strict';
import { test } from 'node:test';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
const { chromium } = await import(
  process.env.KAAGAZ_PLAYWRIGHT_PATH
    ? pathToFileURL(resolve(process.env.KAAGAZ_PLAYWRIGHT_PATH)).href
    : 'playwright-core'
);
const url = new URL('lookup.html', process.env.KAAGAZ_PREVIEW_URL ?? 'http://127.0.0.1:4177/').href;

test('a blocked microphone preserves typed text, allows retry and distinguishes silence', async () => {
  const browser = await chromium.launch();
  try {
    const page = await browser.newPage();
    await page.addInitScript(() => {
      window.SpeechRecognition = class {
        start() {
          if (window.testMicError) this.onerror({ error: window.testMicError });
          else this.onend();
        }
        abort() {}
      };
      window.testMicError = 'not-allowed';
    });
    await page.goto(url);
    await page.uncheck('#local-voice');
    await page.fill('#message', 'My scholarship application says defective');
    await page.click('#mic');
    await page.getByText('Microphone access is blocked.', {exact:false}).waitFor();
    assert.match(await page.inputValue('#message'), /defective/);
    await page.evaluate(() => { window.testMicError = ''; });
    await page.click('#mic');
    await page.getByText('No words were detected.', {exact:false}).waitFor();
    await page.click('#submit');
    await page.getByRole('heading', {name:'Read the correction remark'}).waitFor();
    await page.getByRole('button', {name:'My Basic Information'}).click();
    assert.match(await page.locator('#reply').innerText(), /Basic Information/);
    await page.fill('#message', 'actually rejected');
    await page.click('#submit');
    assert.match(await page.locator('#reply').innerText(), /helpdesk/);
  } finally {
    await browser.close();
  }
});

test('notice text stays in the tab; lookup reads the API and displays an outage honestly', async () => {
  const browser = await chromium.launch();
  try {
    const page = await browser.newPage({ viewport: { width: 390, height: 844 } });
    const requests = [];
    page.on('request', (r) => requests.push(r));
    await page.goto(url);
    await page.click('#notice-mode');
    await page.fill('#message', 'Visit the office by 14/06/2032. Fee ₹347. Private reference Rowan.');
    await page.click('#submit');
    await page.getByText('Lines mentioning dates').waitFor();
    assert.match(await page.locator('#reply').innerText(), /₹347/);
    assert.ok(!requests.some((r) => r.url().includes('/api/directory')));
    await page.click('#lookup-mode');
    await page.fill('#message', 'ration Bihar');
    let unavailable = false;
    await page.route('**/api/directory?*', (r) =>
      r.fulfill({
        status: unavailable ? 503 : 200,
        contentType: 'application/json',
        json: unavailable
          ? { error: 'source_unavailable' }
          : {
              source: 'ration',
              url: 'https://nfsa.gov.in/',
              fetchedAt: new Date().toISOString(),
              records: [
                { title: 'Bihar', url: 'https://nfsa.gov.in/', details: ['Fixture from this request'] },
              ],
            },
      }),
    );
    await page.click('#submit');
    await page.getByText('Fixture from this request').waitFor();
    assert.equal(
      new URL(requests.find((r) => r.url().includes('/api/directory')).url()).search,
      '?source=ration',
    );
    unavailable = true;
    await page.click('#submit');
    await page.getByText('The official source could not be read.', { exact: false }).waitFor();
    assert.doesNotMatch(await page.locator('#reply').innerText(), /Fixture/);
    assert.ok(!requests.some((r) => r.url().includes('Rowan') || r.postData()?.includes('Rowan')));
    assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
  } finally {
    await browser.close();
  }
});
