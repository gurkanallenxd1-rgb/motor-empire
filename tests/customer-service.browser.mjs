import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { createRequire } from 'node:module';
import test from 'node:test';

const require = createRequire(import.meta.url);
const { chromium, webkit, devices } = require(process.env.PLAYWRIGHT_MODULE ?? 'playwright');
const html = `<!doctype html><html lang="tr"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>Servis testi</title><style>body { margin: .75rem; } canvas { max-width: 100%; } button { min-height: 44px; }</style>
<button type="button">Teklif ve görsel</button><output></output><canvas width="280" height="140"></canvas>
<script type="module">
import { createCustomerService, generateServiceRequests, bookService, checkInService, quoteService } from './customer-service.mjs';
import { loadSprite } from './sprite-display.mjs';
document.querySelector('button').addEventListener('click', async () => {
  const service = createCustomerService();
  for (let day = 1; !service.jobs.length; day++) generateServiceRequests(service, { id: 1 }, day, 'test');
  const job = service.jobs[0];
  const day = job.requestedDay;
  bookService(job, day, day);
  checkInService(job, day);
  const offer = quoteService(job, day);
  const canvas = document.querySelector('canvas');
  const asset = await loadSprite(job.bike);
  if (!asset?.image) throw new Error('Katalog görseli yüklenemedi.');
  canvas.getContext('2d').drawImage(asset.image, 0, 0, 280, 140);
  document.querySelector('output').textContent = new Intl.NumberFormat('tr-TR', {
    currency: 'TRY', style: 'currency',
  }).format(offer.amount / 100);
});
</script></html>`;

test('mobile browsers load the service core and existing catalog art', async t => {
  const browser = process.env.GRAPHICS_CHROMIUM
    ? await chromium.launch({ executablePath: '/usr/bin/chromium', args: ['--no-sandbox'] })
    : await webkit.launch();
  t.after(() => browser.close());
  for (const [width, height] of [[320, 568], [390, 844], [844, 390]]) {
    const page = await browser.newPage({ ...devices['iPhone 13'], viewport: { width, height } });
    try {
      await page.route('http://service.test/**', async route => {
        const path = new URL(route.request().url()).pathname;
        if (path === '/') return route.fulfill({ contentType: 'text/html', body: html });
        const type = path.endsWith('.mjs') ? 'text/javascript' : path.endsWith('.webp') ? 'image/webp' : null;
        if (!type) return route.abort();
        const body = await readFile(new URL(`..${path}`, import.meta.url));
        return route.fulfill({ contentType: type, body });
      });
      const errors = [];
      page.on('pageerror', error => errors.push(error.message));
      await page.goto('http://service.test/');
      await page.getByRole('button').tap();
      await page.waitForFunction(() => document.querySelector('output').textContent.includes('₺'));
      assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
      assert.deepEqual(errors, []);
    } finally {
      await page.close();
    }
  }
});
