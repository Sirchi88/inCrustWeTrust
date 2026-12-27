// Anfahrt: Landkarte aus echten Straßendaten (OpenStreetMap), in den Farben der Seite. Adresse und Karte kommen aus dem Speicher, nicht aus dem Repo.
import { esc, datei } from './pizza.js';
let K = null;
export const setzeKarte = k => { K = k; };
const punkte = l => { const r = []; for (let i = 0; i + 1 < l.length; i += 2) r.push([+l[i], +l[i + 1]]); return r; }, pfad = l => punkte(l).map(([x, y], i) => (i ? 'L' : 'M') + x + ' ' + y).join('');
// Letztes Stück: vom Ende der Route die eigene Straße entlang bis auf Höhe des Hauses
function rest(k, pin) {
  const g = punkte(k.gasse), s = punkte(k.weg).at(-1); let b = null, bd = 1e9;
  for (let i = 0; i + 1 < g.length; i++) { const [a, c] = [g[i], g[i + 1]], dx = c[0] - a[0], dy = c[1] - a[1], t = Math.max(0, Math.min(1, ((pin[0] - a[0]) * dx + (pin[1] - a[1]) * dy) / (dx * dx + dy * dy || 1))), p = [a[0] + t * dx, a[1] + t * dy], d = Math.hypot(p[0] - pin[0], p[1] - pin[1]); if (d < bd) { bd = d; b = p; } }
  if (!b) return ''; const zw = g.filter(p => p[0] > Math.min(s[0], b[0]) && p[0] < Math.max(s[0], b[0])); if (b[0] < s[0]) zw.reverse(); return [...zw, b].map(p => 'L' + p[0] + ' ' + p[1]).join('');
}
export function landkarte(a, k = K) {
  if (!k) return ''; const pin = a.pin?.length === 2 ? a.pin : punkte(k.weg).at(-1), w = art => k.wege.filter(x => x[0] === art).map(x => pfad(x[1])).join(''), f = art => k.flaechen.filter(x => x[0] === art).map(x => pfad(x[1]) + 'Z').join(''), [hof, neben, haupt, pf] = ['hof', 'neben', 'haupt', 'pfad'].map(w), route = pfad(k.weg) + rest(k, pin);
  return `<svg class="lk" viewBox="0 0 ${+k.w} ${+k.h}" role="img" aria-label="Karte mit dem Weg zu ${esc(a.strasse)}"><rect width="100%" height="100%" fill="#f5eedd"/><path d="${f('gruen')}" fill="#d3dfae"/><path d="${f('wasser')}" fill="#a9cfdc"/><path d="${k.haeuser.map(h => pfad(h) + 'Z').join('')}" fill="#e6d8bc" stroke="#d5c39d" stroke-width=".6"/>
    <g fill="none" stroke-linecap="round" stroke-linejoin="round"><path d="${pf}" stroke="#fff" stroke-width="2.4"/><path d="${pf}" stroke="#c9b892" stroke-width="1" stroke-dasharray="2.500 2.500"/><path d="${hof}" stroke="#fffdf7" stroke-width="3"/><path d="${neben}" stroke="#d8c69f" stroke-width="11"/><path d="${haupt}" stroke="#d79a35" stroke-width="16"/><path d="${neben}" stroke="#fff" stroke-width="9"/><path d="${haupt}" stroke="#f8d37d" stroke-width="13.500"/>
    <path d="${route}" stroke="#fff" stroke-width="8.500"/><path d="${route}" stroke="#c62a18" stroke-width="5.500"/></g>
    ${k.namen.map(([t, x, y, g]) => `<text transform="translate(${+x} ${+y}) rotate(${+g})">${esc(t)}</text>`).join('')}
    ${k.sperre ? `<g transform="translate(${+k.sperre[0]} ${+k.sperre[1]})"><circle r="9.500" fill="#fff"/><circle r="8.300" fill="#c1121f"/><path d="M-5.200-1.700H5.200V1.700H-5.200Z" fill="#fff"/></g>` : ''}
    <g transform="translate(${+pin[0]} ${+pin[1]})"><ellipse rx="9" ry="3.200" fill="#2a1a1240"/><path d="M0 0C-5-12-23-19-23-37A23 23 0 0 1 23-37C23-19 5-12 0 0Z" fill="#c62a18" stroke="#fff" stroke-width="2"/><image href="${datei('img/p-salami.webp')}" x="-18.500" y="-55.500" width="37" height="37"/></g></svg>`;
}
export function anfahrt(a, nurKnopf) {
  if (!a?.strasse || !a.ort) return ''; const e = encodeURIComponent, ziel = e(`${a.strasse}, ${a.ort}`), ueber = a.ueber ? e(a.ueber) : '', apfel = /iPhone|iPad|iPod|Macintosh/.test(navigator.userAgent), google = `https://www.google.com/maps/dir/?api=1&destination=${ziel}${ueber && '&waypoints=' + ueber}&travelmode=driving`;
  if (nurKnopf) return `<a class="still" data-route href="${google}" target="_blank" rel="noopener">Route zum Hof</a>`;
  const k = landkarte(a); return `<section class="weg"><h2>So findest du her</h2>${k ? `<div class="kt">${k}<a class="osm" href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener">© OpenStreetMap</a></div>` : ''}<p class="adr">${esc(a.strasse)}<br>${esc(a.ort)}</p>${a.hinweis ? `<p class="hw">${esc(a.hinweis)}</p>` : ''}<a class="cta" data-route href="${google}" target="_blank" rel="noopener">Route in Google Maps</a>${apfel ? `<a class="link" data-route href="https://maps.apple.com/directions?destination=${ziel}${ueber && '&waypoint=' + ueber}&mode=driving" target="_blank" rel="noopener">Lieber mit Apple Karten</a>` : ''}</section>`;
}
