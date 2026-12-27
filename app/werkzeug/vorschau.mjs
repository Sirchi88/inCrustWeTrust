// Baut eine Vorschau ohne Server nach ../vorschau (nicht im Repo). Alle Regeln laufen dabei im Browser.
// Aufruf: DEMO_PIN=1234 node werkzeug/vorschau.mjs
import { build } from 'esbuild'; import { cpSync, mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
const W = new URL('..', import.meta.url).pathname, Z = W + 'vorschau/'; rmSync(Z, { recursive: true, force: true }); mkdirSync(Z);
cpSync(W + 'public/img', Z + 'img', { recursive: true }); cpSync(W + 'public/schrift', Z + 'schrift', { recursive: true });
const r = await build({ stdin: { contents: `import './werkzeug/demo.js'; import './public/app.js';`, resolveDir: W }, bundle: true, format: 'esm', write: false, charset: 'utf8', define: { DEMO_PIN: JSON.stringify(process.env.DEMO_PIN || '1234') } });
const css = ['schrift.css', 'stil.css', 'admin.css'].map(f => readFileSync(W + 'public/' + f, 'utf8')).join('\n');
// Logo als Daten einbetten: CSS-Masken laden sonst je nach Rahmen nicht
const logo = 'data:image/png;base64,' + readFileSync(W + 'public/img/logo.png').toString('base64');
writeFileSync(Z + 'index.html', `<!DOCTYPE html>
<html lang="de"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>Hof-Pizza Bestellseite</title>
<meta name="claude:search" content="Private Pizza-Bestellseite als klickbare Vorschau: eigene Pizza belegen, Getränke wählen, Abholzeit buchen, Pizza im 3D-Ofen backen, Abholcode bekommen. Mit Admin-Bereich für Bestellungen, Zutaten, Preise und Termine. Creme und Tomatenrot, Plakatstil.">
<style>${css.replace('url(img/logo.png)', () => `url(${logo})`)}</style></head><body class="d6"><main id="app"><p class="laden">Der Ofen heizt vor…</p></main><div id="meldung" role="status" aria-live="polite"></div>
<script type="module">${r.outputFiles[0].text.replaceAll('</script', '<\\/script')}</script></body></html>`);
console.log('fertig', (r.outputFiles[0].text.length / 1024 | 0) + ' KB Skript');
