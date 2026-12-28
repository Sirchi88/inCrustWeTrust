// Baut eine Vorschau ohne Server nach ../vorschau (nicht im Repo). Alle Regeln laufen dabei im Browser.
// Aufruf: DEMO_PIN=1234 node werkzeug/vorschau.mjs
import { build } from 'esbuild'; import { existsSync, mkdirSync, readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
const W = new URL('..', import.meta.url).pathname, Z = W + 'vorschau/'; rmSync(Z, { recursive: true, force: true }); mkdirSync(Z);
const b64 = f => readFileSync(f).toString('base64'), bilder = Object.fromEntries(readdirSync(W + 'public/img').filter(f => !f.endsWith('.png')).map(f => ['img/' + f, b64(W + 'public/img/' + f)]));
for (const f of readdirSync(W + 'public/ton')) bilder['ton/' + f] = b64(W + 'public/ton/' + f);
const pf = W + 'privat/anfahrt.json', privat = existsSync(pf) ? readFileSync(pf, 'utf8') : '';
const r = await build({ stdin: { contents: `import './werkzeug/demo.js'; import './public/app.js';`, resolveDir: W }, bundle: true, format: 'esm', write: false, charset: 'utf8', define: { DEMO_PIN: JSON.stringify(process.env.DEMO_PIN || '1234') } });
const css = ['schrift.css', 'stil.css', 'admin.css'].map(f => readFileSync(W + 'public/' + f, 'utf8')).join('\n').replace(/url\((schrift\/\w+\.woff2)\)/g, (_, f) => `url(data:font/woff2;base64,${b64(W + 'public/' + f)})`);
// Logo als Daten einbetten: CSS-Masken laden sonst je nach Rahmen nicht
const logo = 'data:image/png;base64,' + readFileSync(W + 'public/img/logo.png').toString('base64');
writeFileSync(Z + 'index.html', `<!DOCTYPE html>
<html lang="de" class="splash"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1,minimum-scale=1">
<title>Hof-Pizza Bestellseite</title>
<meta name="claude:search" content="Private Pizza-Bestellseite als klickbare Vorschau: eigene Pizza belegen, Getränke wählen, Abholzeit buchen, Pizza im 3D-Ofen backen, Abholcode bekommen. Mit Admin-Bereich für Bestellungen, Zutaten, Preise und Termine. Creme und Tomatenrot, Plakatstil.">
<style>${css.replace('url(img/logo.png)', () => `url(${logo})`)}</style></head><body class="d6">${readFileSync(W + 'public/index.html', 'utf8').match(/<div id="splash".*?<\/div>/)[0]}<main id="app"><p class="laden">Der Ofen heizt vor…</p></main><div id="meldung" role="status" aria-live="polite"></div>
<script type="application/json" id="dateien">${JSON.stringify(bilder)}</script>${privat ? `<script type="application/json" id="privat">${privat.replaceAll('<', '\\u003c')}</script>` : ''}
<script type="module">${r.outputFiles[0].text.replaceAll('</script', '<\\/script')}</script></body></html>`);
console.log('fertig', (r.outputFiles[0].text.length / 1024 | 0) + ' KB Skript');
