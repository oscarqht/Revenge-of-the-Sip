import { preview } from 'vite';
import { chromium } from 'playwright-core';

/** Serve the production build and open one of its pages in the installed desktop Chrome with its real graphics driver. `name` is the page's handle on window. */
export async function openShowroom({ width = 1440, height = 900, dpr = 1, query = '', hash = '', url = null, file = '', name = 'showroom', context = {} } = {}) {
  const server = url ? null : await preview({ preview: { host: '127.0.0.1', port: 4319, strictPort: false }, logLevel: 'error' });
  const browser = await chromium.launch({ channel: process.env.SHOWROOM_BROWSER || 'chrome', headless: true, args: ['--use-angle=' + (process.platform === 'darwin' ? 'metal' : 'default'), '--enable-gpu', '--ignore-gpu-blocklist'] });
  const page = await browser.newPage({ viewport: { width, height }, deviceScaleFactor: dpr, ...context }), problems = [];
  page.on('console', (m) => { if (['error', 'warning'].includes(m.type())) problems.push(`${m.type()}: ${m.text().slice(0, 300)}`); });
  page.on('pageerror', (e) => problems.push(`page error: ${e.message}`)); page.on('requestfailed', (r) => problems.push(`request failed: ${r.url().slice(0, 120)}`));
  const started = Date.now(); await page.goto((url || server.resolvedUrls.local[0] + file) + query + hash);
  await page.waitForFunction(`window.${name}?.ready || window.${name}Error`, null, { timeout: 90000 });
  const failure = await page.evaluate(`window.${name}Error`); if (failure) throw new Error(failure);
  return { page, browser, problems, loadMs: Date.now() - started, close: async () => { await browser.close(); await new Promise((r) => (server ? server.httpServer.close(r) : r())); } };
}
