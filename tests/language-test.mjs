import { launchBrowser, startTestServer } from './browser-support.mjs';
import assert from 'node:assert/strict';
const { server, baseUrl } = await startTestServer();
let browser;
try {
  browser = await launchBrowser();
  const page = await browser.newPage({ viewport: { width: 390, height: 844 } });
  await page.goto(`${baseUrl}/index.html`);
  assert.equal(await page.locator('[aria-label="Language / Idioma"]').count(), 1, 'language selector is available on mobile');
  await page.locator('[aria-label="Language / Idioma"]').selectOption('pt');
  await page.route('**/api/chat', route => route.fulfill({ json: { reply: 'Olá', language: 'pt' } }));
  await page.locator('.chat-launcher').click();
  const request = page.waitForRequest(req => req.url().includes('/api/chat') && req.method() === 'POST');
  await page.locator('.chat-input').fill('hello');
  await page.locator('.chat-composer').evaluate(form => form.requestSubmit());
  assert.equal((await request).postDataJSON().language, 'pt', 'chat sends selected language');
  await page.locator('.chat-close-btn').click();
  for (const width of [320, 620, 621, 768, 900, 1100]) {
    await page.setViewportSize({ width, height: 900 });
    assert.equal(await page.locator('header nav a').first().isVisible(), true, `navigation visible at ${width}px`);
  }
  await page.setViewportSize({ width: 390, height: 844 });
  assert.equal(await page.locator('html').getAttribute('lang'), 'pt-PT');
  assert.match(await page.locator('h1').innerText(), /negócio/i);
  assert.match(await page.title(), /Automação/);
  assert.match(await page.locator('meta[name="description"]').getAttribute('content'), /automações/);
  assert.match(await page.locator('.chat-input').getAttribute('aria-label'), /Mensagem/);
  await page.locator('.faq-toggle').click();
  await page.locator('[data-faq="ai"]').click();
  assert.match(await page.locator('#faq-answer').innerText(), /IA é considerada/);
  await page.locator('[aria-label="Language / Idioma"]').selectOption('en');
  assert.match(await page.locator('#faq-answer').innerText(), /AI is considered/);
  await page.locator('[aria-label="Language / Idioma"]').selectOption('pt');
  await page.reload();
  assert.equal(await page.locator('html').getAttribute('lang'), 'pt-PT', 'language preference persists');
  for (const width of [320, 375, 390, 768, 1100, 1440]) {
    await page.setViewportSize({ width, height: 900 });
    assert.equal(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), true, `no overflow at ${width}px`);
  }
  const noJs = await browser.newPage({ javaScriptEnabled: false });
  await noJs.goto(`${baseUrl}/index.html`);
  assert.equal(await noJs.locator('html').getAttribute('lang'), 'en');
  assert.equal(await noJs.locator('#language-select').isVisible(), false);
  assert.match(await noJs.locator('h1').innerText(), /Make the work/);
  await noJs.close();
  console.log('PASS language switching, FAQ, metadata, persistence, viewports and no-JS fallback');
} finally { await browser?.close(); await new Promise(resolve => server.close(resolve)); }
