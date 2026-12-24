// Opens the game in headless Chromium. Usage: node tools/browser.mjs shots [names...] | play
import { createRequire } from 'node:module';
import { writeFileSync } from 'node:fs';
const { chromium } = createRequire(process.env.PW_DIR ?? '/tmp/pw/')('playwright');
const [mode = 'shots', ...names] = process.argv.slice(2), URL0 = process.env.GAME_URL ?? 'http://localhost:8080/';
const browser = await chromium.launch({ executablePath: process.env.CHROME ?? '/tmp/chromium', args: ['--no-sandbox', '--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--headless=shell'] });
const page = await browser.newPage({ viewport: { width: 1280, height: 720 } });
page.on('console', (m) => { if (m.type() === 'error' || m.type() === 'warning') console.log(m.type(), m.text().slice(0, 700)); }); page.on('pageerror', (e) => console.log('PAGEERROR', e.stack.slice(0, 600)));
const FILES = { sail: '1-sail-to-the-spire', race: '2-salt-gate-race', glide: '3-glide-over-mossmere', map: '4-island-map' };
if (mode === 'shots') for (const n of names.length ? names : Object.keys(FILES)) {
  await page.goto(`${URL0}?shot=${n}`); await page.waitForSelector('body[data-ready]', { timeout: 90000 }); await page.waitForTimeout(900);
  let quality = 90, shot; do { shot = await page.screenshot({ type: 'jpeg', quality }); quality -= 4; } while (shot.length > 255000); writeFileSync(`screenshots/${FILES[n]}.jpg`, shot); console.log(n, shot.length, quality + 4);
} else await (await import('./playtest.mjs')).playtest(page, URL0);
await browser.close();
