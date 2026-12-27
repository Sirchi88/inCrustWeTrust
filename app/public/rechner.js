// Pizzarechner: rechnet in Bäckerprozenten (Mehl = 100 %), damit sich jedes Rezept beliebig hoch- und runterrechnen lässt
import { esc } from './pizza.js';
const HA = { frisch: 'Frische Hefe', trocken: 'Trockenhefe' };
export const zahlDe = (v, n = 0) => v.toLocaleString('de-DE', { maximumFractionDigits: n }), lies = v => parseFloat(String(v).replace(/\.(?=\d{3}(\D|$))/g, '').replace(',', '.'));
export const menge = (g, e = 'g') => (e === 'g' || e === 'ml') && g >= 1000 ? `${zahlDe(g / 1000, 2)} ${e === 'g' ? 'kg' : 'l'}` : `${zahlDe(g, g < 1 ? 2 : g < 20 ? 1 : 0)} ${e}`;
// Richtwert: Hefe wirkt je Grad etwa 14 % schneller, doppelte Zeit braucht gut ein Drittel der Hefe. Abgeglichen mit gängigen Tabellen (22 °C: 12 h ca. 0,23 %, 24 h ca. 0,08 % frisch)
export function hefe(r) { const st = r.raum * 1.14 ** (r.temp - 22) + r.kalt * 1.14 ** (5 - 22) + (r.kalt ? 2 : 0), p = Math.min(3, Math.max(.02, 8.06 * Math.max(1, st) ** -1.44)); return Math.round(p / (r.art === 'trocken' ? 3 : 1) * 1000) / 1000; }
export function teig(r, n) {
  const h = r.auto ? hefe(r) : r.hefe, z = [['mehl', 'Mehl', 100], ['wasser', 'Wasser', r.wasser], ['salz', 'Salz', r.salz], ['hefe', HA[r.art], h], ...r.weitere.map((w, i) => ['w' + i, w.name, w.p])], s = z.reduce((a, x) => a + x[2], 0), summe = n * r.gewicht;
  return { summe, zeilen: z.map(([k, name, p]) => ({ k, name, p, g: summe * p / s })) };
}
export const aktives = A => A.rezepte.liste.find(r => r.id === A.rezepte.aktiv) || A.rezepte.liste[0];

let R = null, n = 0, offen = {};
const kern = ({ id, ...r }) => JSON.stringify(r), klon = r => JSON.parse(JSON.stringify(r));
const hole = (A, pz) => { const a = aktives(A); if (!R || (R.id !== a.id && !R.frei)) R = klon(a); if (!n) n = pz || 6; return A.rezepte.liste.find(r => r.id === R.id); };
const wann = (t, h) => { const d = new Date(`${t.datum}T${t.von}:00`); d.setTime(d.getTime() - h * 36e5); return `${d.toLocaleDateString('de-DE', { weekday: 'short', day: 'numeric', month: 'numeric' })} um ${d.toLocaleTimeString('de-DE', { hour: '2-digit', minute: '2-digit' })}`; };
const feld = g => zahlDe(g, g < 1 ? 2 : g < 20 ? 1 : 0), stueck = () => zahlDe(n, 1);
const plan = t => !t ? '' : `<ol class="zp"><li><b>${wann(t, R.raum + R.kalt)}</b>Teig kneten${R.kalt ? ' und ab in den Kühlschrank' : ''}</li>${R.kalt && R.raum ? `<li><b>${wann(t, R.raum)}</b>Raus aus dem Kühlschrank</li>` : ''}<li><b>${wann(t, 0)}</b>Los geht’s mit Backen</li></ol>`;
const regler = (k, name, von, bis, schritt, e) => `<label class="rg"><span>${name}</span><output data-o="${k}">${zahlDe(R[k], 1)} ${e}</output><input type="range" data-r="${k}" data-e="${e}" min="${von}" max="${bis}" step="${schritt}" value="${R[k]}"></label>`;
export function rechner(A, t, pz) {
  const alt = hole(A, pz), T = teig(R, n), neu = !alt || kern(alt) !== kern(R), auf = k => `data-auf="${k}" ${offen[k] ? 'open' : ''}`;
  return `<div class="rz" role="group" aria-label="Rezepte">${A.rezepte.liste.map(r => `<button data-rz="${esc(r.id)}" aria-pressed="${r.id === R.id}">${esc(r.name)}</button>`).join('')}<button data-re="tippen">+ Eigenes</button></div>
    <section class="rk dunkel"><div class="gz"><button data-n="-1" aria-label="Eine Pizza weniger">−</button><label><input id="rn" inputmode="decimal" value="${stueck()}" aria-label="Anzahl Pizzen"><span>Pizzen</span></label><button data-n="1" aria-label="Eine Pizza mehr">+</button></div>
      <div class="gz kl"><button data-gw="-10" aria-label="Teigling 10 Gramm leichter">−</button><label><input id="rg" inputmode="numeric" value="${zahlDe(R.gewicht)}" aria-label="Gewicht pro Teigling"><span>g pro Teigling</span></label><button data-gw="10" aria-label="Teigling 10 Gramm schwerer">+</button></div>
      ${t ? `<div class="kn">${pz ? `<button data-set="${pz}">Bestellt: ${pz}</button>` : ''}<button data-set="${t.teiglinge}">Alle Teiglinge: ${t.teiglinge}</button></div>` : ''}</section>
    <section class="rk"><h2>${esc(R.name || 'Dein Teig')}</h2>${R.notiz ? `<p class="no">${esc(R.notiz)}</p>` : ''}<div class="mg">${T.zeilen.map(z => `<div><label for="m-${z.k}"><b>${esc(z.name)}</b><small data-p="${z.k}">${zahlDe(z.p, z.p < 1 ? 2 : 1)} %</small></label><input id="m-${z.k}" data-m="${z.k}" inputmode="decimal" value="${feld(z.g)}"><i>g</i>${z.k[0] === 'w' && z.k !== 'wasser' ? `<button data-wx="${z.k.slice(1)}" aria-label="${esc(z.name)} entfernen">×</button>` : ''}</div>`).join('')}<div class="su"><span>Teig zusammen</span><b id="rs">${menge(T.summe)}</b></div></div>
      <p class="tipp">Du hast nur 1 kg Mehl? Schreib 1000 ins Feld. Alles andere rechnet sich mit.</p><button class="link" data-re="zutat">Weitere Zutat in den Teig</button></section>
    <details class="rk" ${auf('teig')}><summary>Teig einstellen</summary>${regler('wasser', 'Wasser', 50, 85, .5, '%')}${regler('salz', 'Salz', 0, 4, .1, '%')}</details>
    <details class="rk" ${auf('zeit')}><summary>Gehzeit und Hefe</summary><div class="kn">${Object.entries(HA).map(([k, v]) => `<button data-ha="${k}" class="${R.art === k ? 'v' : ''}">${v}</button>`).join('')}</div>${regler('raum', 'Bei Raumtemperatur', 0, 48, 1, 'Std.')}${regler('temp', 'Raumtemperatur', 15, 32, 1, '°C')}${regler('kalt', 'Im Kühlschrank', 0, 96, 1, 'Std.')}
      <div class="au"><span><b>Hefe automatisch</b><small>Richtwert aus Zeit und Temperatur. Jede Hefe und jeder Kühlschrank ist etwas anders.</small></span><button class="sch" role="switch" aria-checked="${R.auto}" aria-label="Hefe automatisch berechnen" data-ha-auto></button></div>${R.auto ? '' : `<label class="feld">Hefe in Prozent vom Mehl<input id="rh" inputmode="decimal" value="${zahlDe(R.hefe, 3)}"></label>`}<div id="rp">${plan(t)}</div></details>
    <section class="rk"><h2>Auf jede Pizza</h2><div class="mg be">${A.zutaten.filter(z => z.fix || z.muss).map(z => `<div><span><b>${esc(z.name)}</b><small>${menge(z.menge, z.einheit)} pro Pizza</small></span><b data-b="${z.menge}" data-e="${esc(z.einheit)}">${menge(z.menge * n, z.einheit)}</b></div>`).join('')}</div></section>
    <div class="kn sp"><button class="v" data-re="sichern" ${neu && alt ? '' : 'hidden'}>Änderungen speichern</button><button data-re="neu">Als neues Rezept speichern</button>${alt && A.rezepte.liste.length > 1 ? '<button data-re="weg">Rezept löschen</button>' : ''}</div>`;
}
const frisch = (el, x, alt) => {
  const T = teig(R, n), q = s => el.querySelector(s); for (const z of T.zeilen) { const i = q(`[data-m="${z.k}"]`); if (i && i !== x) i.value = feld(z.g); const p = q(`[data-p="${z.k}"]`); if (p) p.textContent = zahlDe(z.p, z.p < 1 ? 2 : 1) + ' %'; }
  q('#rs').textContent = menge(T.summe); if (q('#rn') !== x) q('#rn').value = stueck(); if (q('#rg') !== x) q('#rg').value = zahlDe(R.gewicht); el.querySelectorAll('[data-b]').forEach(b => { b.textContent = menge(b.dataset.b * n, b.dataset.e); }); q('[data-re=sichern]').hidden = !alt || kern(alt) === kern(R);
};
export function eingabe(el, x, A, t) {
  const v = lies(x.value), d = x.dataset, alt = A.rezepte.liste.find(r => r.id === R?.id); if (!R || !Number.isFinite(v)) return;
  if (d.r) { R[d.r] = v; el.querySelector(`[data-o="${d.r}"]`).textContent = `${zahlDe(v, 1)} ${d.e}`; el.querySelector('#rp').innerHTML = plan(t); }
  else if (x.id === 'rn' && v > 0 && v <= 500) n = v; else if (x.id === 'rg' && v >= 50 && v <= 2000) R.gewicht = Math.round(v); else if (x.id === 'rh' && v >= 0 && v <= 10) R.hefe = v;
  else if (d.m && v > 0) { const z = teig(R, n).zeilen.find(y => y.k === d.m); if (z?.g) n = Math.min(500, n * v / z.g); } else return;
  frisch(el, x, alt);
}
export const klappe = d => { offen[d.dataset.auf] = d.open; };
const num = (f, k, was, max) => { const v = lies(f[k] || '0'); if (!Number.isFinite(v) || v < 0 || v > max) throw Error(`${was} stimmt nicht.`); return v; }, rund = v => Math.round(v * 1000) / 1000;
export async function klick(b, { A, api, tu, mal, maske, frage, melde }) {
  const d = b.dataset, da = r => { R = klon(r); }, sende = async (r, alt) => { const x = await api('admin/rezept', { rezept: { ...r, id: alt } }); da(x.rezepte.liste.find(y => y.id === x.rezepte.aktiv)); return x; };
  if (d.rz) { const x = await tu('rezept-aktiv', { id: d.rz }); if (x) { da(aktives(x)); mal(); } return; }
  if (d.n) n = Math.max(1, Math.min(500, (+d.n > 0 ? Math.floor(n + 1e-6) : Math.ceil(n - 1e-6)) + +d.n)); else if (d.gw) R.gewicht = Math.max(50, Math.min(2000, Math.round(R.gewicht) + +d.gw)); else if (d.set) n = Math.max(1, +d.set); else if (d.ha) { if (d.ha !== R.art) { R.hefe = rund(d.ha === 'trocken' ? R.hefe / 3 : R.hefe * 3); R.art = d.ha; } } else if ('haAuto' in d) { R.hefe = R.auto ? hefe(R) : R.hefe; R.auto = !R.auto; } else if (d.wx) R.weitere.splice(+d.wx, 1);
  else if (d.re === 'sichern') { const x = await tu('rezept', { rezept: R }); if (x) { da(aktives(x)); mal(); melde('Rezept gespeichert.'); } return; }
  else if (d.re === 'weg') { if (await frage('Rezept löschen?', `„${R.name}“ ist dann weg.`, 'Löschen')) { const x = await tu('rezept-loeschen', { id: R.id }); if (x) { da(aktives(x)); mal(); } } return; }
  else if (d.re === 'neu') return maske('Rezept speichern', `<label class="feld">Name<input name="name" required maxlength="40" placeholder="Zum Beispiel: Silvester-Teig"></label><label class="feld">Notiz (muss nicht sein)<textarea name="notiz" rows="3" maxlength="400">${esc(R.notiz)}</textarea></label>`, f => sende({ ...R, name: f.name, notiz: f.notiz }));
  else if (d.re === 'zutat') return maske('Weitere Zutat', `<label class="feld">Name<input name="name" required maxlength="28" placeholder="Zum Beispiel: Olivenöl"></label><label class="feld">Gramm für ${stueck()} Pizzen<input name="g" required inputmode="decimal"></label>`, async f => { const g = num(f, 'g', 'Die Menge', 1e5), T = teig(R, n); if (g >= T.summe / 2) throw Error('Das ist zu viel für diesen Teig.'); if (!g) throw Error('Wie viel Gramm sollen es sein?'); if (R.weitere.length >= 8) throw Error('Mehr als 8 weitere Zutaten gehen nicht.'); R.weitere.push({ name: f.name.trim(), p: rund(g * T.zeilen.reduce((a, z) => a + z.p, 0) / (T.summe - g)) }); return A; });
  else if (d.re === 'tippen') return maske('Eigenes Rezept', `<p>Tipp einfach die Mengen ab, wie sie im Rezept stehen. Danach rechnest du es auf jede Zahl um.</p><label class="feld">Name<input name="name" required maxlength="40"></label><label class="feld">Für wie viele Pizzen?<input name="st" required inputmode="decimal" value="4"></label><div class="zwo">${[['mehl', 'Mehl'], ['wasser', 'Wasser'], ['salz', 'Salz'], ['hefe', 'Hefe'], ['oel', 'Olivenöl'], ['zucker', 'Zucker']].map(([k, v]) => `<label class="feld">${v} in g<input name="${k}" inputmode="decimal" ${k === 'mehl' || k === 'wasser' ? 'required' : ''}></label>`).join('')}</div><label class="feld">Welche Hefe?<select name="art"><option value="frisch">Frische Hefe</option><option value="trocken">Trockenhefe</option></select></label><label class="feld">Notiz (muss nicht sein)<textarea name="notiz" rows="3" maxlength="400"></textarea></label>`,
    async f => { const m = num(f, 'mehl', 'Das Mehl', 1e5), s = num(f, 'st', 'Die Anzahl', 500); if (!m || !s) throw Error('Mehl und Anzahl brauche ich mindestens.'); const p = k => rund(num(f, k, 'Eine Menge', 1e5) / m * 100), g = ['mehl', 'wasser', 'salz', 'hefe', 'oel', 'zucker'].reduce((a, k) => a + num(f, k, 'Eine Menge', 1e5), 0); const x = await sende({ name: f.name, notiz: f.notiz, gewicht: Math.round(g / s * 100) / 100, wasser: p('wasser'), salz: p('salz'), hefe: p('hefe'), art: f.art, auto: false, raum: 24, temp: 21, kalt: 0, weitere: [['Olivenöl', p('oel')], ['Zucker', p('zucker')]].filter(y => y[1]).map(([name, q]) => ({ name, p: q })) }); n = s; return x; });
  else return; mal();
}
