// Kern der Bestellseite: alle Regeln, unabhängig von Cloudflare. "ablage" ist ein einfacher Schlüssel-Wert-Speicher.
import { ZUTATEN, GETRAENKE, EINSTELLUNGEN, REZEPTE, umbauen, TERMIN, PREISE, ALLERGENE, ENTHAELT } from './start.js';
import { ADRESSE, brief, probebrief, skript, verdeckt } from './mail.js';

export const ortszeit = ms => new Date(ms).toLocaleString('sv-SE', { timeZone: 'Europe/Berlin' }).replace(' ', 'T'); // 2026-12-31T17:00:00
export const inMs = lokal => { const w = Date.parse(lokal.slice(0, 16) + ':00Z'); let t = w; for (let i = 0; i < 2; i++) t = w - (Date.parse(ortszeit(t) + 'Z') - t); return t; };
const min = t => +t.slice(0, 2) * 60 + +t.slice(3, 5), uhr = m => String(m / 60 | 0).padStart(2, '0') + ':' + String(m % 60).padStart(2, '0');
class Fehler extends Error { constructor(text, status = 400) { super(text); this.status = status; } }
const nein = (t, s) => { throw new Fehler(t, s); };
const text = (v, max, was) => { v = typeof v === 'string' ? v.replace(/[\u0000-\u0009\u000b-\u001f]/g, '').trim() : ''; if (v.length > max) nein(`${was} ist zu lang (höchstens ${max} Zeichen).`); return v; };
const zahl = (v, von, bis, was) => { v = Number(v); if (!Number.isFinite(v) || v < von || v > bis) nein(`${was}: Bitte eine Zahl von ${von} bis ${bis}.`); return v; };
const ganz = (...a) => Math.round(zahl(...a));
const muster = (v, re, was) => typeof v === 'string' && re.test(v) ? v : nein(`${was} stimmt nicht.`);
const tag = (v, was) => { muster(v, /^\d{4}-\d\d-\d\d$/, was); const d = new Date(v + 'T00:00:00Z'); return isNaN(d) || d.toISOString().slice(0, 10) !== v ? nein(`${was} stimmt nicht.`) : v; };
const zeit = (v, was) => muster(v, /^([01]\d|2[0-3]):[0-5]\d$/, was);
const komma = (v, was) => Math.round(zahl(v, -2000, 2000, was) * 10) / 10;
const weg = (a, alt) => ({ strasse: text(a?.strasse, 60, 'Die Straße'), ort: text(a?.ort, 60, 'Der Ort'), hinweis: text(a?.hinweis, 160, 'Der Hinweis'), ueber: text(a?.ueber ?? alt?.ueber, 80, 'Der Zwischenpunkt'), pin: (a?.pin ?? alt?.pin)?.slice?.(0, 2).map(v => komma(v, 'Die Nadel')) ?? null });
// Kartendatei streng prüfen: nur Zahlen, kurze Namen und bekannte Arten
const landkarte = k => {
  const n = (v, max) => Array.isArray(v) && v.length <= max ? v : nein('Die Kartendatei stimmt nicht.'), z = v => n(v, 2000).map(x => komma(x, 'Die Kartendatei')), art = (v, re) => muster(v, re, 'Die Kartendatei');
  return { w: ganz(k?.w, 50, 2000, 'Kartenbreite'), h: ganz(k?.h, 50, 2000, 'Kartenhöhe'), flaechen: n(k.flaechen, 300).map(x => [art(x[0], /^(gruen|wasser)$/), z(x[1])]), haeuser: n(k.haeuser, 2000).map(z), wege: n(k.wege, 1000).map(x => [art(x[0], /^(haupt|neben|hof|pfad)$/), z(x[1])]), weg: z(k.weg), gasse: z(k.gasse), namen: n(k.namen, 40).map(x => [text(x[0], 40, 'Ein Straßenname'), ...z(x.slice(1, 4))]), sperre: k.sperre ? z(k.sperre).slice(0, 2) : null };
};
const rezept = (r, id) => {
  if (!Array.isArray(r?.schritte) || !r.schritte.length) nein('Das Rezept braucht mindestens einen Schritt.'); if (r.schritte.length > 15) nein('Mehr als 15 Schritte gehen nicht.');
  const neu = { id, name: text(r.name, 40, 'Der Name') || nein('Wie soll das Rezept heißen?'), notiz: text(r.notiz, 400, 'Die Notiz'), stueck: zahl(r.stueck, 1, 100, 'Für wie viele Pizzen'), schritte: r.schritte.map((s, i) => ({ titel: text(s?.titel, 40, 'Die Überschrift') || nein(`Schritt ${i + 1} braucht noch eine Überschrift.`), text: text(s.text, 400, 'Der Text'), pause: ganz(s.pause ?? 0, 0, 10080, 'Wartezeit'), pt: text(s.pt, 40, 'Der Name der Wartezeit'), zutaten: (Array.isArray(s.zutaten) ? s.zutaten : []).slice(0, 12).map(z => ({ name: text(z?.name, 28, 'Die Zutat') || nein(`Bei Schritt ${i + 1} fehlt der Name einer Zutat.`), g: Math.round(zahl(z.g, 0, 100000, 'Menge') * 1000) / 1000, e: muster(z.e, /^(g|ml|EL|TL|Stück)$/, 'Die Einheit') })) })) };
  if (!neu.schritte.some(s => s.zutaten.some(z => z.g > 0))) nein('Trag bei mindestens einer Zutat eine Menge ein.'); return neu;
};
// Einzelne Wörter im Spruch: i Nummer des Wortes, f fett, u unterstrichen, c Farbe, s eigene Schriftart
const worte = l => (Array.isArray(l) ? l.slice(0, 50) : []).map(w => ({ i: ganz(w?.i, 0, 89, 'Das Wort'), f: w.f === true, u: w.u === true, c: w.c ? muster(w.c, /^#[0-9a-f]{6}$/i, 'Die Schriftfarbe') : '', ...(w.s ? { s: muster(w.s, /^(archivo|anton|caveat)$/, 'Die Schriftart') } : {}) })).filter(w => w.f || w.u || w.c || w.s);
// Schrift je Zutat für Name und Spruch: s Schriftart, f fett, u unterstrichen, c eigene Farbe
const schrift = s => { if (!s || typeof s !== 'object') return {}; const e = t => t && typeof t === 'object' ? { s: muster(t.s, /^(archivo|anton|caveat)$/, 'Die Schriftart'), f: t.f === true, u: t.u === true, c: t.c ? muster(t.c, /^#[0-9a-f]{6}$/i, 'Die Schriftfarbe') : '' } : null, n = e(s.name), p = e(s.spruch), w = worte(s.worte); return n || p || w.length ? { stil: { ...(n ? { name: n } : {}), ...(p ? { spruch: p } : {}), ...(w.length ? { worte: w } : {}) } } : {}; };
const kennung = () => Array.from(crypto.getRandomValues(new Uint8Array(18)), b => b.toString(16).padStart(2, '0')).join('');
const gleich = (a, b) => { a = String(a); b = String(b); let d = a.length ^ b.length; for (let i = 0; i < a.length; i++) d |= a.charCodeAt(i) ^ b.charCodeAt(i % (b.length || 1)); return d === 0; };
const normal = n => n.toLowerCase().replace(/\s+/g, ' ').trim();
const lebt = o => o.status !== 'storniert';
// Familienabend: Gespeichert bleiben die echten Preise, gezeigt wird alles kostenlos. Ohne feste Abholzeiten gilt für alle der Beginn.
const zeigen = (o, t) => ({ ...o, ...(t?.ab ? { slot: t.von } : {}), ...(t?.familie ? { familie: true, summe: 0, pizzen: o.pizzen.map(p => ({ ...p, preis: 0, z: p.z.map(z => ({ ...z, preis: 0 })) })), getraenke: o.getraenke.map(g => ({ ...g, preis: 0 })) } : {}) });
// Text für Danis Mitteilung: wer, was, wann
const nachricht = (art, o, t, muss = [], nur = '') => {
  const n = o.pizzen.length, P = n === 1 ? 'eine Pizza' : `${n} Pizzen`, wann = `${new Date(t.datum + 'T12:00Z').toLocaleDateString('de-DE', { weekday: 'short', day: 'numeric', month: 'numeric', timeZone: 'UTC' })}, ${t.ab ? 'ab ' + t.von : o.slot} Uhr`;
  const was = [...o.pizzen.map(p => p.z.filter(z => !muss.includes(z.id)).map(z => z.name).join(', ') || nur), ...(o.getraenke.length ? [o.getraenke.map(g => `${g.n} × ${g.name}`).join(', ')] : [])].map(z => z.length > 160 ? z.slice(0, 157) + '…' : z);
  return { titel: art === 'neu' ? `${o.name} hat ${P} bestellt` : art === 'storno' ? `${o.name} hat storniert` : `${o.name} hat die Bestellung geändert`, text: art === 'storno' ? `${wann}. ${n === 1 ? 'Eine Pizza fällt' : `${n} Pizzen fallen`} weg.` : [wann, ...was].join('\n'), id: o.id };
};
const mitAl = l => l.map(z => ({ ...z, al: z.al || ENTHAELT[z.id] || { l: [], ok: false } }));
const STATUS = ['neu', 'ofen', 'fertig', 'abgeholt', 'storniert'];

// Ein Internetanschluss: bei IPv6 zählt das ganze Heimnetz (/64), sonst könnte man sich beliebig viele neue Adressen geben
export const anschluss = ip => { ip = String(ip || 'lokal').toLowerCase(); if (!ip.includes(':')) return ip; const v4 = ip.match(/^::ffff:([\d.]+)$/); if (v4) return v4[1]; const [a, b] = ip.split('::'), l = a ? a.split(':') : [], r = b ? b.split(':') : []; return [...l, ...(b === undefined ? [] : Array(Math.max(0, 8 - l.length - r.length)).fill('0')), ...r].slice(0, 4).map(x => x.replace(/^0+(?=.)/, '')).join(':'); };
// Neue Bestellungen je Anschluss in 12 Stunden, Änderungen je Bestellung und Stunde, Getränke je Bestellung
const MAX_BEST = 6, MAX_AENDERN = 20, MAX_TRINKEN = 20;
// E-Mails: je Bestellung und am Tag. Google erlaubt 100 am Tag
const MAX_MAIL = 6, MAX_MAIL_TAG = 90;

export class Hof {
  constructor(ablage) { this.a = ablage; }
  async lies(k, sonst) { return (await this.a.get(k)) ?? structuredClone(sonst); }
  async liste(p) { return [...(await this.a.list({ prefix: p })).values()]; }
  einst() { return this.lies('einstellungen', EINSTELLUNGEN); }
  // Neue Zutaten aus dem Startbestand kommen genau einmal dazu. Was Dani danach löscht, bleibt gelöscht.
  async zutaten() {
    const l = await this.a.get('zutaten'), stand = await this.a.get('stand') || 0; if (stand > 3) return l ?? structuredClone(ZUTATEN);
    await this.a.put('stand', 4); if (!l) return structuredClone(ZUTATEN); const neu = structuredClone(ZUTATEN.find(z => z.id === 'thunfisch')), da = l.find(z => z.id === 'thunfisch');
    // Stand 3: Eine Dose Tomaten reicht für 6 Pizzen. Eine selbst eingetragene Menge bleibt
    const so = l.find(z => z.id === 'sosse'); if (stand < 3 && so && so.menge === 80 && so.einheit === 'g') so.menge = 66.6;
    // Stand 4: Oliven zählt Dani in Stück, eine Olive wiegt etwa 3,75 g
    const ol = l.find(z => z.id === 'oliven'); if (ol?.einheit === 'g') { Object.assign(ol, { menge: 6, einheit: 'Stück' }); const p = await this.a.get('preise'); if (p?.['z-oliven']) { p['z-oliven'].m = Math.max(1, Math.round(p['z-oliven'].m / 3.75)); await this.a.put('preise', p); } }
    // Stand 2: Der Thunfisch hat jetzt sein Bild und geht damit an
    if (stand > 1); else if (da && !da.bild) Object.assign(da, { bild: neu.bild, aktiv: true }); else if (!stand && !da && !l.some(z => normal(z.name) === 'thunfisch')) { const i = l.findIndex(z => z.id === 'schinken'); l.splice(i < 0 ? l.length : i + 1, 0, neu); } await this.a.put('zutaten', l); return l;
  }
  // Erinnerung an die Pizzaballen: je Termin ein Zeitpunkt. Der Server weckt sich dafür selbst
  async naechsterWecker() { const l = [...Object.values(await this.lies('wecker', {})), ...(await this.mailsBis()).map(y => y.bis)]; return l.length ? Math.min(...l) : null; }
  async faellig(jetzt) {
    const w = await this.lies('wecker', {}), te = await this.termine(), l = []; for (const [id, ms] of Object.entries(w)) { if (ms > jetzt + 1000) continue; const t = te.find(x => x.id === id);
      // Kam die Mitteilung stundenlang nicht raus, ist sie überholt
      if (!t || jetzt - ms > 3 * 36e5) { l.push({ id, ms }); continue; }
      const n = (await this.liste(`best:${id}:`)).filter(o => o.status !== 'storniert').reduce((s, o) => s + o.pizzen.length, 0); l.push({ id, ms, m: { titel: 'Pizzaballen rausholen!', text: `${n ? `${n} ${n === 1 ? 'Pizza ist' : 'Pizzen sind'} bestellt. ` : ''}Los geht es um ${t.von} Uhr.`, id: 'ballen' } }); } return l;
  }
  async gewecktVon(l) { const w = await this.lies('wecker', {}); for (const { id, ms } of l) if (w[id] === ms) delete w[id]; await this.a.put('wecker', w); }
  // E-Mail an Gäste: Schlüssel für das Google-Skript, dessen Adresse und ob Gäste das Feld sehen
  async post() { let p = await this.a.get('mail'); if (!p) { p = { schluessel: kennung(), url: '', an: false }; await this.a.put('mail', p); } return p; }
  async schreiben(art, o, t, x) {
    if (!o.mail || !x.post) return; const p = await this.post(); if (!p.an || !p.url || (o.mails || 0) >= MAX_MAIL) return;
    const heute = ortszeit(x.jetzt).slice(0, 10), z = await this.lies('mailzahl', {}), n = z.tag === heute ? z.n : 0; if (n >= MAX_MAIL_TAG) return;
    await this.a.put('mailzahl', { tag: heute, n: n + 1 }); o.mails = (o.mails || 0) + 1; x.post({ an: o.mail, ...brief(art, this.gast(o, t, x.jetzt), await this.einst(), x.seite) }); return true;
  }
  // Mail-Adressen nur so lange behalten wie nötig: zwölf Stunden nach dem Abend sind sie weg
  async mailsBis() { const te = new Map((await this.termine()).map(t => [t.id, inMs(`${t.datum}T${t.bis}`) + 12 * 36e5])); return [...await this.a.list({ prefix: 'best:' })].filter(([, o]) => o.mail).map(([k, o]) => ({ k, o, bis: te.get(o.termin) || 0 })); }
  async mailsWeg(jetzt) { for (const { k, o, bis } of await this.mailsBis()) if (bis <= jetzt + 1000) { delete o.mail; await this.a.put(k, o); } }
  getraenke() { return this.lies('getraenke', GETRAENKE); }
  // Stand 2: Rezepte bestehen aus Schritten. Gespeicherte werden einmal umgebaut, davor kommt die Biga genau einmal dazu
  async rezepte() { const q = await this.a.get('rezepte'); if (!q) return structuredClone(REZEPTE); if ((q.stand || 0) < 2) { q.liste = q.liste.map(umbauen); if (!q.stand) q.liste.unshift(structuredClone(REZEPTE.liste[0])); q.stand = 2; await this.a.put('rezepte', q); } return q; }
  termine() { return this.lies('termine', [TERMIN]); }
  // Einkaufspreise: eigene gehen vor. Ein Richtwert gilt nur, solange die Zutat noch dieselbe Einheit hat. Gäste bekommen sie nie zu sehen.
  async preise() { const r = structuredClone(PREISE); for (const z of await this.zutaten()) if (ZUTATEN.find(y => y.id === z.id)?.einheit !== z.einheit) delete r['z-' + z.id]; return { ...r, ...await this.lies('preise', {}) }; }

  // Fehlversuche begrenzen. Bleibt gespeichert, auch wenn der Server schläft.
  async bremse(art, wer, max, minuten, jetzt, zaehlen) {
    const k = `bremse:${art}:${wer}`, b = await this.a.get(k), n = b && b.bis > jetzt ? b.n : 0;
    if (n >= max) nein(art === 'best' ? 'Von deinem Internetanschluss kamen schon ziemlich viele Bestellungen. Sag Dani kurz Bescheid.' : `Zu viele Versuche. Probier es in ${Math.max(1, Math.ceil((b.bis - jetzt) / 6e4))} Minuten noch mal.`, 429);
    if (zaehlen) await this.a.put(k, { n: n + 1, bis: n ? b.bis : jetzt + minuten * 6e4 });
  }

  async kommende(jetzt) { const h = ortszeit(jetzt).slice(0, 10); return (await this.termine()).filter(t => t.aktiv && t.datum >= h).sort((a, b) => (a.datum + a.von).localeCompare(b.datum + b.von)); }
  async naechster(jetzt) { return (await this.kommende(jetzt))[0]; }
  // Welchen Abend darf dieser Gast sehen? Geschlossene Abende nur mit Codewort oder mit einer eigenen Bestellung dafür.
  async sicht(k, x) {
    const l = await this.kommende(x.jetzt), frei = l.find(t => !t.wort), geheim = l.filter(t => t.wort); let t, falsch = false;
    if (geheim.length && typeof k.wort === 'string' && k.wort) {
      let gesperrt = false; try { await this.bremse('wort', x.ip, 10, 15, x.jetzt, false); } catch { gesperrt = true; }
      if (!gesperrt) t = geheim.find(g => gleich(normal(g.wort), normal(k.wort.slice(0, 60)))); if (!t) { falsch = true; if (!gesperrt) await this.bremse('wort', x.ip, 10, 15, x.jetzt, true); }
    }
    if (!t && k.token) { try { const m = await this.meine(k.token); t = l.find(g => g.id === m.t.id); } catch (f) { if (!(f instanceof Fehler)) throw f; } }
    return { t: (k.offen && frei) || t || frei, falsch, zu: !t && !frei && geheim.length > 0, beide: !!(t && frei && t !== frei) };
  }
  offen(t, jetzt) { return ortszeit(jetzt).slice(0, 16) < t.schluss; }
  async lage(t, e, jetzt, ohne) {
    const best = (await this.liste(`best:${t.id}:`)).filter(o => lebt(o) && o.id !== ohne), je = {};
    for (const o of best) je[o.slot] = (je[o.slot] || 0) + o.pizzen.length;
    const da = ortszeit(jetzt).slice(0, 16), slots = [];
    for (let m = min(t.von); m < min(t.bis); m += e.takt) { const u = uhr(m); slots.push({ zeit: u, frei: `${t.datum}T${u}` <= da ? 0 : Math.max(0, t.proSlot - (je[u] || 0)) }); }
    const rest = Math.max(0, t.teiglinge - best.reduce((s, o) => s + o.pizzen.length, 0)); return { best, rest, slots: t.ab ? [{ zeit: t.von, frei: rest }] : slots };
  }

  async start(k, x) {
    const jetzt = x.jetzt, e = await this.einst(), { t, falsch, zu, beide } = await this.sicht(k, x), aus = { ...(falsch ? { falsch } : {}), ...(zu ? { zu } : {}), ...(beide ? { beide } : {}), einst: e, zutaten: mitAl(await this.zutaten()).filter(z => z.aktiv || z.fix), getraenke: mitAl(await this.getraenke()).filter(g => g.aktiv && (!g.nach || e.nachspeise)), allergene: ALLERGENE, termin: null, jetzt, ...(await this.post().then(p => p.an && p.url) ? { mail: true } : {}) };
    if (t?.familie) { aus.einst = { ...e, preis: 0, zahlung: '' }; for (const y of [...aus.zutaten, ...aus.getraenke]) y.preis = 0; }
    if (t) {
      const l = await this.lage(t, e, jetzt), frei = Math.max(0, ...l.slots.map(s => s.frei));
      aus.termin = { id: t.id, datum: t.datum, von: t.von, bis: t.bis, schluss: t.schluss, titel: t.titel, ...(t.wort ? { privat: true } : {}), ...(t.familie ? { familie: true } : {}), ...(t.ab ? { ab: true } : {}), beginn: inMs(`${t.datum}T${t.von}`), ende: inMs(`${t.datum}T${t.bis}`), offen: this.offen(t, jetzt), slots: l.slots, max: Math.min(e.maxPizzen, l.rest, frei) };
      aus.wand = l.best.flatMap(o => o.pizzen.map((p, i) => ({ z: p.z.map(x => x.id), s: [...o.id].reduce((a, c) => (a * 31 + c.charCodeAt(0)) % 9973, 7), i }))).sort((a, b) => a.s - b.s);
    }
    return aus;
  }

  // Wunsch prüfen und mit heutigen Namen und Preisen festhalten
  async pruefe(k, e, alt) {
    const name = text(k.name, 40, 'Der Name'); if (name.length < 2) nein('Wie heißt du? Bitte trag deinen Namen ein.');
    const alle = await this.zutaten(), schon = new Set(alt ? alt.pizzen.flatMap(p => p.z.map(x => x.id)) : []);
    if (!Array.isArray(k.pizzen) || !k.pizzen.length) nein('Da fehlt noch eine Pizza.');
    if (k.pizzen.length > e.maxPizzen) nein(`Mehr als ${e.maxPizzen} Pizzen pro Bestellung gehen nicht.`);
    const pizzen = k.pizzen.map(p => {
      const ids = [...new Set(Array.isArray(p) ? [...alle.filter(z => z.muss).map(z => z.id), ...p.map(String)] : nein('Diese Pizza versteht der Ofen nicht.'))].filter(i => !alle.some(z => z.id === i && z.fix));
      if (ids.length > e.maxZutaten) nein(`Höchstens ${e.maxZutaten} Zutaten pro Pizza. Der Teig hat auch Gefühle.`);
      const z = ids.map(i => { const x = alle.find(z => z.id === i); if (!x || !(x.aktiv || schon.has(i))) nein(`${x ? x.name : 'Eine Zutat'} ist leider gerade aus. Bitte tausch sie aus.`, 409); return { id: x.id, name: x.name, preis: x.preis }; });
      return { z, preis: e.preis + z.reduce((s, x) => s + x.preis, 0) };
    });
    const g = await this.getraenke(), schonG = new Set(alt ? alt.getraenke.map(x => x.id) : []), getraenke = [];
    for (const [id, n] of Object.entries(k.getraenke && typeof k.getraenke === 'object' ? k.getraenke : {})) {
      const anzahl = ganz(n, 0, 12, 'Anzahl'); if (!anzahl) continue;
      const x = g.find(y => y.id === id); if (!x || !((x.aktiv && (!x.nach || e.nachspeise)) || schonG.has(id))) nein(`${x ? x.name : 'Das'} ist leider gerade aus.`, 409);
      getraenke.push({ id, name: x.name, preis: x.preis, n: anzahl, ...(x.nach ? { nach: true } : {}) });
    }
    if (getraenke.reduce((s, y) => s + y.n, 0) > MAX_TRINKEN) nein(`Mehr als ${MAX_TRINKEN} Getränke pro Bestellung gehen nicht.`);
    return { name, pizzen, getraenke, summe: pizzen.reduce((s, p) => s + p.preis, 0) + getraenke.reduce((s, x) => s + x.preis * x.n, 0) };
  }

  gast(o, t, jetzt) { const { id, code, name, slot, pizzen, getraenke, summe, status, token, familie, mail } = zeigen(o, t); return { ...(mail ? { mail: verdeckt(mail) } : {}), ...(familie ? { familie } : {}), ...(t.ab ? { ab: true } : {}), id, code, name, slot, pizzen, getraenke, summe, status, token, datum: t.datum, schluss: t.schluss, termin: t.id, aenderbar: o.status === 'neu' && this.offen(t, jetzt), ics: { d: t.datum, t: slot, ...(t.ab ? { ab: 1 } : {}) } }; }
  async meine(token) {
    const ref = typeof token === 'string' && /^[0-9a-f]{36}$/.test(token) && await this.a.get('token:' + token); if (!ref) nein('Diese Bestellung gibt es nicht mehr.', 404);
    const o = await this.a.get(ref), t = o && (await this.termine()).find(x => x.id === o.termin); return o && t ? { ref, o, t } : nein('Diese Bestellung gibt es nicht mehr.', 404);
  }

  // Abgelaufene Sperren wegräumen, damit keine Internetadressen liegen bleiben
  async fegen(jetzt) { for (const [k, v] of await this.a.list({ prefix: 'bremse:' })) if (v.bis < jetzt) await this.a.delete(k); }
  async bestellen(k, x) {
    const e = await this.einst(), dani = !!x.sitzung && await this.darf(x).then(() => true, () => false); let alt = null, t;
    if (k.token) { const m = await this.meine(k.token); alt = m.o; t = m.t; if (alt.status !== 'neu') nein('Diese Bestellung lässt sich nicht mehr ändern.', 409); await this.bremse('aendern', alt.id, MAX_AENDERN, 60, x.jetzt, false); }
    else { t = (await this.sicht({ ...k, offen: false }, x)).t; if (t && t.id !== k.termin) t = (await this.sicht({ ...k, offen: true }, x)).t; if (!t || t.id !== k.termin) nein('Der Termin hat sich geändert. Lade die Seite bitte neu.', 409); if (!dani) await this.bremse('best', x.ip, MAX_BEST, 720, x.jetzt, false); }
    if (!this.offen(t, x.jetzt)) nein('Bestellschluss war leider schon. Frag Dani direkt.', 409);
    const neu = await this.pruefe(k, e, alt), l = await this.lage(t, e, x.jetzt, alt?.id), n = neu.pizzen.length, mail = text(k.mail, 100, 'Die E-Mail-Adresse'); if (mail && !ADRESSE.test(mail)) nein('Die E-Mail-Adresse stimmt noch nicht ganz.'); const mp = await this.post(); if (mp.an && mail) neu.mail = mail; if (mp.an && mp.url && !mail && !alt?.mail && !dani) nein('Trag bitte noch deine E-Mail-Adresse ein. Dahin geht deine Bestätigung.');
    if (l.rest < n) nein(l.rest ? 'So viele Teiglinge sind nicht mehr da.' : 'Ausverkauft! Alle Teiglinge sind weg.', 409);
    const s = l.slots.find(y => t.ab || y.zeit === k.slot); if (!s) nein('Bitte such dir eine Abholzeit aus.');
    if (s.frei < n) nein(`Um ${s.zeit} Uhr ist gerade jemand schneller gewesen. Bitte wähl eine andere Zeit.`, 409);
    let o;
    if (alt) await this.bremse('aendern', alt.id, MAX_AENDERN, 60, x.jetzt, true);
    if (alt) o = { ...alt, ...neu, slot: s.zeit, bezahlt: alt.bezahlt && alt.summe === neu.summe, geaendert: x.jetzt };
    else {
      const da = await this.liste(`best:${t.id}:`), ohne = l => { const w = new Set(l.map(y => y.code)); return Array.from({ length: 90 }, (_, i) => i + 10).filter(i => !w.has(i)); };
      let frei = ohne(da); if (!frei.length) frei = ohne(da.filter(lebt)); // erst wenn alles weg ist, Codes stornierter Bestellungen neu vergeben
      if (!frei.length) nein('Für diesen Abend sind alle Abholcodes vergeben.', 409);
      const id = kennung().slice(0, 12); o = { id, termin: t.id, code: frei[crypto.getRandomValues(new Uint32Array(1))[0] % frei.length], token: kennung(), status: 'neu', bezahlt: false, erstellt: x.jetzt, slot: s.zeit, ...neu };
      await this.fegen(x.jetzt); if (!dani) await this.bremse('best', x.ip, MAX_BEST, 720, x.jetzt, true); await this.a.put('token:' + o.token, `best:${t.id}:${id}`);
    }
    await this.schreiben(alt ? 'geaendert' : 'neu', o, t, x); await this.a.put(`best:${t.id}:${o.id}`, o); x.melde?.(nachricht(alt ? 'geaendert' : 'neu', o, t, (await this.zutaten()).filter(z => z.muss).map(z => z.id), 'Nur ' + e.gruppen.muss)); return this.gast(o, t, x.jetzt);
  }
  async finden(k, x) {
    const code = Number(k.code), name = normal(text(k.name, 40, 'Der Name')); await this.bremse('code', x.ip, 8, 15, x.jetzt, false);
    let t, o, kennt; for (t of await this.kommende(x.jetzt)) { const l = (await this.liste(`best:${t.id}:`)).filter(y => normal(y.name) === name); kennt ||= l.length; if (o = l.filter(y => y.code === code).sort((a, b) => lebt(b) - lebt(a))[0]) break; }
    // Zusätzlich je Name begrenzen, sonst ließen sich die 90 Codes von vielen Anschlüssen aus durchprobieren
    if (kennt) await this.bremse('name', name, 25, 1440, x.jetzt, false);
    if (!o) { await this.bremse('code', x.ip, 8, 15, x.jetzt, true); if (kennt) await this.bremse('name', name, 25, 1440, x.jetzt, true); nein('Name und Code passen nicht zusammen.', 404); } return this.gast(o, t, x.jetzt);
  }
  async storno(k, x) {
    const { ref, o, t } = await this.meine(k.token); if (o.status !== 'neu' || !this.offen(t, x.jetzt)) nein('Stornieren geht nicht mehr. Sag Dani bitte direkt Bescheid.', 409);
    o.status = 'storniert'; o.storniert = x.jetzt; await this.schreiben('storno', o, t, x); delete o.mail; await this.a.put(ref, o); x.melde?.(nachricht('storno', o, t)); return this.gast(o, t, x.jetzt);
  }

  /* ---------- Admin ---------- */
  async login(k, x) {
    if (!x.pin) nein('Der Admin-Code ist auf dem Server noch nicht eingerichtet.', 503);
    await this.bremse('pin', x.ip, 5, 15, x.jetzt, false); await this.bremse('pin', 'alle', String(x.pin).length > 7 ? 200 : 25, 1440, x.jetzt, false);
    if (!gleich(k.pin ?? '', x.pin)) { await this.bremse('pin', x.ip, 5, 15, x.jetzt, true); await this.bremse('pin', 'alle', String(x.pin).length > 7 ? 200 : 25, 1440, x.jetzt, true); nein('Falscher Code.', 401); }
    await this.a.delete('bremse:pin:' + x.ip); const s = kennung(); await this.a.put('sitzung:' + s, { bis: x.jetzt + 60 * 864e5, pin: await fingerabdruck(x.pin) });
    await this.fegen(x.jetzt);
    for (const [k2, v] of await this.a.list({ prefix: 'sitzung:' })) if (v.bis < x.jetzt) await this.a.delete(k2);
    return { sitzung: s };
  }
  async darf(x) { const s = typeof x.sitzung === 'string' && /^[0-9a-f]{36}$/.test(x.sitzung) && await this.a.get('sitzung:' + x.sitzung); if (!s || s.bis < x.jetzt || !x.pin || s.pin !== await fingerabdruck(x.pin)) nein('Bitte neu anmelden.', 401); }
  async alles(x) { const p = await this.post(), te = new Map((await this.termine()).map(t => [t.id, t])); return { einst: await this.einst(), zutaten: mitAl(await this.zutaten()), getraenke: mitAl(await this.getraenke()), allergene: ALLERGENE, rezepte: await this.rezepte(), preise: await this.preise(), termine: (await this.termine()).sort((a, b) => a.datum.localeCompare(b.datum)), bestellungen: (await this.liste('best:')).map(({ token, mail, mails, ...o }) => zeigen(o, te.get(o.termin))).sort((a, b) => (a.slot + a.erstellt).localeCompare(b.slot + b.erstellt)), mail: { url: p.url, an: p.an, fehler: p.fehler || '', skript: skript(p.schluessel) }, geraete: (await this.lies('push', [])).length, folge: await this.lies('folge', {}), wecker: Object.fromEntries(Object.entries(await this.lies('wecker', {})).map(([i, ms]) => [i, ortszeit(ms).slice(0, 16)])), aktuell: (await this.naechster(x.jetzt))?.id ?? null, jetzt: x.jetzt, heute: ortszeit(x.jetzt).slice(0, 16) }; }

  async admin(was, k, x) {
    if (was === 'abmelden') { await this.a.delete('sitzung:' + x.sitzung); return {}; }
    if (was === 'einstellungen') {
      const e = await this.einst(), g = k.gruppen || e.gruppen;
      const neu = { ...e, nachspeise: (k.nachspeise ?? e.nachspeise) === true, design: ganz(k.design ?? e.design, 1, 6, 'Design'), preis: ganz(k.preis ?? e.preis, 0, 10000, 'Preis'), maxZutaten: ganz(k.maxZutaten ?? e.maxZutaten, 1, 8, 'Zutaten pro Pizza'), maxPizzen: ganz(k.maxPizzen ?? e.maxPizzen, 1, 6, 'Pizzen pro Bestellung'),
        ueberTitel: text(k.ueberTitel ?? e.ueberTitel, 80, 'Die Überschrift'), ueberText: text(k.ueberText ?? e.ueberText, 1200, 'Der Text'), anfahrt: weg(k.anfahrt ?? e.anfahrt, e.anfahrt), zahlung: text(k.zahlung ?? e.zahlung, 120, 'Der Zahlungshinweis'),
        gruppen: Object.fromEntries(['muss', 'fundament', 'haupt', 'zugabe'].map(i => [i, text(g[i], 24, 'Der Gruppenname') || EINSTELLUNGEN.gruppen[i]])) };
      await this.a.put('einstellungen', neu);
    } else if (was === 'zutat' || was === 'getraenk') {
      const zu = was === 'zutat', key = zu ? 'zutaten' : 'getraenke', l = await this[key](), alt = l.find(z => z.id === k.id); if (k.id && !alt) nein('Den Eintrag gibt es nicht mehr.', 404); if (!alt && l.length >= 60) nein('Mehr als 60 Einträge gehen nicht.');
      const v = { ...(alt || {}), ...k }, neu = { id: alt?.id || 'x' + kennung().slice(0, 8), name: text(v.name, 28, 'Der Name') || nein('Der Name fehlt.'), preis: ganz(v.preis ?? 0, 0, 10000, 'Preis'), aktiv: v.aktiv !== false, bild: v.bild ? muster(v.bild, /^[a-z0-9-]{1,40}$/, 'Bild') : '' };
      if (k.al) neu.al = { l: Object.keys(ALLERGENE).filter(a => Array.isArray(k.al.l) && k.al.l.includes(a)), ok: k.al.ok === true }; else if (alt?.al) neu.al = alt.al;
      if (zu) Object.assign(neu, { gruppe: alt?.fix || alt?.muss ? 'muss' : muster(v.gruppe, /^(fundament|haupt|zugabe)$/, 'Gruppe'), spruch: text(v.spruch ?? '', 90, 'Der Spruch'), menge: zahl(v.menge ?? 0, 0, 1000, 'Menge'), einheit: text(v.einheit ?? 'g', 12, 'Die Einheit') || 'g', ...(alt?.fix || alt?.muss ? { [alt.fix ? 'fix' : 'muss']: true, aktiv: true, preis: 0 } : {}), ...schrift(v.stil) });
      else Object.assign(neu, { spruch: text(v.spruch ?? '', 90, 'Der Spruch'), kurz: text(v.kurz ?? '', 12, 'Der Text auf dem Etikett'), farbe: v.farbe ? muster(v.farbe, /^#[0-9a-f]{6}$/i, 'Farbe') : '#b3231a', ...((alt ? alt.nach : k.nach) === true ? { nach: true } : {}) });
      alt ? l.splice(l.indexOf(alt), 1, neu) : l.push(neu); await this.a.put(key, l);
    } else if (was === 'schieben') {
      const key = k.art === 'getraenk' ? 'getraenke' : 'zutaten', l = await this[key](), i = l.findIndex(z => z.id === k.id), r = k.richtung < 0 ? -1 : 1; if (i < 0) nein('Den Eintrag gibt es nicht mehr.', 404);
      let j = i + r; while (l[j] && (l[j].gruppe !== l[i].gruppe || !l[j].nach !== !l[i].nach)) j += r; if (l[j]) { [l[i], l[j]] = [l[j], l[i]]; await this.a.put(key, l); }
    } else if (was === 'loeschen') {
      const key = k.art === 'getraenk' ? 'getraenke' : 'zutaten', l = await this[key](), z = l.find(y => y.id === k.id); if (z?.fix || z?.muss) nein('Die Standardbelegung bleibt. Ohne läuft hier nichts.');
      await this.a.put(key, l.filter(y => y.id !== k.id)); if (z?.bild.startsWith('b-')) await this.a.delete('bild:' + z.bild);
    } else if (was === 'bild') {
      const d = Array.isArray(k.bilder) ? k.bilder.slice(0, 4) : []; if (!d.length) nein('Kein Bild angekommen.');
      for (const b of d) if (typeof b !== 'string' || b.length > 160000 || !/^data:image\/(webp|png);base64,[A-Za-z0-9+/=]+$/.test(b)) nein('Dieses Bild ist zu groß oder hat das falsche Format.');
      const id = 'b-' + kennung().slice(0, 12); await this.a.put('bild:' + id, d); return { bild: id };
    } else if (was === 'rezept') {
      const q = await this.rezepte(), i = q.liste.findIndex(r => r.id === k.rezept?.id); if (i < 0 && q.liste.length >= 40) nein('Mehr als 40 Rezepte gehen nicht.');
      const neu = rezept(k.rezept, i < 0 ? 'r' + kennung().slice(0, 8) : q.liste[i].id); i < 0 ? q.liste.push(neu) : q.liste.splice(i, 1, neu); q.aktiv = neu.id; await this.a.put('rezepte', q);
    } else if (was === 'rezept-aktiv' || was === 'rezept-loeschen') {
      const q = await this.rezepte(); if (!q.liste.some(r => r.id === k.id)) nein('Das Rezept gibt es nicht mehr.', 404);
      if (was === 'rezept-aktiv') q.aktiv = k.id; else { if (q.liste.length < 2) nein('Ein Rezept muss bleiben.'); q.liste = q.liste.filter(r => r.id !== k.id); if (q.aktiv === k.id) q.aktiv = q.liste[0].id; } await this.a.put('rezepte', q);
    } else if (was === 'preise') {
      const alt = await this.lies('preise', {}), l = Object.entries(k.preise && typeof k.preise === 'object' ? k.preise : {}); if (l.length > 150 || Object.keys(alt).length > 300) nein('Das sind zu viele Preise.');
      for (const [i, v] of l) alt[muster(i, /^[zgt]-[\p{L}\p{N} .,()&-]{1,40}$/u, 'Die Zutat')] = v ? { p: ganz(v.p, 0, 100000, 'Preis'), m: zahl(v.m, .01, 100000, 'Packungsgröße') } : null; await this.a.put('preise', alt);
    } else if (was === 'karte') {
      const e = await this.einst(), karte = landkarte(k.karte); await this.a.put('karte', karte); await this.a.put('einstellungen', { ...e, anfahrt: weg(k.anfahrt ?? e.anfahrt, e.anfahrt) });
    } else if (was === 'termin') {
      const l = await this.termine(), alt = l.find(t => t.id === k.id); if (k.id && !alt) nein('Den Termin gibt es nicht mehr.', 404); const v = { ...(alt || {}), ...k };
      // Ohne feste Abholzeiten gibt es kein Ende, der Abend gilt dann vier Stunden als laufend
      if (v.familie === true && v.ab === true) v.bis = uhr(Math.min(1439, min(zeit(v.von, 'Beginn')) + 240));
      const neu = { id: alt?.id || 't' + kennung().slice(0, 8), titel: text(v.titel ?? '', 40, 'Der Titel'), datum: tag(v.datum, 'Datum'), von: zeit(v.von, 'Beginn'), bis: zeit(v.bis, 'Ende'), schluss: tag(String(v.schluss).slice(0, 10), 'Bestellschluss') + 'T' + zeit(String(v.schluss).slice(11, 16), 'Bestellschluss'), teiglinge: ganz(v.teiglinge, 0, 90, 'Teiglinge'), proSlot: ganz(v.proSlot ?? 2, 1, 20, 'Pizzen pro Zeitfenster'), aktiv: v.aktiv !== false, ...(v.familie === true ? { familie: true, ...(v.ab === true ? { ab: true } : {}) } : {}) }, wort = text(v.wort ?? '', 30, 'Das Codewort'); if (wort) { if (wort.length < 4) nein('Das Codewort braucht mindestens 4 Zeichen.'); neu.wort = wort; }
      if (min(neu.bis) <= min(neu.von)) nein('Das Ende muss nach dem Beginn liegen.'); if (neu.schluss > `${neu.datum}T${neu.bis}`) nein('Der Bestellschluss liegt nach dem Pizza-Abend.');
      alt ? l.splice(l.indexOf(alt), 1, neu) : l.push(neu); await this.a.put('termine', l);
      // Verschiebt sich der Abend, wandert die Erinnerung mit
      const w = await this.lies('wecker', {}), ms = alt && w[alt.id], um = ms && inMs(`${neu.datum}T${neu.von}`) - inMs(`${alt.datum}T${alt.von}`); if (um) { w[alt.id] = ms + um; if (w[alt.id] <= x.jetzt) delete w[alt.id]; await this.a.put('wecker', w); }
    } else if (was === 'reihenfolge') {
      // Danis Reihenfolge am Ofen. Leer heißt wieder nach Uhrzeit
      const t = (await this.termine()).find(y => y.id === k.termin) || nein('Den Termin gibt es nicht mehr.', 404), ids = [...new Set(Array.isArray(k.ids) ? k.ids.slice(0, 500) : [])].map(i => muster(i, /^[0-9a-f]{12}$/, 'Die Bestellung')), fo = await this.lies('folge', {});
      if (ids.length) fo[t.id] = ids; else delete fo[t.id]; await this.a.put('folge', fo);
    } else if (was === 'mail') {
      const p = await this.post(); if (k.url !== undefined) { const u = text(k.url, 400, 'Die Adresse'), m = u.match(/^https:\/\/script\.google\.com\/(?:macros\/u\/\d+|a\/(?:macros\/)?[\w.-]+(?:\/macros)?|macros)\/s\/([\w-]{20,200})\/exec$/); if (u && !m) nein('Das ist nicht die richtige Adresse. Sie beginnt mit https://script.google.com und endet mit /exec.'); p.url = m ? `https://script.google.com/macros/s/${m[1]}/exec` : ''; delete p.fehler; }
      if (k.an !== undefined) p.an = k.an === true; if (!p.url) p.an = false; await this.a.put('mail', p);
    } else if (was === 'mail-vorschau') {
      // Beispiel mit der echten Karte und dem nächsten Abend, verschickt wird nichts
      const e = await this.einst(), t = await this.naechster(x.jetzt) || TERMIN, z = (await this.zutaten()).filter(y => y.aktiv && !y.fix), g = (await this.getraenke()).filter(y => y.aktiv && !y.nach).slice(0, 1), dolce = (await this.getraenke()).filter(y => y.aktiv && y.nach && e.nachspeise).slice(0, 1), m = z.filter(y => y.muss), r = z.filter(y => !y.muss), pz = l => ({ z: l, preis: e.preis + l.reduce((s, y) => s + y.preis, 0) });
      const wahl = (ids, ab) => { const l = r.filter(y => ids.includes(y.id)); return pz([...m, ...(l.length ? l : r.slice(ab, ab + 3))]); }, pizzen = [wahl(['salami', 'pilze', 'basilikum'], 0), wahl(['schinken', 'rucola', 'parmesan'], 3)], getraenke = [...g, ...dolce].map((y, i) => ({ id: y.id, name: y.name, preis: y.preis, n: 2 - i }));
      const o = this.gast({ id: 'x', code: 42, name: 'Anna', slot: uhr(min(t.von) + 60), status: 'neu', token: '0'.repeat(36), pizzen, getraenke, summe: [...pizzen.map(y => y.preis), ...getraenke.map(y => y.preis * y.n)].reduce((s, y) => s + y, 0) }, t, x.jetzt), { betreff, html } = brief(['geaendert', 'storno'].includes(k.art) ? k.art : 'neu', o, e, x.seite || ''); return { betreff, html };
    } else if (was === 'mail-test') {
      const an = text(k.an, 100, 'Die E-Mail-Adresse'); if (!ADRESSE.test(an)) nein('Die E-Mail-Adresse stimmt noch nicht ganz.'); if (!(await this.post()).url) nein('Speichere zuerst die Adresse von Google.'); x.post?.({ an, ...probebrief(x.seite) }); return {};
    } else if (was === 'erinnerung') {
      const t = (await this.termine()).find(y => y.id === k.termin) || nein('Den Termin gibt es nicht mehr.', 404), w = await this.lies('wecker', {});
      if (k.wann === null) delete w[t.id]; else { const s = String(k.wann), ms = inMs(tag(s.slice(0, 10), 'Datum') + 'T' + zeit(s.slice(11, 16), 'Uhrzeit')); if (ms <= x.jetzt) nein('Die Uhrzeit ist schon vorbei.'); if (ms > inMs(`${t.datum}T${t.bis}`)) nein('Da ist der Pizza-Abend schon vorbei.'); w[t.id] = ms; } await this.a.put('wecker', w);
    } else if (was === 'termin-loeschen') {
      const ks = await this.a.list({ prefix: `best:${muster(k.id, /^[a-z0-9]+$/, 'Termin')}:` }); for (const [key, o] of ks) { await this.a.delete(key); await this.a.delete('token:' + o.token); }
      await this.a.put('termine', (await this.termine()).filter(t => t.id !== k.id)); const w = await this.lies('wecker', {}); if (w[k.id]) { delete w[k.id]; await this.a.put('wecker', w); } const fo = await this.lies('folge', {}); if (fo[k.id]) { delete fo[k.id]; await this.a.put('folge', fo); }
    } else if (was === 'bestellung') {
      const key = `best:${k.termin}:${k.id}`, o = await this.a.get(key); if (!o) nein('Die Bestellung gibt es nicht mehr.', 404);
      if (k.status !== undefined) { if (!STATUS.includes(k.status)) nein('Unbekannter Status.'); o.status = k.status; if (k.status === 'storniert') o.storniert = x.jetzt; else delete o.storniert; }
      if (k.bezahlt !== undefined) o.bezahlt = !!k.bezahlt; if (k.slot !== undefined) o.slot = zeit(k.slot, 'Abholzeit'); await this.a.put(key, o);
    } else if (was === 'bestellungen') {
      // Mehrere auf einmal: Stand setzen oder ganz löschen
      const t = muster(k.termin, /^[a-z0-9]+$/, 'Termin'), ids = [...new Set(Array.isArray(k.ids) ? k.ids.slice(0, 500) : [])].map(i => muster(i, /^[0-9a-f]{12}$/, 'Die Bestellung')); if (!ids.length) nein('Markier erst eine Bestellung.'); if (k.loeschen !== true && !STATUS.includes(k.status)) nein('Unbekannter Status.');
      for (const i of ids) { const key = `best:${t}:${i}`, o = await this.a.get(key); if (!o) continue; if (k.loeschen === true) { await this.a.delete(key); await this.a.delete('token:' + o.token); continue; } o.status = k.status; if (k.status === 'storniert') o.storniert = x.jetzt; else delete o.storniert; await this.a.put(key, o); }
    } else if (was === 'push') {
      const u = String(k.endpoint || ''); let h = ''; try { h = new URL(u); } catch { nein('Mitteilungen gehen auf diesem Gerät nicht.'); } if (h.protocol !== 'https:' || !/(^|\.)(push\.apple\.com|googleapis\.com|push\.services\.mozilla\.com|notify\.windows\.com)$/.test(h.hostname) || u.length > 1000) nein('Mitteilungen gehen auf diesem Gerät nicht.');
      const p = k.p256dh ? { e: u, k: muster(k.p256dh, /^[\w-]{87}$/, 'Der Schlüssel'), a: muster(k.auth, /^[\w-]{22}$/, 'Der Schlüssel') } : u, l = (await this.lies('push', [])).filter(y => (y.e || y) !== u); await this.a.put('push', [...l, p].slice(-8)); return {};
    } else nein('Das kenne ich nicht.', 404);
    return this.alles(x);
  }

  // x: { jetzt, ip, pin, sitzung, melde, post, seite }
  async anfrage(pfad, k, x) {
    try {
      k = k && typeof k === 'object' && !Array.isArray(k) ? k : {}; x = { ...x, ip: anschluss(x.ip) };
      if (pfad === 'start') return { status: 200, daten: await this.start(k, x) };
      if (pfad === 'karte') return { status: 200, daten: { karte: await this.lies('karte', null) } };
      if (pfad === 'bestellen') return { status: 200, daten: await this.bestellen(k, x) };
      if (pfad === 'finden') return { status: 200, daten: await this.finden(k, x) };
      if (pfad === 'meine') { const { o, t } = await this.meine(k.token); return { status: 200, daten: this.gast(o, t, x.jetzt) }; }
      if (pfad === 'storno') return { status: 200, daten: await this.storno(k, x) };
      if (pfad === 'admin/login') return { status: 200, daten: await this.login(k, x) };
      if (pfad.startsWith('admin/')) { await this.darf(x); const w = pfad.slice(6); return { status: 200, daten: w === 'alles' ? await this.alles(x) : await this.admin(w, k, x) }; }
      nein('Das kenne ich nicht.', 404);
    } catch (f) { if (f instanceof Fehler) return { status: f.status, daten: { fehler: f.message } }; throw f; }
  }
}
export const fingerabdruck = async t => Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode('hof:' + t))), b => b.toString(16).padStart(2, '0')).join('').slice(0, 24);
