// Bestellablauf für Gäste
import { male, esc, stil, spruch, bildUrl, calm, neuePizza, drauf, runter, stueck, pizzaHtml, flaeche, maleAlle, pfeile, kreisel, lade, datei, flasche, abfuellen } from './pizza.js';
import { anfahrt, setzeKarte } from './karte.js';
import { splash } from './splash.js';
import { backen } from './ofen.js';
import { admin, adminSitzung } from './admin.js';

const $ = s => document.querySelector(s), app = $('#app');
export const euro = c => (c / 100).toLocaleString('de-DE', { style: 'currency', currency: 'EUR' });
export const datum = (d, kurz) => new Date(d + 'T12:00:00Z').toLocaleDateString('de-DE', { weekday: kurz ? 'short' : 'long', day: 'numeric', month: kurz ? 'numeric' : 'long', timeZone: 'UTC' });
export async function api(pfad, daten = {}) {
  if (window.hofApi) return window.hofApi(pfad, daten, adminSitzung());
  let r, d; try { r = await fetch('/api/' + pfad, { method: 'POST', headers: { 'content-type': 'application/json', ...(adminSitzung() ? { 'x-sitzung': adminSitzung() } : {}) }, body: JSON.stringify(daten) }); d = await r.json(); } catch { throw Object.assign(Error('Keine Verbindung. Probier es gleich noch mal.'), { status: 0 }); }
  if (!r.ok) throw Object.assign(Error(d.fehler || 'Das hat nicht geklappt.'), { status: r.status }); return d;
}
let mt; export const melde = t => { const m = $('#meldung'); m.textContent = t; m.classList.add('an'); clearTimeout(mt); mt = setTimeout(() => m.classList.remove('an'), 2600); };
export const merke = { lies(k, s) { try { return JSON.parse(localStorage.getItem('hof-' + k)) ?? s; } catch { return s; } }, schreib(k, v) { try { v === null ? localStorage.removeItem('hof-' + k) : localStorage.setItem('hof-' + k, JSON.stringify(v)); } catch { } } };

let D, seite = 'start', B, akt = 0, meine = null, uhrT, arbeitet = false, versatz = 0;
const WA = '<svg viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="M12 2a10 10 0 0 0-8.600 15.100L2 22l5-1.300A10 10 0 1 0 12 2Zm0 2a8 8 0 1 1-4.300 14.700l-.4-.2-2.500.7.700-2.400-.3-.4A8 8 0 0 1 12 4ZM8.700 7.500c-.2 0-.5.1-.7.300-.3.300-.9.900-.9 2.100s.9 2.400 1 2.600c.1.200 1.800 2.800 4.400 3.800 2.200.9 2.600.7 3.100.6.500 0 1.500-.6 1.700-1.200.2-.6.2-1.100.2-1.200-.1-.1-.3-.2-.5-.3l-1.800-.9c-.2-.1-.4-.1-.6.1l-.8 1c-.1.200-.3.200-.5.100-.3-.1-1.100-.4-2-1.200-.8-.7-1.300-1.500-1.400-1.800-.1-.2 0-.4.100-.5l.4-.5.3-.4v-.5l-.8-1.900c-.2-.5-.4-.5-.6-.5Z"/></svg>';
// Bei geschlossenen Abenden steckt das Codewort im Link (hinter #, landet also nicht beim Server). So einladen kann nur Dani.
export const einladung = (t, wort, kl = 'cta wa-k', titel = 'Per WhatsApp einladen') => { const [d, z] = t.schluss.split('T'), link = window.hofApi ? '(hier steht später dein Link)' : location.origin + '/' + (wort ? '#w=' + encodeURIComponent(wort) : ''), text = `Am ${datum(t.datum)}${t.ab ? ` ab ${t.von} Uhr` : ''} läuft bei Dani der Pizzaofen!${wort ? ' Nur für uns, also bitte nicht weiterschicken.' : ''}\n\nBau dir deine eigene Pizza, bevor ich alles alleine aufesse. Bestellen geht bis ${datum(d)}, ${z} Uhr:\n${link}${wort ? `\n\nFalls du gefragt wirst, das Codewort ist: ${wort}` : ''}`; return `<a class="${kl}" href="https://wa.me/?text=${encodeURIComponent(text)}" target="_blank" rel="noopener">${WA}${titel}</a>`; };
const leer = () => ({ pizzen: [], getraenke: {}, slot: null, name: merke.lies('name', ''), token: null });
const Z = id => D.zutaten.find(z => z.id === id), G = id => D.getraenke.find(g => g.id === id);
const preis = p => D.einst.preis + p.ids.reduce((s, i) => s + (Z(i)?.preis || 0), 0);
// Familienabend: nirgends Preise
const geld = (c, frei = D.termin?.familie) => frei ? '' : euro(c);
const summe = () => B.pizzen.reduce((s, p) => s + preis(p), 0) + Object.entries(B.getraenke).reduce((s, [i, n]) => s + (G(i)?.preis || 0) * n, 0);
const namen = p => [D.zutaten.find(z => z.fix)?.name || 'Tomaten', ...D.zutaten.filter(z => p.ids.includes(z.id)).map(z => z.name)].slice(p.ids.length ? 1 : 0).join(', ');
const logo = '<span class="logo" role="img" aria-label="In Crust We Trust, Hof-Pizza by Dani"></span>';
const pfeilZ = '<svg viewBox="0 0 26 26" aria-hidden="true"><path d="M16 5l-8 8 8 8" fill="none" stroke="currentColor" stroke-width="3"/></svg>';
const pfeilW = '<svg viewBox="0 0 26 26" aria-hidden="true"><path d="M3 13h19M14 5l8 8-8 8" fill="none" stroke="currentColor" stroke-width="3"/></svg>';
const kopf = (t, z) => `<header class="kopf"><button data-zu="${z}" aria-label="Zurück">${pfeilZ}</button><h1>${t}</h1><i></i></header>`;
export const design = n => { document.body.className = 'd' + n; if (document.documentElement.className !== 'splash') document.querySelector('meta[name=theme-color]')?.setAttribute('content', getComputedStyle(document.body).getPropertyValue('--b2').trim()); };

// Zeigt die Startseite kurz in einer anderen Farbe, ohne etwas umzustellen. Antippen schließt sie früher
export const probe = (n, ms = 2000) => new Promise(ok => {
  const p = document.createElement('div'), m = document.querySelector('meta[name=theme-color]'), alt = m?.content; let zu = false; p.className = 'probe d' + n; p.innerHTML = ansicht.start().split('</section>')[0] + '</section>'; p.firstElementChild.inert = true; app.append(p); uhr(); kreisel(p.querySelector('.rad'));
  m?.setAttribute('content', getComputedStyle(p).getPropertyValue('--b2').trim()); p.animate({ opacity: [0, 1] }, { duration: 180 });
  const weg = () => { if (zu) return; zu = true; m?.setAttribute('content', alt); p.animate({ opacity: [1, 0] }, { duration: 200, fill: 'forwards' }); setTimeout(() => { p.remove(); ok(); }, 200); }; p.onclick = e => { e.stopPropagation(); weg(); }; setTimeout(weg, ms + 180);
});

// Bühne zum Durchblättern: für Getränke und genauso für die Nachspeise
// Pflicht für alle. Beim Ändern bleibt eine schon hinterlegte Adresse, wenn das Feld leer ist
const mailMuss = () => !B.alt?.mail;
const trinken = () => D.getraenke.filter(g => !g.nach), suess = () => D.getraenke.filter(g => g.nach), stueckN = () => suess().reduce((s, g) => s + (B.getraenke[g.id] || 0), 0);
const buehne = (l, nach) => { const w = nach ? 'Nachspeise' : 'Getränk'; return `<section class="ks ${nach ? 'nach' : ''}"><div class="buehne"><div class="wort" aria-hidden="true"></div>${l.map(g => `<div class="flp"><span>${flBild(g, 312)}</span></div>`).join('')}${l.length > 1 ? `<button data-dr="-1" aria-label="${nach ? 'Vorherige' : 'Vorheriges'} ${w}">${pfeilZ}</button><button data-dr="1" aria-label="${nach ? 'Nächste' : 'Nächstes'} ${w}">${pfeilZ}</button>` : ''}</div><h3 aria-live="polite"></h3><p class="hand"></p><div class="kauf"><span class="pr"></span><div class="pm"><button data-pm="-1" aria-label="Eins weniger">−</button><output aria-live="polite"></output><button data-pm="1" aria-label="Eins mehr">+</button><button class="rein" data-pm="1">In den Einkaufswagen</button></div></div><div class="tr">${l.map((g, k) => `<div><button data-tr="${k}" aria-label="${esc(g.name)}">${flBild(g, 58)}<u></u></button><button class="loe" data-loe="${esc(g.id)}" aria-label="${esc(g.name)} löschen">löschen</button></div>`).join('')}</div></section>`; };

const ansicht = {
  start() {
    const t = D.termin, offen = t && t.offen && t.max > 0, da = meine && meine.status !== 'storniert';
    const haupt = da ? `<button class="cta" data-zu="code">Deine Bestellung: Code ${meine.code}</button>` : D.zu ? '<button class="cta" id="wort">Codewort eingeben</button>' : offen ? '<button class="cta" id="los">Bau deine Pizza</button>' : `<button class="cta" disabled>${!t ? 'Bald geht es weiter' : !t.offen ? 'Bestellschluss vorbei' : 'Ausverkauft'}</button>`;
    return `<section class="hero"><div class="date">${logo}<div>${t ? `${esc(t.titel) || 'Nächster Pizza-Abend'}<b>${datum(t.datum).replace(', ', '<br>')}</b>${t.privat ? '<i class="priv">Nur für euch</i>' : ''}${t.ab ? `Los geht es ab ${t.von.replace(':00', '')} Uhr` : `Abholung ${t.von.replace(':00', '')} bis ${t.bis.replace(':00', '')} Uhr`}` : D.zu ? 'Der nächste Pizza-Abend<b>Geschlossene Gesellschaft</b>Rein kommt nur, wer das Codewort kennt' : 'Der nächste Pizza-Abend<b>steht noch nicht fest</b>Schau bald wieder vorbei'}</div></div>${t ? '<div class="uhr" id="uhr"></div>' : ''}
      <div class="big" aria-hidden="true">Pizza</div><div class="rad" id="rad" role="img" aria-label="So können die Pizzen aussehen">${['salami', 'schinken', 'mozzarella', 'diavolo'].map(p => `<span><img alt="" src="${datei(`img/p-${p}.webp`)}" draggable="false"></span>`).join('')}</div><img class="deko" alt="" src="${datei('img/basilikum0.webp')}">
      <div class="foot">${haupt}</div><div class="klein">${offen && da ? '<button class="link" id="los">Weitere Bestellung</button>' : ''}${(t || D.zu) && !da ? '<button class="link" data-zu="finden">Ich habe schon bestellt</button>' : ''}${D.beide ? `<button class="link" id="wechsel">${t.privat ? 'Zum offenen Pizza-Abend' : 'Zum geschlossenen Pizza-Abend'}</button>` : ''}</div></section>
      <section class="band"><div class="innen"><h2>${esc(D.einst.ueberTitel)}</h2><p class="abs">${esc(D.einst.ueberText)}</p><span class="sig">Dani</span></div></section>
      ${anfahrt(D.einst.anfahrt)}${D.wand?.length ? `<section class="wand"><h2>Wall of Pizza</h2><p>Das landet an diesem Abend alles im Ofen.</p><div>${wand().map(p => flaeche(p.z, p.s + p.i)).join('')}</div></section>` : ''}${t && offen && !t.privat ? `<section class="einladen"><h2>Wer fehlt noch?</h2><p>Alleine essen kann jeder.</p>${einladung(t)}</section>` : ''}<section class="gewinn"><button class="cta" id="gewinn">Gewinnspiel: Pizza for free</button></section>`;
  },
  belegen() {
    const p = B.pizzen[akt], gr = D.einst.gruppen, muss = D.zutaten.filter(z => z.gruppe === 'muss');
    return `<section class="seite beleg"><div class="fest-oben">${kopf(B.pizzen.length > 1 || B.fertig ? `Pizza Nummer ${akt + 1}` : 'Bau deine Pizza', B.fertig ? 'korb' : 'start')}<div class="plate" id="plate">${pizzaHtml(p, D.zutaten)}<svg class="arr" aria-hidden="true"></svg></div><p class="hint" id="hint" aria-live="polite"></p></div>
      <div class="karte">${letzte().length && !B.token ? `<button class="link nochmal" id="nochmal">Letzte Pizza nochmal</button>` : ''}${muss.length ? `<section class="muss"><h2>${esc(gr.muss)}</h2><div>${muss.map(z => `<div class="${z.fix ? 'tom' : ''}"><i>${z.bild ? `<img alt="" src="${bildUrl(z.bild)}">` : ''}</i><b${stil(z, 'name')}>${esc(z.name)}</b><em${stil(z, 'spruch')}>${spruch(z)}</em></div>`).join('')}</div></section>` : ''}${['fundament', 'haupt', 'zugabe'].map(g => { const l = D.zutaten.filter(z => z.gruppe === g); return l.length ? `<h2>${esc(gr[g])}</h2>${l.map(z => `<button class="z" data-k="${esc(z.id)}" aria-pressed="${p.ids.includes(z.id)}"><i>${z.bild ? `<img alt="" src="${bildUrl(z.bild)}">` : esc(z.name[0])}</i><span><b${stil(z, 'name')}>${esc(z.name)}</b><em${stil(z, 'spruch')}>${spruch(z)}</em></span>${z.preis ? `<small>+ ${euro(z.preis)}</small>` : ''}<u></u></button>`).join('')}` : ''; }).join('')}</div>
      <div class="unten"><button class="cta" id="fertig"><span class="l">Passt die Pizza?<small>Weiter zur Bestellung</small></span><span class="p"><span id="pp"></span>${pfeilW}</span></button></div></section>`;
  },
  korb() {
    const max = Math.min(D.einst.maxPizzen, B.token ? D.einst.maxPizzen : D.termin.max), n = B.pizzen.length;
    return `<section class="seite">${kopf('Deine Bestellung', 'start')}<div class="block schau"><div class="stolz ${n > 1 ? 'zu2' : ''}">${B.pizzen.map((p, i) => `<article><button class="lupe" aria-label="Pizza ${i + 1} groß ansehen">${flaeche(p.ids, p.saat, 640, true)}</button><h2>${n > 1 ? `Pizza ${i + 1}` : 'Deine Pizza'} <span>${geld(preis(p))}</span></h2><p class="hand">${esc(namen(p))}</p><button class="link" data-aendern="${i}">Ändern</button><button class="link" data-weg-p="${i}">Entfernen</button></article>`).join('')}</div>
      ${n < max ? '<button class="still" id="noch">Noch eine Pizza dazu</button>' : ''}<button class="link al_" id="allerg">Allergene</button></div>
      <div class="unten"><button class="cta zeile" data-dann="korb"><span>Weiter ${ziel(dann('korb'))}</span><span class="p">${geld(summe())}${pfeilW}</span></button></div></section>`;
  },
  getraenke() { return `<section class="seite">${kopf('Was zu trinken?', 'korb')}${buehne(trinken())}<div class="unten" id="wahl"></div></section>`; },
  nachspeise() { return `<section class="seite">${kopf('Bock auf Nachspeise?', davor('nachspeise'))}${buehne(suess(), true)}<div class="unten" id="wahl"></div></section>`; },
  abholen() {
    const n = B.pizzen.length, t = D.termin;
    if (t.ab) B.slot = t.von;
    return `<section class="seite">${kopf(t.ab ? 'Wer isst mit?' : 'Wann kommst du?', davor('abholen'))}<form class="block" id="form" novalidate>${t.ab ? `<p class="abzeit">${datum(t.datum)}<b>ab ${t.von} Uhr</b></p>` : `<p style="text-align:center">${datum(t.datum)}. Durchgestrichene Zeiten sind schon voll.</p><div class="zeiten" role="group" aria-label="Abholzeit">${t.slots.map(s => `<button type="button" data-slot="${s.zeit}" aria-pressed="${B.slot === s.zeit}" ${s.frei >= n || (B.token && B.alt.slot === s.zeit && s.frei + B.alt.n >= n) ? '' : 'disabled'}>${s.zeit}</button>`).join('')}</div>`}
      <label class="feld"><span>Dein Name <b class="stern">*</b></span><input id="name" aria-required="true" name="name" autocomplete="given-name" maxlength="40" value="${esc(B.name)}" placeholder="Damit ich weiß, wer verfressen ist"></label>
      ${D.mail ? `<label class="feld"><span>E-Mail ${mailMuss() ? '<b class="stern">*</b>' : ''}</span><input id="mail" type="email" autocomplete="email" autocapitalize="off" maxlength="100" value="${esc(B.mail || '')}" placeholder="${esc(B.alt?.mail ? `Bleibt ${B.alt.mail}` : 'Für deine Bestätigung')}"></label><p class="mh">Nur für diese Bestellung. Nach dem Pizza-Abend lösche ich sie.</p>` : ''}
      <div class="rech">${B.pizzen.map((p, i) => `<div class="mini"><span class="mb">${flaeche(p.ids, p.saat, 160, true)}</span><span>Pizza ${i + 1}<small class="hand">${esc(namen(p))}</small></span><span>${geld(preis(p))}</span></div>`).join('')}${Object.entries(B.getraenke).filter(([i, x]) => x && G(i)).map(([i, x]) => `<div class="mini"><span class="mb">${flBild(G(i), 52)}</span><span>${x} × ${esc(G(i).name)}</span><span>${geld(G(i).preis * x)}</span></div>`).join('')}${t.familie ? '' : `<div class="su"><span>Zusammen</span><span>${euro(summe())}</span></div><p>${esc(D.einst.zahlung)}</p>`}</div><button type="button" class="link al_" id="allerg">Allergene</button></form>
      <div class="unten"><button class="cta" id="ab" form="form">${B.token ? 'Änderung speichern' : 'Ab in den Ofen'}</button></div></section>`;
  },
  code() {
    const o = meine, tot = o.status === 'storniert';
    return `<section class="seite">${kopf(tot ? 'Storniert' : 'Bestellt', 'start')}<div class="code"><div class="tick ${tot ? 'aus' : ''}"><p>Dein Abholcode, ${esc(o.name)}</p><div class="num">${o.code}</div><p><b>${datum(o.datum)}, ${o.ab ? 'ab ' : ''}${o.slot} Uhr</b></p><div class="zettel">${o.pizzen.map((p, i) => `<div class="pi"><button class="lupe" aria-label="Pizza ${i + 1} groß ansehen">${flaeche(p.z.map(x => x.id), i + 1)}</button><div><b>Pizza ${i + 1}</b><p class="hand">${esc(p.z.map(x => x.name).join(', ') || 'San-Marzano-Tomaten')}</p></div><span>${geld(p.preis, o.familie)}</span></div>`).join('')}${o.getraenke.map(g => `<div class="pi"><span class="fb">${flBild(G(g.id), 92)}</span><div><b>${g.n} × ${esc(g.name)}</b></div><span>${geld(g.preis * g.n, o.familie)}</span></div>`).join('')}${o.familie ? '' : `<div class="rech"><div class="su"><span>Zusammen</span><span>${euro(o.summe)}</span></div></div>`}</div></div>
      ${tot ? '<p class="shot">Deine Bestellung ist storniert.</p>' : `<p class="shot">Mach jetzt einen Screenshot! Mit deinem Namen und der ${o.code} kommst du jederzeit wieder zu deiner Bestellung.</p>${o.mail && D.mail ? `<div class="spam_"><svg viewBox="0 0 32 32" aria-hidden="true"><path d="M3 7h26v18H3zM3 8l13 10L29 8" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linejoin="round"/></svg><div><b>Schau in dein Spam-Fach!</b><p>Deine Bestätigung an <span class="nb">${esc(o.mail)}</span> landet wahrscheinlich dort. Tipp in der Mail auf „Kein Spam“.</p></div></div>` : ''}${o.familie ? '' : `<p>${esc(D.einst.zahlung)}</p>`}<button class="cta" id="kal">In den Kalender</button>${anfahrt(D.einst.anfahrt, true)}${o.aenderbar ? '<div class="zwei"><button class="still" id="umbau">Ändern</button><button class="still" id="storno">Stornieren</button></div>' : '<p>Ändern oder stornieren geht nicht mehr. Sag Dani direkt Bescheid.</p>'}`}<button class="cta" data-zu="start">Zurück zur Startseite</button></div></section>`;
  },
  finden() { return `<section class="seite">${kopf('Deine Bestellung', 'start')}<form class="block" id="such"><p>Gib deinen Namen und deinen Abholcode ein.</p><label class="feld">Name<input id="sname" autocomplete="given-name" maxlength="40" value="${esc(merke.lies('name', ''))}"></label><label class="feld">Abholcode<input id="scode" inputmode="numeric" maxlength="2" placeholder="Zwei Zahlen"></label><button class="cta" style="margin-top:22px">Bestellung zeigen</button></form></section>`; },
};
// Liste baut sich nacheinander auf, 20 ms Abstand je Punkt
const staffel = () => { if (!calm) app.querySelectorAll('.karte > *').forEach((e, i) => e.animate([{ opacity: 0, transform: 'translateY(14px)' }, { opacity: 1, transform: 'none' }], { duration: 320, delay: i * 20, easing: 'cubic-bezier(.2,.7,.3,1)', fill: 'backwards' })); };
const zeige = (s, hoch = true) => { seite = s; clearInterval(uhrT); app.innerHTML = ansicht[s](); if (hoch) scrollTo(0, 0); maleAlle(app, D.zutaten); if (s === 'start') { kreisel($('#rad')); uhr(); uhrT = setInterval(uhr, 1000); lange(); } if (s === 'belegen') { staffel(); stand(); pfeile($('#plate'), B.pizzen[akt], D.zutaten); } if (s === 'belegen' || s === 'korb' || s === 'getraenke') abfuellen(D.getraenke); if (s === 'getraenke' || s === 'nachspeise') { trink = 0; warN = 0; theke($('.ks')); auftritt($('.ks')); if (s === 'nachspeise') kakao($('.ks')); } if (s === 'code' && meine) abfuellen(meine.getraenke.map(g => G(g.id)).filter(Boolean)); if (s === 'abholen') { lade(datei('img/ofen.jpg')); lade(datei('img/schieber.webp')); } };
// Ablauf nach der Pizza: Getränke und Nachspeise sind eigene Seiten und fallen weg, wenn es keine gibt
const WEG = ['korb', 'getraenke', 'nachspeise', 'abholen'], ZIEL = { getraenke: 'zu den Getränken', nachspeise: 'zur Nachspeise', abholen: 'zur Abholzeit' }, ziel = s => s === 'abholen' && D.termin.ab ? 'zum Abschluss' : ZIEL[s];
const gibtEs = s => s === 'getraenke' ? trinken().length : s === 'nachspeise' ? suess().length : true;
const dann = s => WEG.slice(WEG.indexOf(s) + 1).find(gibtEs), davor = s => WEG.slice(0, WEG.indexOf(s)).reverse().find(gibtEs);
// Unter der Bühne steht ein großes „Nein, danke“, bis etwas im Wagen liegt
let warN = 0;
const weiter = () => {
  const w = $('#wahl'); if (!w) return; const n = $('.ks').liste.reduce((s, g) => s + (B.getraenke[g.id] || 0), 0), z = `Weiter ${ziel(dann(seite))}`;
  w.innerHTML = n ? `<button class="cta zeile" data-dann="${seite}"><span>${z}<small>${n} im Einkaufswagen</small></span><span class="p">${geld(summe())}${pfeilW}</span></button>` : `<button class="cta nein" data-dann="${seite}">Nein, danke<small>${z}</small></button>`;
  if (!calm && !n !== !warN) w.firstChild.animate([{ transform: 'scale(.94)' }, { transform: 'none' }], { duration: 260, easing: 'cubic-bezier(.3,1.6,.5,1)' }); warN = n;
};
const uhr = () => { const u = $('#uhr'); if (!u) return; const t = D.termin, j = Date.now() + versatz, r = t.beginn - j; if (r <= 0) { u.textContent = j < t.ende ? 'Der Ofen läuft!' : 'Schön war’s!'; return; } const m = r / 6e4 | 0, tg = m / 1440 | 0, st = (m / 60 | 0) % 24; u.innerHTML = (tg ? [[tg, tg === 1 ? 'Tag' : 'Tage'], [st, 'Std'], [m % 60, 'Min']] : [[st, 'Std'], [m % 60, 'Min'], [(r / 1000 | 0) % 60, 'Sek']]).map(([a, b]) => `<span><b>${a}</b>${b}</span>`).join(''); };
const stand = t => { const n = B.pizzen[akt].ids.length; $('#hint').textContent = t || (n > 1 ? `${n} von ${D.einst.maxZutaten} Zutaten` : 'Tipp auf eine Zutat, sie fliegt auf die Pizza'); $('#pp').textContent = geld(preis(B.pizzen[akt])); };
// Die Standardbelegung liegt auf jeder Pizza und lässt sich nicht abwählen
const mitMuss = ids => [...new Set([...D.zutaten.filter(z => z.muss).map(z => z.id), ...ids])].filter(Z).slice(0, D.einst.maxZutaten);
const frischePizza = (ids = []) => neuePizza(mitMuss(ids), D.zutaten, saat());
const letzte = () => merke.lies('letzte', []).map(p => p.filter(Z)).filter(p => p.some(i => !Z(i).muss));
const flBild = (g, h) => g?.bild ? `<img class="flb" alt="" data-fl="${esc(g.id)}" src="${flasche(g)}" style="${g.nach ? `width:${h * .9}px;height:auto` : `--s:${GROESSE[g.bild] || 1};height:${h * (GROESSE[g.bild] || 1)}px`}" draggable="false">` : '';
const GROESSE = { energy: .86, spezi2: .97 }; // Diese Flaschen sind in echt kleiner
// Ungerade Anzahl: eine Pizza des Hauses füllt die letzte Lücke
const wand = () => D.wand.length % 2 ? [...D.wand, { z: ['kaese', 'salami', 'basilikum'].filter(Z), s: 77, i: 0 }] : D.wand;
const saat = () => 1 + (Math.random() * 9000 | 0);

function lege(id) {
  const p = B.pizzen[akt], z = Z(id); if (z.muss) return melde(`${z.name} bleibt drauf. Sonst ist es nur Brot.`); const an = !p.ids.includes(id), b = app.querySelector(`.z[data-k="${CSS.escape(id)}"]`), box = $('#plate .top'), g = box.querySelector(`[data-k="${CSS.escape(id)}"]`);
  if (an && p.ids.length >= D.einst.maxZutaten) return melde(`${D.einst.maxZutaten} Zutaten sind das Maximum. Der Teig hat auch Gefühle.`);
  const alt = p.pos[id]; an ? drauf(p, z) : runter(p, id); b?.setAttribute('aria-pressed', an); stand();
  const r = box.getBoundingClientRect(), q = b.querySelector('i').getBoundingClientRect(), X = q.left + q.width / 2 - r.left, Y = q.top + q.height / 2 - r.top, f = r.width / 400, at = (x, y, a, s) => `translate(-50%,-50%) translate(${x}px,${y}px) rotate(${a}deg) scale(${s})`;
  if (an) { g.innerHTML = p.pos[id].map((s, i) => stueck(z, s, i, false)).join(''); if (!calm) [...g.children].forEach((e, i) => { const s = p.pos[id][i], dx = X - s[0] * f, dy = Y - s[1] * f; e.animate([{ transform: at(dx, dy, s[2] - 200, .5), opacity: 0 }, { opacity: 1, offset: .12 }, { transform: at(dx * .4, dy * .3 - 46, s[2] - 60, 1.6), offset: .6, easing: 'ease-in' }, { transform: at(0, 0, s[2], .9), offset: .88 }, { transform: at(0, 0, s[2], 1) }], { duration: 640, delay: i * 55, fill: 'backwards', easing: 'ease-out' }); }); }
  else [...g.children].forEach((e, i) => { if (calm) return e.remove(); const s = alt[i]; e.animate([{ transform: at(0, 0, s[2], 1) }, { transform: at(X - s[0] * f, Y - s[1] * f, s[2] + 180, .4), opacity: 0 }], { duration: 300, delay: i * 18, fill: 'forwards', easing: 'ease-in' }).onfinish = () => e.remove(); });
  pfeile($('#plate'), p, D.zutaten, an ? id : null); if (an && !calm) setTimeout(() => { $('.pz')?.animate([{ scale: '1' }, { scale: '1.035 .97' }, { scale: '1' }], { duration: 260, easing: 'ease-out' }); }, 600);
}

// Codewort aus dem Einladungslink merken und aus der Adresszeile nehmen
let karteDa = false, lieberOffen = false;
const ausLink = () => { const m = location.hash.match(/^#w=(.+)$/); if (!m) return false; try { merke.schreib('wort', decodeURIComponent(m[1]).slice(0, 60)); } catch { } history.replaceState(null, '', location.pathname); return true; }; ausLink();
// Der Link aus der Bestätigungsmail öffnet genau diese Bestellung
const perMail = (() => { const m = location.hash.match(/^#b=([0-9a-f]{36})$/); if (m) { merke.schreib('token', m[1]); history.replaceState(null, '', location.pathname); } return !!m; })();
addEventListener('hashchange', () => { if (ausLink()) location.reload(); });
const wort = () => merke.lies('wort', null) || undefined;
export async function neuLaden() { const v = await api('start', { wort: wort(), token: merke.lies('token', null) || undefined, offen: lieberOffen || undefined }); if (v.falsch) merke.schreib('wort', null); if (!karteDa && v.einst.anfahrt?.strasse) { try { setzeKarte((await api('karte')).karte); karteDa = true; } catch { } } D = v; versatz = v.jetzt - Date.now(); design(D.einst.design); return D; }
async function holeMeine() { const t = merke.lies('token', null); if (!t) return meine = null; try { meine = await api('meine', { token: t }); if (meine.termin !== D.termin?.id) meine = null; } catch (e) { if (e.status === 404) merke.schreib('token', null); meine = null; } }
export async function heim() { await neuLaden(); await holeMeine(); zeige('start'); }

const huepf = (e, w = 1.4) => { if (!calm) e?.animate([{ transform: 'scale(1)' }, { transform: `scale(${w})` }, { transform: 'scale(1)' }], { duration: 320, easing: 'cubic-bezier(.3,1.6,.5,1)' }); };
// Flasche fliegt im Bogen von der Bühne in die Übersicht, erst dort springt die Zahl um
function flieg(el, von, ziel, src) {
  const u = ziel.querySelector('u'), a = von.getBoundingClientRect(), z = ziel.getBoundingClientRect(), f = Object.assign(new Image(), { src, className: 'flug', alt: '' }), h = 150, b = h * a.width / a.height, x0 = a.left + a.width / 2, y0 = a.top + a.height * .5, x1 = z.left + z.width / 2, y1 = z.top + z.height * .45, F = [];
  f.style.cssText = `width:${b}px;height:${h}px;margin:${-h / 2}px 0 0 ${-b / 2}px`; document.body.append(f);
  for (let i = 0; i <= 14; i++) { const t = i / 14; F.push({ transform: `translate(${x0 + (x1 - x0) * t + Math.sin(t * Math.PI) * 60}px,${y0 + (y1 - y0) * t - Math.sin(t * Math.PI) * 70}px) scale(${1 - .62 * t}) rotate(${Math.sin(t * Math.PI) * 24}deg)`, opacity: t < .1 ? t * 10 : 1 }); }
  f.animate(F, { duration: 480, easing: 'cubic-bezier(.4,.05,.7,.95)' }).onfinish = () => { f.remove(); if (el.isConnected) { el.zeig(); huepf(u, 1.5); } };
}
// Knopf wird beim Absenden zum Balken und dann zum Haken
function sende(b) {
  if (calm) return { fertig: async () => { }, zurueck() { } }; const o = document.createElement('div'), warte = ms => new Promise(r => setTimeout(r, ms)), t0 = performance.now(); o.className = 'sende'; o.setAttribute('role', 'status');
  o.innerHTML = '<s style="--v:0;--d:.9s"></s><p></p>'; b.parentElement.append(o); const s = o.firstChild, p = o.lastChild, k = b.animate([{ transform: 'none', opacity: 1 }, { transform: 'scale(1,.2)', opacity: 1, offset: .85 }, { transform: 'scale(1,.2)', opacity: 0 }], { duration: 230, easing: 'cubic-bezier(.5,0,.7,.5)', fill: 'forwards' });
  s.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 60, delay: 190, fill: 'backwards' }); setTimeout(() => s.style.setProperty('--v', .82), 230);
  return {
    async fertig(text) {
      await warte(Math.max(0, 900 - performance.now() + t0)); s.style.setProperty('--d', '.2s'); s.style.setProperty('--v', 1); await warte(220);
      s.animate([{ clipPath: 'inset(0 0% round 9px)', opacity: 1 }, { clipPath: 'inset(0 46% round 9px)', opacity: 0 }], { duration: 200, easing: 'ease-in', fill: 'forwards' }); await warte(150);
      p.innerHTML = `<svg viewBox="0 0 52 52" aria-hidden="true"><circle cx="26" cy="26" r="26" fill="#1f6b38"/><path d="M15 27l8 8 15-17" fill="none" stroke="#fff" stroke-width="5" stroke-linecap="round" stroke-linejoin="round" pathLength="1" stroke-dasharray="1"/></svg>${esc(text)}`;
      p.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 90, fill: 'forwards' }); p.firstChild.animate([{ transform: 'scale(.2)' }, { transform: 'none' }], { duration: 400, easing: 'cubic-bezier(.3,1.6,.5,1)' }); p.querySelector('path').animate([{ strokeDashoffset: 1 }, { strokeDashoffset: 0 }], { duration: 280, delay: 120, easing: 'ease-out', fill: 'backwards' }); await warte(850);
    },
    zurueck() { k.cancel(); o.remove(); }
  };
}
// Flaschen für die Ofen-Szene: erst jede Sorte einmal, dann weitere, höchstens fünf
const reihe = () => { const l = Object.entries(B.getraenke).filter(([i, n]) => n && G(i)?.bild), r = []; for (let k = 0; k < 12; k++) for (const [i, n] of l) if (n > k) r.push(flasche(G(i))); return r.slice(0, 5); };
async function absenden(e) {
  e.preventDefault(); if (arbeitet) return; B.name = $('#name').value.trim(); if (!B.slot) return melde('Such dir noch eine Abholzeit aus.'); if (B.name.length < 2) { $('#name').classList.add('fehlt'); $('#name').focus(); return melde('Ohne Namen keine Pizza. Wer ist hier verfressen?'); }
  const mf = $('#mail'); B.mail = mf?.value.trim() || ''; if (mf && !B.mail && mf.validity.valid && mailMuss()) { mf.classList.add('fehlt'); mf.focus(); return melde('Deine E-Mail fehlt noch. Dahin geht deine Bestätigung.'); } if (mf && (!mf.validity.valid || (B.mail && !/@.+\../.test(B.mail)))) { mf.classList.add('fehlt'); mf.focus(); return melde('Die E-Mail-Adresse stimmt noch nicht ganz.'); }
  arbeitet = true; $('#ab').disabled = true; const neu = !B.token, knopf = sende($('#ab'));
  try {
    const p0 = B.pizzen[0], flaschen = reihe(), o = await api('bestellen', { termin: D.termin.id, token: B.token || undefined, wort: wort(), name: B.name, slot: B.slot, mail: B.mail || undefined, pizzen: B.pizzen.map(p => p.ids), getraenke: B.getraenke });
    merke.schreib('token', o.token); merke.schreib('name', B.name); merke.schreib('letzte', B.pizzen.map(p => p.ids)); meine = o; await knopf.fertig(neu ? 'Ist im Ofen!' : 'Gespeichert!'); let zu; if (neu) { try { zu = await backen(p0, D.zutaten, flaschen); } catch (f) { console.warn(f); document.querySelector('.ofen')?.remove(); document.body.classList.remove('fest'); } }
    B = leer(); zeige('code'); zu?.(); neuLaden().catch(() => { });
  } catch (f) { knopf.zurueck(); melde(f.message); if (f.status === 409) { try { const alt = B.slot; await neuLaden(); if (!D.termin) { zeige('start'); } else { for (const p of B.pizzen) for (const i of [...p.ids]) if (!Z(i)) runter(p, i); for (const i of Object.keys(B.getraenke)) if (!G(i)) delete B.getraenke[i]; const s = D.termin.slots.find(x => x.zeit === alt); if (!B.token && (!s || s.frei < B.pizzen.length)) B.slot = null; zeige('abholen', false); } } catch { } } else if ($('#ab')) $('#ab').disabled = false; }
  arbeitet = false;
}
export const frage = (t, text, ja) => new Promise(ok => { const d = document.createElement('dialog'); d.innerHTML = `<h2>${esc(t)}</h2><p>${esc(text)}</p><div class="zwei"><button class="still" value="0">Nein</button><button class="cta" value="1">${esc(ja)}</button></div>`; document.body.append(d); d.onclick = e => { const b = e.target.closest('button'); if (b) d.close(b.value); }; d.onclose = () => { ok(d.returnValue === '1'); d.remove(); }; d.showModal(); });

/* Getränke-Karussell: eine Flasche groß, wischen, Pfeile oder unten antippen */
let trink = 0;
function theke(el) {
  if (!el) return; const suesses = el.classList.contains('nach'), l = suesses ? suess() : trinken(), n = l.length; trink = Math.min(trink, n - 1); const q = s => el.querySelector(s), fl = [...el.querySelectorAll('.flp')], b = q('.buehne'); let zug = null;
  const lage = (v = 0) => fl.forEach((e, i) => { let o = i - trink - v; if (n > 2) { o = ((o % n) + n) % n; if (o > n / 2) o -= n; } const a = Math.min(1, Math.abs(o)); e.style.transform = `translateX(${o * Math.min(b.clientWidth * .39, 230)}px) scale(${1 - a * .44}) rotate(${o * 5}deg)`; e.style.opacity = Math.abs(o) > 1.6 ? 0 : 1 - a * .45; e.style.zIndex = 5 - Math.round(Math.abs(o)); });
  const gross = () => el.style.setProperty('--fh', Math.max(130, Math.min(620, b.clientHeight - 52)) + 'px');
  el.zeig = () => { const g = l[trink], k = g.kurz || g.name; el.style.background = g.farbe || '#b3231a'; const w = q('.wort'); if (w.textContent !== k) { w.textContent = k; const f = Math.min(170, b.clientWidth * 2.1 / k.length); w.style.fontSize = f + 'px'; if (w.scrollWidth > b.clientWidth) w.style.fontSize = f * b.clientWidth / w.scrollWidth * .96 + 'px'; } q('h3').textContent = g.name; q('.hand').textContent = g.spruch || ''; q('.pr').innerHTML = D.termin?.familie ? '' : euro(g.preis) + (suesses ? '<small>pro Stück</small>' : ''); const z = B.getraenke[g.id] || 0; q('output').textContent = z; q('.rein').hidden = !!z; for (const e of q('.pm').children) if (e.className !== 'rein') e.hidden = !z; weiter();
    el.querySelectorAll('[data-tr]').forEach((e, i) => { const m = B.getraenke[l[i].id] || 0; e.setAttribute('aria-pressed', i === trink); e.querySelector('u').textContent = m || ''; e.nextElementSibling.hidden = !m; }); gross(); lage(); };
  el.geh = i => { trink = (i + n) % n; el.zeig(); const t = el.querySelectorAll('.tr > div')[trink], r = q('.tr'); r.scrollTo({ left: t.offsetLeft - r.clientWidth / 2 + t.offsetWidth / 2, behavior: calm ? 'auto' : 'smooth' }); };
  b.onpointerdown = e => { if (e.target.closest('button')) return; zug = { x: e.clientX, d: 0 }; try { b.setPointerCapture(e.pointerId); } catch { } b.classList.add('zug'); };
  b.onpointermove = e => { if (zug) { zug.d = e.clientX - zug.x; lage(-zug.d / Math.min(b.clientWidth * .39, 230)); } };
  b.onpointerup = b.onpointercancel = () => { if (!zug) return; const d = zug.d; zug = null; b.classList.remove('zug'); Math.abs(d) > 34 ? el.geh(trink + (d < 0 ? 1 : -1)) : lage(); };
  el.liste = l; el.zeig();
}
// Flasche oder Teller federt herein
function auftritt(el) {
  if (calm) return; el.querySelectorAll('.flp > span')[trink]?.animate([{ transform: 'translateY(-70px) scale(.5) rotate(-14deg)', opacity: 0 }, { transform: 'none', opacity: 1 }], { duration: 620, easing: 'cubic-bezier(.3,1.5,.5,1)', fill: 'backwards' }); el.querySelector('.wort').animate([{ opacity: 0, letterSpacing: '.2em' }, { opacity: .22, letterSpacing: '0' }], { duration: 600, easing: 'ease-out' });
}
// Zur Nachspeise rieselt Kakao
function kakao(el) {
  if (calm || !el) return; const b = el.querySelector('.buehne'), w = b.clientWidth, h = b.clientHeight, c = Object.assign(document.createElement('canvas'), { className: 'kakao', width: w * 2, height: h * 2 }), x = c.getContext('2d'), t0 = performance.now();
  b.append(c); const k = Array.from({ length: 150 }, () => ({ x: w * (.5 + (Math.random() + Math.random() - 1) * .42), t: 350 + Math.random() * 1300, v: .16 + Math.random() * .2, r: .7 + Math.random() * 1.9, s: Math.random() * 6 }));
  const bild = () => { const t = performance.now() - t0; if (!c.isConnected || t > 3600) return c.remove(); x.setTransform(2, 0, 0, 2, 0, 0); x.clearRect(0, 0, w, h); for (const f of k) { const d = t - f.t; if (d < 0) continue; const y = d * f.v - 6, a = 1 - Math.max(0, y / h - .5) * 2.4; if (a <= 0) continue; x.fillStyle = `rgba(${f.s > 3 ? '232,196,160' : '150,92,58'},${a * .9})`; x.beginPath(); x.arc(f.x + Math.sin(d / 260 + f.s) * 5, y, f.r, 0, 7); x.fill(); } requestAnimationFrame(bild); }; bild();
}
/* Pizza kurz groß zeigen */
function lupe(c) {
  const r = c.getBoundingClientRect(), d = document.createElement('div'), g = Math.min(innerWidth * .94, innerHeight * .8, 640), n = Object.assign(document.createElement('canvas'), { width: 1000, height: 1000 }), aus = () => { if (d.weg) return; d.weg = 1; clearTimeout(t); d.classList.remove('an'); n.style.transform = klein; setTimeout(() => d.remove(), calm ? 0 : 380); };
  const klein = `translate(${r.left + r.width / 2 - innerWidth / 2}px,${r.top + r.height / 2 - innerHeight / 2}px) scale(${r.width / g}) rotate(-40deg)`; d.className = 'gross-pizza'; n.style.cssText = `width:${g}px;height:${g}px;transform:${klein}`; d.append(n); document.body.append(d); d.onclick = aus; const t = setTimeout(aus, 1500 + (calm ? 0 : 300));
  male(n, neuePizza(JSON.parse(c.dataset.ids), D.zutaten, +c.dataset.saat), D.zutaten, !c.dataset.roh).then(() => requestAnimationFrame(() => requestAnimationFrame(() => { if (!d.weg) { d.classList.add('an'); n.style.transform = 'none'; } })));
}

/* Gewinnspiel ohne Gewinn: Es ist immer die andere Zahl */
function gewinnspiel() {
  const d = document.createElement('dialog'); d.className = 'spiel'; document.body.append(d); d.onclose = () => d.remove(); let runde = 0, rest = null;
  const misch = l => l.map(x => [Math.random(), x]).sort((a, b) => a[0] - b[0]).map(x => x[1]);
  const trost = ['Knapp daneben ist auch nicht gewonnen.', 'So nah dran war heute noch keiner.', 'Deine Chancen steigen. Glaub ich.', 'Vielleicht liegt es an dir.', 'Der Teig lacht schon.'];
  const mal = (t, text, zahlen) => { d.innerHTML = `<h2>${t}</h2><p aria-live="polite">${text}</p>${zahlen ? `<div class="zahlen">${zahlen.map(z => `<button data-z="${z}">${z}</button>`).join('')}</div><button class="link" data-zu>Lieber nicht</button>` : '<div class="zwei"><button class="still" data-zu>Ich geb auf</button><button class="cta" data-neu>Nochmal</button></div>'}`; };
  const los = () => { rest = null; mal('Pizza for free', 'Ich denke an eine Zahl zwischen 1 und 5. Welche ist es?', [1, 2, 3, 4, 5]); };
  d.onclick = e => { const b = e.target.closest('button'); if (!b) return; if ('zu' in b.dataset) return d.close(); if ('neu' in b.dataset) return los(); const z = +b.dataset.z;
    if (!rest) { rest = misch([1, 2, 3, 4, 5].filter(x => x !== z)).slice(0, 2).sort(); return mal(`Nein, nicht die ${z}`, `Aber ich helf dir: Es ist entweder die ${rest[0]} oder die ${rest[1]}.`, rest); }
    mal(`Es war die ${rest.find(x => x !== z)}`, trost[runde++ % trost.length]); };
  los(); d.showModal();
}

/* Allergene: kleine Tabelle mit allem, was gerade auf der Karte steht */
export const alText = (al, namen) => { const t = al.l.map(a => namen[a]).join(', '); return al.ok ? t || 'Keine der 14' : `${t ? t + ', ' : ''}<i>${t ? 'Rest noch offen' : 'Noch offen'}</i>`; };
function allergene() {
  const d = document.createElement('dialog'), zeile = (n, t) => `<tr><th scope="row">${esc(n)}</th><td>${t}</td></tr>`, teil = (t, l) => l.length ? `<tr><th colspan="2" class="g_">${t}</th></tr>${l.map(z => zeile(z.name, alText(z.al, D.allergene))).join('')}` : '', offen = [...D.zutaten, ...D.getraenke].some(z => !z.al.ok);
  d.className = 'alg'; d.innerHTML = `<h2>Allergene</h2><p>Alles entsteht in einer Küche, Spuren von allem sind möglich.${offen ? ' Wo „noch offen“ steht, frag bitte Dani.' : ''} <b>Bei einer Allergie sprich Dani immer direkt an, bevor du bestellst.</b></p><table><tr><th colspan="2" class="g_">Pizza</th></tr>${zeile('Teig (Weizenmehl)', D.allergene.gluten)}${teil('Belag', D.zutaten)}${teil('Getränke', trinken())}${teil('Nachspeise', suess())}</table><p class="k_">Gemeint sind die 14 Allergene, die in der EU genannt werden: ${Object.values(D.allergene).join(', ')}.</p><button class="cta">Alles klar</button>`;
  document.body.append(d); d.onclose = () => d.remove(); d.onclick = e => { if (e.target === d || e.target.closest('button')) d.close(); }; d.showModal(); d.scrollTop = 0;
}

/* Geschlossener Abend: einmal Codewort eingeben, danach merkt es sich das Handy */
function codewort() {
  const d = document.createElement('dialog'); d.innerHTML = '<form><h2>Wie heißt das Codewort?</h2><p>Es steht in deiner Einladung.</p><label class="feld">Codewort<input id="cw" maxlength="30" autocomplete="off" autocapitalize="off" required></label><p class="f" role="alert"></p><div class="zwei"><button type="button" class="still">Abbrechen</button><button class="cta">Rein</button></div></form>'; document.body.append(d); d.onclose = () => d.remove(); d.querySelector('.still').onclick = () => d.close();
  d.querySelector('form').onsubmit = async e => { e.preventDefault(); merke.schreib('wort', d.querySelector('input').value.trim()); try { const v = await neuLaden(); if (v.falsch) { d.querySelector('.f').textContent = 'Das ist es nicht. Frag Dani.'; return d.querySelector('input').select(); } d.close(); await heim(); melde('Willkommen in der Runde!'); } catch (f) { d.querySelector('.f').textContent = f.message; } }; d.showModal();
}

/* Geheimer Eingang: Logo lange drücken */
function lange() { const l = app.querySelector('.logo'); let t; l.onpointerdown = () => { t = setTimeout(pin, 750); }; l.onpointerup = l.onpointerleave = l.onpointercancel = () => clearTimeout(t); l.oncontextmenu = e => e.preventDefault(); }
function pin() {
  if (adminSitzung()) return admin(app); const d = document.createElement('dialog'); d.innerHTML = '<form><h2>Chefsache</h2><p>Code eingeben</p><input id="pin" type="password" inputmode="numeric" autocomplete="off" maxlength="12" aria-label="Code"><p class="f" role="alert"></p><div class="zwei"><button type="button" class="still">Abbrechen</button><button class="cta">Rein</button></div></form>'; document.body.append(d); d.onclose = () => d.remove(); d.querySelector('.still').onclick = () => d.close();
  d.querySelector('form').onsubmit = async e => { e.preventDefault(); const i = d.querySelector('input'); try { const r = await api('admin/login', { pin: i.value }); merke.schreib('sitzung', r.sitzung); d.close(); clearInterval(uhrT); admin(app); } catch (f) { d.querySelector('.f').textContent = f.message; i.value = ''; i.focus(); } }; d.showModal();
}

app.addEventListener('input', e => { if (e.target.id === 'name' || e.target.id === 'mail') e.target.classList.remove('fehlt'); });
// Knöpfe werden beim Drücken kurz auf 97 % kleiner, auch bei schnellem Tippen
document.addEventListener('pointerdown', e => {
  const b = e.target.closest?.('button,a.cta,a.still'); // Zeilen mit großer Tippfläche schrumpfen nicht, sonst geht der Tipp ins Leere
  if (b?.matches('.hk_, .eri')) return; if (!b || b.disabled || calm) return;
  const t0 = performance.now(), a = b.animate({ scale: [1, .97] }, { duration: 90, easing: 'ease-out', fill: 'forwards' }), los = () => { removeEventListener('pointerup', los); removeEventListener('pointercancel', los); setTimeout(() => { b.animate({ scale: [.97, 1] }, { duration: 170, easing: 'ease-out' }); a.cancel(); }, Math.max(0, 100 - performance.now() + t0)); };
  addEventListener('pointerup', los); addEventListener('pointercancel', los);
});
document.addEventListener('submit', async e => { if (e.target.id === 'form') absenden(e); if (e.target.id === 'such') { e.preventDefault(); try { meine = await api('finden', { name: $('#sname').value, code: $('#scode').value }); merke.schreib('token', meine.token); merke.schreib('name', meine.name); await neuLaden(); zeige('code'); } catch (f) { melde(f.message); } } });
app.addEventListener('click', async e => {
  const b = e.target.closest('button'); if (!b || b.disabled || app.dataset.admin) return; const d = b.dataset;
  if (d.zu) { if (d.zu === 'start') return heim().catch(f => { melde(f.message); zeige('start'); }); return zeige(d.zu); }
  if (b.id === 'allerg') return allergene(); if (b.id === 'wort') return codewort(); if (b.id === 'wechsel') { lieberOffen = !!D.termin.privat; return heim().catch(f => melde(f.message)); }
  if (b.id === 'neu') return location.reload(); if (b.id === 'gewinn') return gewinnspiel();
  if (d.k) return lege(d.k); if (d.weg) return lege(d.weg);
  if (b.id === 'los') { B = leer(); B.pizzen.push(frischePizza()); akt = 0; return zeige('belegen'); }
  if (b.id === 'nochmal') { const l = letzte(); B.pizzen[akt] = frischePizza(l[akt] || l[0]); return zeige('belegen'); }
  if (b.classList.contains('lupe')) return lupe(b.querySelector('canvas'));
  if (b.id === 'fertig') { B.fertig = true; return zeige('korb'); }
  if (b.id === 'noch') { B.pizzen.push(frischePizza()); akt = B.pizzen.length - 1; return zeige('belegen'); }
  if (d.aendern) { akt = +d.aendern; return zeige('belegen'); }
  if (d.wegP) { B.pizzen.splice(+d.wegP, 1); if (B.pizzen.length) return zeige('korb', false); return zeige('start'); }
  if (d.tr) return $('.ks').geh(+d.tr); if (d.dr) return $('.ks').geh(trink + +d.dr);
  if (d.loe) { delete B.getraenke[d.loe]; $('.ks').zeig(); return; }
  if (d.pm) { const id = $('.ks').liste[trink].id, n = Math.min(12, Math.max(0, (B.getraenke[id] || 0) + +d.pm)), el = $('.ks'), ziel = el.querySelectorAll('[data-tr]')[trink], u = ziel.querySelector('u'), alt = u.textContent, mehr = n > (B.getraenke[id] || 0); n ? B.getraenke[id] = n : delete B.getraenke[id]; el.zeig(); if (mehr && !calm && G(id).bild) { const v = el.querySelectorAll('.flp .flb'), q = [...v].find(e => e.dataset.fl === id); if (q) { u.textContent = alt; flieg(el, q, ziel, q.src); } } return; }
  if (d.dann) return zeige(dann(d.dann));
  if (d.slot) { B.slot = d.slot; app.querySelectorAll('[data-slot]').forEach(x => x.setAttribute('aria-pressed', x === b)); return; }
  if (b.id === 'kal') { if (window.hofApi) return melde('Das klappt erst auf der echten Seite.'); location.href = `/api/kalender.ics?d=${meine.ics.d}&t=${meine.ics.t}${meine.ics.ab ? '&ab=1' : ''}`; return; }
  if (b.id === 'umbau') { B = leer(); B.token = meine.token; B.name = meine.name; B.slot = meine.slot; B.alt = { slot: meine.slot, n: meine.pizzen.length, mail: meine.mail }; B.fertig = true; B.pizzen = meine.pizzen.map(p => frischePizza(p.z.map(x => x.id))); for (const g of meine.getraenke) if (G(g.id)) B.getraenke[g.id] = g.n; return zeige('korb'); }
  if (b.id === 'storno' && await frage('Wirklich stornieren?', 'Der Teig hat sich schon auf dich gefreut.', 'Stornieren')) { try { meine = await api('storno', { token: meine.token }); merke.schreib('token', null); zeige('code'); } catch (f) { melde(f.message); } }
});
addEventListener('resize', () => { $('.ks')?.zeig?.(); if (seite === 'belegen' && !app.dataset.admin && $('#plate')) pfeile($('#plate'), B.pizzen[akt], D.zutaten); });
document.fonts?.ready.then(() => { if (seite === 'belegen' && $('#plate')) pfeile($('#plate'), B.pizzen[akt], D.zutaten); });
document.addEventListener('visibilitychange', () => { if (!document.hidden && !$('#splash') && seite === 'start' && !app.dataset.admin && D) heim().catch(() => { }); });
const start = heim(); splash(start, () => { if (D) design(D.einst.design); if ($('#rad')) kreisel($('#rad')); }, () => design(D.einst.design)).then(() => { if (location.hash === '#admin' && adminSitzung()) { clearInterval(uhrT); admin(app); } else if (perMail) meine ? zeige('code') : melde('Diese Bestellung gibt es nicht mehr.'); }).catch(f => { app.innerHTML = `<div class="laden"><p>${esc(f.message)}<br><button class="link" id="neu">Neu laden</button></p></div>`; });
