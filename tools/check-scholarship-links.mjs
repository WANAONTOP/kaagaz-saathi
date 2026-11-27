// Optional live check. Run separately from the offline-capable regression suite.
import assert from 'node:assert/strict';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { sources } from '../dist/catalog.mjs';

const playwright = process.env.KAAGAZ_PLAYWRIGHT_PATH
  ? pathToFileURL(resolve(process.env.KAAGAZ_PLAYWRIGHT_PATH)).href : 'playwright-core';
const { chromium } = await import(playwright);
const browser = await chromium.launch();
try {
  for (const [id, expected] of [['nsp', /student faqs/i], ['nspDates', /defective application verification/i]]) {
    const page = await browser.newPage();
    const response = await page.goto(sources[id].url, { timeout: 30000, waitUntil: 'domcontentloaded' });
    assert.equal(response?.status(), 200, id);
    assert.equal(new URL(page.url()).hostname, 'scholarships.gov.in');
    assert.match(await page.locator('body').textContent(), expected);
    console.log(id, 'HTTP 200, official domain and expected page content');
    await page.close();
  }
} finally {
  await browser.close();
}
