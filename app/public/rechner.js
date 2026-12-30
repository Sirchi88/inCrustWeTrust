// Rechner: Ein Rezept ist eine feste Liste aus Schritten mit Zutaten und Wartezeiten für eine bestimmte Zahl Pizzen.
// Oben die Anzahl ändern rechnet nur die Anzeige um. Das gespeicherte Rezept ändert sich ausschließlich über „Rezept bearbeiten“.
import { esc } from './pizza.js';
export const zahlDe = (v, n = 0) => v.toLocaleString('de-DE', { maximumFractionDigits: n }), lies = v => parseFloat(String(v).replace(/\.(?=\d{3}(\D|$))/g, '').replace(',', '.'));
export const menge = (g, e = 'g') => (e === 'g' || e === 'ml') && g >= 1000 ? `${zahlDe(g / 1000, 2)} ${e === 'g' ? 'kg' : 'l'}` : `${zahlDe(g, g < 1 ? 2 : g < 20 ? 1 : 0)} ${e}`;
// Zum Abwiegen: Kilo nur bei glatten Zahlen, sonst genaue Gramm
const wiege = (g, e) => g >= 1000 && Math.round(g) % 100 ? `${zahlDe(g)} ${e}` : menge(g, e);
// Schlüssel für Einkauf und Preise. Wasser kommt aus der Leitung
const schluessel = name => { const k = name.trim().toLowerCase(); return /semola/.test(k) ? 'semola' : /wasser/.test(k) ? 'wasser' : /salz/.test(k) ? 'salz' : /hefe/.test(k) ? (/trocken/.test(k) ? 'hefe-trocken' : 'hefe-frisch') : /^(pizza)?mehl$/.test(k) ? 'mehl' : name.replace(/[^\p{L}\p{N} .,()&-]/gu, ' ').trim(); };
const wiegbar = z => z.e === 'g' || z.e === 'ml';
export const teigling = r => r.schritte.flatMap(s => s.zutaten).filter(wiegbar).reduce((a, z) => a + z.g, 0) / r.stueck;
// Alles für n Pizzen zusammengezählt, gleiche Zutaten aus mehreren Schritten werden eine Zeile
export function teig(r, n) {
  const m = new Map(); for (const z of r.schritte.flatMap(s => s.zutaten)) { let k = schluessel(z.name); if (!z.g) continue; if (m.has(k) && m.get(k).e !== z.e) k += ' ' + z.e; const x = m.get(k); x ? x.g += z.g * n / r.stueck : m.set(k, { k, name: z.name, e: z.e, g: z.g * n / r.stueck }); }
  return { summe: teigling(r) * n, zeilen: [...m.values()] };
}
export const aktives = A => A.rezepte.liste.find(r => r.id === A.rezepte.aktiv) || A.rezepte.liste[0];

let id = null, n = 0, gw = 0; const klon = r => JSON.parse(JSON.stringify(r));
export const wann = (t, min) => { const d = new Date(`${t.datum}T${t.von}:00`); d.setTime(d.getTime() - min * 6e4); return `${d.toLocaleDateString('de-DE', { weekday: 'short', day: 'numeric', month: 'numeric' })} um ${d.toLocaleTimeString('de-DE', { hour: '2-digit', minute: '2-digit' })}`; };
const dauer = m => [m >= 60 ? `${Math.floor(m / 60)} Std.` : '', m % 60 ? `${m % 60} Min.` : ''].filter(Boolean).join(' ');
const faktor = r => n / r.stueck * (gw ? gw / teigling(r) : 1);
export function rechner(A, t, pz) {
  const r = aktives(A); if (id !== r.id) { id = r.id; n = r.stueck; gw = 0; } const f = faktor(r), g = teigling(r), rest = i => r.schritte.slice(i).reduce((a, s) => a + s.pause, 0);
  return `<div class="rz" role="group" aria-label="Rezepte">${A.rezepte.liste.map(x => `<button data-rz="${esc(x.id)}" aria-pressed="${x.id === r.id}">${esc(x.name)}</button>`).join('')}<button data-re="neu">+ Neues Rezept</button></div>
    <section class="rk dunkel"><div class="gz"><button data-n="-1" aria-label="Eine Pizza weniger">−</button><label><input id="rn" inputmode="decimal" value="${zahlDe(n, 1)}" aria-label="Anzahl Pizzen"><span>Pizzen</span></label><button data-n="1" aria-label="Eine Pizza mehr">+</button></div>
      ${g ? `<div class="gz kl"><button data-gw="-10" aria-label="Teigling 10 Gramm leichter">−</button><label><input id="rg" inputmode="numeric" value="${zahlDe(gw || g)}" aria-label="Gewicht pro Teigling"><span>g pro Teigling</span></label><button data-gw="10" aria-label="Teigling 10 Gramm schwerer">+</button></div>` : ''}
      <div class="kn"><button data-re="grund">Wie im Rezept: ${zahlDe(r.stueck, 1)}</button>${t && pz ? `<button data-set="${pz}">Bestellt: ${pz}</button>` : ''}${t ? `<button data-set="${t.teiglinge}">Alle: ${t.teiglinge}</button>` : ''}</div></section>
    <section class="rk"><div class="rt_"><h2>${esc(r.name)}</h2><button data-re="aendern">Bearbeiten</button></div>${r.notiz ? `<p class="no">${esc(r.notiz)}</p>` : ''}
      <ol class="bg">${r.schritte.map((s, i) => `<li><h3>${esc(s.titel)}</h3>${t && rest(0) ? `<time>${i && !r.schritte[i - 1].pause ? 'Direkt danach' : wann(t, rest(i))}</time>` : ''}${s.zutaten.length ? `<div class="mg fe">${s.zutaten.map(z => `<div><span>${esc(z.name)}</span><b data-g="${z.g}" data-e="${esc(z.e)}">${wiege(z.g * f, z.e)}</b></div>`).join('')}</div>` : ''}${s.text ? `<p class="tx">${esc(s.text)}</p>` : ''}${s.pause ? `<div class="pau"><span>${esc(s.pt || 'Pause')}</span><b>${dauer(s.pause)}</b></div>` : ''}</li>`).join('')}</ol>
      ${g ? `<div class="mg"><div class="su"><span>Teig zusammen</span><b data-g="${g * r.stueck}" data-e="g">${wiege(g * r.stueck * f, 'g')}</b></div></div>` : ''}</section>
    <section class="rk"><h2>Auf jede Pizza</h2><div class="mg be">${A.zutaten.filter(z => z.fix || z.muss).map(z => `<div><span><b>${esc(z.name)}</b><small>${menge(z.menge, z.einheit)} pro Pizza</small></span><b data-b="${z.menge}" data-e="${esc(z.einheit)}">${menge(z.menge * n, z.einheit)}</b></div>`).join('')}</div></section>
    <div class="kn sp"><button class="v" data-re="aendern">Rezept bearbeiten</button><button data-re="kopie">Kopie zum Testen</button></div>`;
}
export function eingabe(el, x, A) {
  const v = lies(x.value), r = aktives(A); if (!Number.isFinite(v)) return; if (x.id === 'rn' && v > 0 && v <= 500) n = v; else if (x.id === 'rg' && v >= 50 && v <= 2000) gw = v; else return;
  const f = faktor(r); el.querySelectorAll('[data-g]').forEach(b => { b.textContent = wiege(b.dataset.g * f, b.dataset.e); }); el.querySelectorAll('[data-b]').forEach(b => { b.textContent = menge(b.dataset.b * n, b.dataset.e); });
}
export async function klick(b, { A, api, tu, mal, maske, frage }) {
  const d = b.dataset, r = aktives(A);
  if (d.rz) { id = null; if (d.rz === r.id) return mal(); return void await tu('rezept-aktiv', { id: d.rz }); }
  if (d.n) n = Math.max(1, Math.min(500, (+d.n > 0 ? Math.floor(n + 1e-6) : Math.ceil(n - 1e-6)) + +d.n)); else if (d.gw) gw = Math.max(50, Math.min(2000, Math.round(gw || teigling(r)) + +d.gw)); else if (d.set) n = Math.max(1, +d.set); else if (d.re === 'grund') { n = r.stueck; gw = 0; }
  else if (d.re === 'aendern') return bearbeite(r, 'Rezept bearbeiten', { A, api, tu, maske, frage });
  else if (d.re === 'kopie') return bearbeite({ ...klon(r), id: undefined, name: `${r.name} 2`.slice(0, 40) }, 'Kopie zum Testen', { A, api, tu, maske, frage });
  else if (d.re === 'neu') return bearbeite({ name: '', notiz: '', stueck: 6, schritte: [{ titel: 'Teig kneten', text: '', pause: 0, pt: '', zutaten: [['Mehl', 'g'], ['Wasser', 'ml'], ['Frische Hefe', 'g'], ['Salz', 'g']].map(([name, e]) => ({ name, g: '', e })) }, { titel: 'Teiglinge formen', text: '', pause: 0, pt: 'Stückgare', zutaten: [] }, { titel: 'Backen', text: '', pause: 0, pt: '', zutaten: [] }] }, 'Neues Rezept', { A, api, tu, maske, frage });
  else return; mal();
}

/* Rezept bearbeiten: jeder Schritt mit Überschrift, Zutaten, Text und Wartezeit frei änderbar */
const EINH = ['g', 'ml', 'EL', 'TL', 'Stück'], feldZahl = v => v === '' ? '' : String(v).replace('.', ',');
function bearbeite(r, titel, { A, api, tu, maske, frage }) {
  const W = klon(r); for (const s of W.schritte) { const h = s.pause && s.pause % 30 === 0; s.pz = s.pause ? feldZahl(h ? s.pause / 60 : s.pause) : ''; s.pe = s.pause && !h ? 'm' : 'h'; for (const z of s.zutaten) z.g = feldZahl(z.g); } W.stueck = feldZahl(W.stueck);
  const vorher = JSON.stringify(W), opt = (l, w) => l.map(([k, t]) => `<option value="${k}" ${k === w ? 'selected' : ''}>${t}</option>`).join('');
  const zeile = (z, i, j) => `<div class="zz"><input data-i="${i}" data-j="${j}" data-f="name" value="${esc(z.name)}" maxlength="28" placeholder="Zutat" aria-label="Zutat"><input data-i="${i}" data-j="${j}" data-f="g" value="${esc(z.g)}" inputmode="decimal" placeholder="0" aria-label="Menge"><select data-i="${i}" data-j="${j}" data-f="e" aria-label="Einheit">${opt(EINH.map(e => [e, e]), z.e)}</select><button type="button" data-tu="zweg" data-i="${i}" data-j="${j}" aria-label="Zutat entfernen">×</button></div>`;
  const schritt = (s, i, l) => `<section class="se"><header><b>${i + 1}</b><input data-i="${i}" data-f="titel" value="${esc(s.titel)}" maxlength="40" placeholder="Überschrift" aria-label="Überschrift von Schritt ${i + 1}"></header>${s.zutaten.map((z, j) => zeile(z, i, j)).join('')}<button type="button" class="plus" data-tu="zneu" data-i="${i}">+ Zutat</button><label class="feld">Was ist zu tun? (muss nicht sein)<textarea data-i="${i}" data-f="text" rows="2" maxlength="400">${esc(s.text)}</textarea></label>
    <div class="pz2"><label class="feld">Danach warten<input data-i="${i}" data-f="pz" value="${esc(s.pz)}" inputmode="decimal" placeholder="0"></label><label class="feld"><select data-i="${i}" data-f="pe" aria-label="Stunden oder Minuten">${opt([['h', 'Stunden'], ['m', 'Minuten']], s.pe)}</select></label></div><label class="feld">Name der Wartezeit<input data-i="${i}" data-f="pt" value="${esc(s.pt)}" maxlength="40" placeholder="Zum Beispiel: Stückgare"></label>
    <div class="sk"><button type="button" data-tu="hoch" data-i="${i}" ${i ? '' : 'disabled'}>↑ Hoch</button><button type="button" data-tu="runter" data-i="${i}" ${i < l - 1 ? '' : 'disabled'}>↓ Runter</button><button type="button" class="rot" data-tu="sweg" data-i="${i}" ${l > 1 ? '' : 'disabled'}>Löschen</button></div></section>`;
  maske(titel, `<label class="feld">Name<input data-f="name" value="${esc(W.name)}" maxlength="40" placeholder="Zum Beispiel: Silvester-Teig"></label><label class="feld">Mengen gelten für so viele Pizzen<input data-f="stueck" value="${esc(W.stueck)}" inputmode="decimal"></label><label class="feld">Notiz (muss nicht sein)<textarea data-f="notiz" rows="2" maxlength="400">${esc(W.notiz)}</textarea></label><h3>Schritte</h3><div id="sl"></div><button type="button" class="neu" data-tu="sneu">+ Schritt</button>${W.id && A.rezepte.liste.length > 1 ? '<div class="kn"><button type="button" class="rot" data-tu="weg">Ganzes Rezept löschen</button></div>' : ''}`,
    async () => {
      const zahl = (v, was, max) => { const x = String(v).trim() ? lies(v) : 0; if (!Number.isFinite(x) || x < 0 || x > max) throw Error(`${was} stimmt nicht.`); return x; };
      const neu = { id: W.id, name: W.name.trim(), notiz: W.notiz, stueck: zahl(W.stueck, 'Die Zahl der Pizzen', 100), schritte: W.schritte.map((s, i) => ({ titel: s.titel.trim(), text: s.text, pt: s.pt, pause: Math.round(zahl(s.pz, `Die Wartezeit bei Schritt ${i + 1}`, 1e4) * (s.pe === 'h' ? 60 : 1)), zutaten: s.zutaten.filter(z => z.name.trim() || String(z.g).trim()).map(z => ({ name: z.name.trim(), e: z.e, g: zahl(z.g, `${z.name.trim() || 'Eine Menge'} bei Schritt ${i + 1}`, 1e5) })) })) };
      const x = await api('admin/rezept', { rezept: neu }); id = null; return x;
    }, d => {
      const sl = d.querySelector('#sl'), mal = () => { sl.innerHTML = W.schritte.map((s, i) => schritt(s, i, W.schritte.length)).join(''); }; mal(); d.classList.add('rez');
      const merk = e => { const { i, j, f } = e.target.dataset; if (!f) return; (j !== undefined ? W.schritte[i].zutaten[j] : i !== undefined ? W.schritte[i] : W)[f] = e.target.value; }; d.addEventListener('input', merk); d.addEventListener('change', merk);
      // Eingabetaste soll nicht aus Versehen speichern
      d.addEventListener('keydown', e => { if (e.key === 'Enter' && e.target.tagName === 'INPUT') { e.preventDefault(); e.target.blur(); } });
      const zu = async () => { if (JSON.stringify(W) === vorher || await frage('Änderungen verwerfen?', 'Du hast noch nicht gespeichert.', 'Verwerfen')) d.close(); }; d.querySelector('[data-ab]').onclick = zu; d.addEventListener('cancel', e => { e.preventDefault(); zu(); });
      d.addEventListener('click', async e => {
        const b = e.target.closest('[data-tu]'); if (!b) return; const i = +b.dataset.i, l = W.schritte, w = b.dataset.tu; let hin;
        if (w === 'zneu') { if (l[i].zutaten.length >= 12) return; l[i].zutaten.push({ name: '', g: '', e: 'g' }); hin = `[data-i="${i}"][data-j="${l[i].zutaten.length - 1}"][data-f=name]`; } else if (w === 'zweg') l[i].zutaten.splice(+b.dataset.j, 1);
        else if (w === 'sneu') { if (l.length >= 15) return; l.push({ titel: '', text: '', pt: '', pz: '', pe: 'h', pause: 0, zutaten: [] }); hin = `[data-i="${l.length - 1}"][data-f=titel]`; }
        else if (w === 'hoch' || w === 'runter') { const j = i + (w === 'hoch' ? -1 : 1); [l[i], l[j]] = [l[j], l[i]]; } else if (w === 'sweg') { const s = l[i]; if ((s.titel || s.text || s.zutaten.length) && !await frage('Schritt löschen?', `„${s.titel || 'Ohne Überschrift'}“ verschwindet aus dem Rezept.`, 'Löschen')) return; l.splice(i, 1); }
        else if (w === 'weg') { if (await frage('Rezept löschen?', `„${r.name}“ ist dann weg.`, 'Löschen')) { d.close(); id = null; tu('rezept-loeschen', { id: W.id }); } return; }
        mal(); if (hin) sl.querySelector(hin)?.focus();
      });
    });
}
