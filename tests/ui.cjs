// 介面測試：用真的瀏覽器載入頁面，操作內建範例並實際下載轉出的檔案
// 執行：npm install --no-save playwright && npx playwright install chromium && node tests/ui.cjs
const http = require('node:http');
const fs = require('node:fs');
const path = require('node:path');
const { chromium } = require('playwright');

const root = path.join(__dirname, '..');
const types = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.json': 'application/json', '.svg': 'image/svg+xml', '.png': 'image/png' };
const server = http.createServer((req, res) => {
  const rel = decodeURIComponent(req.url.split('?')[0]).replace(/^\/+/, '') || 'index.html';
  const file = path.join(root, rel);
  if (!file.startsWith(root) || !fs.existsSync(file) || fs.statSync(file).isDirectory()) { res.writeHead(404); res.end(); return; }
  res.writeHead(200, { 'Content-Type': types[path.extname(file)] || 'application/octet-stream' });
  fs.createReadStream(file).pipe(res);
});

let failed = 0;
function check(name, ok) { console.log((ok ? 'PASS ' : 'FAIL ') + name); if (!ok) failed++; }

(async () => {
  await new Promise(r => server.listen(0, '127.0.0.1', r));
  const url = 'http://127.0.0.1:' + server.address().port + '/';
  const browser = await chromium.launch();
  const page = await (await browser.newContext({ acceptDownloads: true })).newPage();
  const errors = [];
  page.on('pageerror', e => errors.push(String(e)));
  const status = id => page.evaluate(i => document.getElementById(i).textContent, id);
  async function download() {
    const idle = () => page.waitForFunction(() => document.getElementById('go').textContent === '轉換並下載' && !document.getElementById('go').disabled);
    await idle(); // 轉換進行中按鈕會變成「取消轉換」，要等上一次轉完
    const [dl] = await Promise.all([page.waitForEvent('download'), page.click('#go')]);
    const out = { name: dl.suggestedFilename(), text: fs.readFileSync(await dl.path(), 'utf8') };
    await idle();
    return out;
  }

  await page.goto(url);
  check('page loads and shows its version', /^v\d+\.\d+$/.test(await page.textContent('.ver-pill')));

  // 向量範例
  await page.click('#sampleVec');
  await page.waitForFunction(() => /向量：\d+ 個線條物件/.test(document.getElementById('pvStatus').textContent));
  const st = await status('pvStatus');
  check('vector sample previews with layers, a circle and dashed lines', /原圖層 5 個/.test(st) && /圓 1/.test(st) && /虛線 \d+/.test(st));
  let d = await download();
  check('vector sample downloads a DXF', /\.dxf$/.test(d.name) && d.text.includes('AC1024') && d.text.trim().endsWith('EOF'));
  check('DXF keeps the PDF layers, the circle and the text', d.text.includes('\n  8\nA-WALL\n') && d.text.includes('\n  0\nCIRCLE\n') && d.text.includes('OFFICE A') && !/NaN|undefined/.test(d.text));
  check('status reports the finished file', /完成/.test(await status('status')));

  await page.selectOption('#fmt', 'svg');
  d = await download();
  check('vector sample downloads an SVG', /\.svg$/.test(d.name) && d.text.includes('<svg') && d.text.includes('data-layer="A-WALL"'));
  await page.selectOption('#fmt', 'dxf');
  await page.selectOption('#ver', 'R2000');
  d = await download();
  check('vector sample downloads an R2000 DXF', d.text.includes('AC1015') && d.text.trim().endsWith('EOF'));
  await page.selectOption('#ver', 'R2010');

  // 旋轉後再轉：圖幅對調
  await page.click('#rotBtn');
  await page.click('#rotCW');
  await page.waitForFunction(() => /90°/.test(document.getElementById('pages').textContent));
  d = await download();
  check('rotated page still converts', d.text.includes('\n  0\nCIRCLE\n') && d.text.trim().endsWith('EOF'));

  // 掃描範例
  await page.click('#clear');
  await page.click('#sampleScan');
  await page.waitForFunction(() => /二值化預覽/.test(document.getElementById('pvStatus').textContent));
  await page.click('#vOut');
  await page.waitForFunction(() => /掃描描線：\d+ 個線條物件/.test(document.getElementById('pvStatus').textContent), null, { timeout: 60000 });
  d = await download();
  check('scan sample downloads a DXF with traced lines on the SCAN layer', d.text.includes('\n  8\nSCAN\n') && d.text.includes('\n  0\nLWPOLYLINE\n') && d.text.trim().endsWith('EOF'));
  await page.click('#vBin');
  await page.waitForFunction(() => /二值化預覽/.test(document.getElementById('pvStatus').textContent));
  check('binarize preview reports the threshold tracing used', /與這一頁描線採用的相同/.test(await status('pvStatus')));

  check('no uncaught errors on the page ' + JSON.stringify(errors), errors.length === 0);
  await browser.close();
  server.close();
  if (failed) process.exitCode = 1;
})().catch(e => { console.error('FAIL ' + (e && e.stack || e)); process.exit(1); });
