// Renders the link-preview card (og.jpg, 1200x630) and the Bulby icons from the game's own art.
//   npm i --no-save playwright @fontsource/fredoka@5 @fontsource/nunito@5
//   node scripts/og/shot.cjs
const { chromium } = require('playwright');
const fs = require('fs'), path = require('path'), os = require('os');
const root = path.resolve(__dirname, '../..');
const fonts = path.dirname(path.dirname(require.resolve('@fontsource/fredoka/package.json')));
(async () => {
  const b = await chromium.launch();
  const html = fs.readFileSync(path.join(__dirname, 'card.html'), 'utf8').replaceAll('__FONTS__', 'file://' + fonts).replaceAll('__ROOT__', 'file://' + root);
  const tmp = path.join(os.tmpdir(), 'hts-card.html'); fs.writeFileSync(tmp, html);
  const p = await b.newPage({ viewport: { width: 1200, height: 630 }, deviceScaleFactor: 1 });
  await p.goto('file://' + tmp); await p.evaluate(() => document.fonts.ready); await p.waitForTimeout(300);
  await p.screenshot({ path: path.join(root, 'og.jpg'), type: 'jpeg', quality: 90 });
  // square icons: apple-touch-icon.png (180x180) and icon.svg
  const q = await b.newPage({ viewport: { width: 180, height: 180 } });
  await q.goto('file://' + path.join(root, 'index.html')); await q.waitForTimeout(300);
  const svg = await q.evaluate(() => ART.bulby());
  await q.setContent(`<body style="margin:0;width:180px;height:180px;background:#ffd23f;display:grid;place-items:center"><div style="width:132px">${svg}</div></body>`);
  await q.screenshot({ path: path.join(root, 'apple-touch-icon.png') });
  fs.writeFileSync(path.join(root, 'icon.svg'), svg.replace('<svg ', '<svg width="64" height="64" '));
  await b.close(); console.log('Wrote og.jpg, apple-touch-icon.png, icon.svg');
})();
