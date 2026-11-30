import { chromium } from 'playwright-core';
const browser = await chromium.launch();
const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2 });
const page = await ctx.newPage();
const shot = async (name) => page.screenshot({ path: 'docs/screenshots/' + name });

await page.goto('http://127.0.0.1:4177/', { waitUntil: 'networkidle' });
await shot('home-mobile.png');

await page.fill('#message', 'Meri scholarship mein dikkat hai');
await page.click('#submit');
await page.locator('#reply').scrollIntoViewIfNeeded();
await shot('status-gate.png');

await page.getByRole('button', { name: 'Defective', exact: true }).click();
await page.waitForTimeout(250);
await page.locator('#reply').scrollIntoViewIfNeeded();
await shot('readback.png');

await page.getByRole('button', { name: 'Yes, that’s right', exact: true }).click();
await page.getByRole('button', { name: 'A field in the scheme form', exact: true }).click();
await page.waitForTimeout(300);
await page.locator('#reply').scrollIntoViewIfNeeded();
await shot('first-step.png');

// unclear word, then the fallback
await page.locator('#language').selectOption('hi');
await page.locator('#message').fill('Meri scholarship mein dikkat hai');
await page.click('#submit');
await page.locator('#message').fill('पोर्टल पर defektiv likha hai');
await page.click('#submit');
await page.locator('#reply').scrollIntoViewIfNeeded();
await shot('unclear-hindi.png');

// helpdesk route
await page.locator('#message').fill('nahi, rejected');
await page.click('#submit');
await page.locator('#reply').scrollIntoViewIfNeeded();
await shot('helpdesk-hindi.png');
await browser.close();
