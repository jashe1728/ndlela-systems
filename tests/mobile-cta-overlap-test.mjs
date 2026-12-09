import { launchBrowser, startTestServer } from './browser-support.mjs';
import assert from 'node:assert/strict';
import { mkdir } from 'node:fs/promises';
import path from 'node:path';

const { server, baseUrl } = await startTestServer();
let browser;
try {
  browser = await launchBrowser();
  const output = process.env.MOBILE_SCREENSHOTS || path.join(process.env.TMPDIR || '.', 'ndlela-mobile-screenshots');
  await mkdir(output, { recursive: true });
  const failures = [];
  for (const language of ['pt', 'en']) for (const width of [390, 320, 375, 430]) {
    const page = await browser.newPage({ viewport: { width, height: 844 }, reducedMotion: 'reduce' });
    await page.goto(`${baseUrl}/index.html`);
    await page.locator('#language-select').selectOption(language);
    await page.evaluate(() => document.fonts.ready);
    await page.waitForTimeout(300);
    for (const position of ['initial', 'center']) {
      if (position === 'center') {
        await page.locator('.hero .actions .primary').scrollIntoViewIfNeeded();
        await page.evaluate(() => { const r = document.querySelector('.hero .actions .primary').getBoundingClientRect(); window.scrollBy(0, r.top - innerHeight / 2); });
        await page.waitForTimeout(500);
      }
      await page.screenshot({ path: path.join(output, `${language}-${width}-${position}.png`) });
      const result = await page.evaluate(() => {
        const c = document.querySelector('.hero .actions .primary');
        const chat = document.querySelector('.chat-launcher');
        const faq = document.querySelector('.faq-toggle');
        const rect = e => { const r = e.getBoundingClientRect(); return { left:r.left, right:r.right, top:r.top, bottom:r.bottom }; };
        const a = rect(c), b = rect(chat), f = rect(faq);
        const intersects = (x,y) => x.left < y.right && x.right > y.left && x.top < y.bottom && x.bottom > y.top;
        const x = (Math.max(0,a.left) + Math.min(innerWidth,a.right))/2;
        const y = (Math.max(0,a.top) + Math.min(innerHeight,a.bottom))/2;
        const visible = a.bottom > 0 && a.top < innerHeight;
        return { cta:a, chat:b, faq:f, dock:rect(document.querySelector('.assistant-dock')), style:document.querySelector('.assistant-dock').getAttribute('style'), visible, overlap:intersects(a,b)||intersects(a,f), hit:visible && c.contains(document.elementFromPoint(x,y)), order:b.bottom <= f.top };
      });
      console.log(`${language} ${width} ${position} ${JSON.stringify(result)}`);
      if (result.visible && (result.overlap || !result.hit)) failures.push(`${language} ${width} ${position}: CTA obstructed`);
      if (!result.order) failures.push(`${language} ${width} ${position}: launcher order`);
    }
    await page.close();
  }
  assert.deepEqual(failures, [], failures.join('\n'));
  console.log(`PASS mobile CTA geometry and hit testing; screenshots: ${output}`);
} finally { await browser?.close(); await new Promise(resolve => server.close(resolve)); }
