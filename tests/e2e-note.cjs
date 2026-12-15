// Notes: dragging moves the icon without opening the popup; a click opens/closes it.
const { chromium } = require('playwright');
const fs = require('fs');
(async () => {
  const browser = await chromium.launch({ executablePath: '/opt/pw-browsers/chromium', args: ['--no-sandbox'] }).catch(() => chromium.launch());
  const page = await browser.newPage({ viewport: { width: 1400, height: 900 } });
  const errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  await page.goto('http://localhost:4173/');
  const b64 = fs.readFileSync('tests/out/sample.pdf').toString('base64');
  await page.evaluate(async (b64) => { const bin = atob(b64); const u = new Uint8Array(bin.length); for (let i = 0; i < bin.length; i++) u[i] = bin.charCodeAt(i); await window.__anchor.openBytes(u, 'sample.pdf'); }, b64);
  await page.waitForSelector('.pdfViewer .page canvas', { timeout: 15000 });
  await page.waitForTimeout(1000);
  const layer = await page.locator('.ov-layer').first().boundingBox();
  await page.keyboard.press('n');
  await page.mouse.click(layer.x + 150, layer.y + 150);
  await page.waitForSelector('.ov-note-pop');
  await page.keyboard.type('hello');
  await page.keyboard.press('Escape'); // close popup, back to select
  await page.waitForTimeout(200);
  const pops = () => page.locator('.ov-note-pop').count();
  const r = { afterEsc: await pops() };
  const box = async () => page.locator('.ov-note').first().boundingBox();
  const b0 = await box();
  // Drag note 120px right
  await page.mouse.move(b0.x + 8, b0.y + 8);
  await page.mouse.down();
  let popDuring = 0;
  for (let i = 1; i <= 10; i++) { await page.mouse.move(b0.x + 8 + i * 12, b0.y + 8 + i * 5); popDuring = Math.max(popDuring, await pops()); }
  await page.mouse.up();
  const b1 = await box();
  r.popDuringDrag = popDuring;
  r.popAfterDrag = await pops();
  r.moved = Math.round(b1.x - b0.x);
  // Click opens
  await page.mouse.click(b1.x + 8, b1.y + 8);
  r.popAfterClick = await pops();
  r.text = await page.locator('.ov-note-pop textarea').inputValue();
  // Drag while open: popup closes, note moves
  await page.mouse.move(b1.x + 8, b1.y + 8); await page.mouse.down();
  for (let i = 1; i <= 5; i++) await page.mouse.move(b1.x + 8, b1.y + 8 + i * 10);
  await page.mouse.up();
  const b2 = await box();
  r.movedDown = Math.round(b2.y - b1.y);
  r.popAfterDrag2 = await pops();
  // Click again opens, click again closes
  await page.mouse.click(b2.x + 8, b2.y + 8);
  r.open = await pops();
  await page.mouse.click(b2.x + 8, b2.y + 8);
  r.closed = await pops();
  console.log(JSON.stringify(r), 'errors:', errors);
  await browser.close();
  const ok = r.afterEsc === 0 && r.popDuringDrag === 0 && r.popAfterDrag === 0 && r.moved > 100 && r.popAfterClick === 1 && r.text === 'hello' && r.movedDown > 40 && r.popAfterDrag2 === 0 && r.open === 1 && r.closed === 0 && !errors.length;
  process.exit(ok ? 0 : 1);
})();
