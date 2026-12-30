// Startbestand: gilt nur beim allerersten Start. Danach wird alles im Admin-Bereich gepflegt.
const z = (id, gruppe, name, spruch, menge, einheit, mehr = {}) => ({ id, gruppe, name, spruch, preis: 0, aktiv: true, bild: id, menge, einheit, ...mehr });
export const ZUTATEN = [
  // Eine Dose Tomaten (400 g) reicht für 6 Pizzen, deshalb 66,6 g.
  // fix: steckt in jeder Pizza, ohne eigens gezeichnet zu werden. muss: liegt immer drauf und lässt sich nicht abwählen.
  z('sosse', 'muss', 'San-Marzano-Tomaten', 'Ohne die läuft hier gar nichts.', 66.6, 'g', { fix: true, bild: 'tomaten' }),
  z('kaese', 'muss', 'Fior di Latte', 'Zieht Fäden. Und Blicke.', 90, 'g', { muss: true }),
  z('parmesan', 'fundament', 'Parmesan', 'Alt, hart und trotzdem beliebt – eigentlich Must Have.', 10, 'g'),
  z('gorgonzola', 'fundament', 'Gorgonzola', 'Riecht wie Sporttasche, schmeckt wie Urlaub – Vorsicht, sehr intensiv.', 40, 'g'),
  z('salami', 'haupt', 'Salami', 'Der sichere Hafen für Entscheidungsschwache.', 40, 'g'),
  z('scharf', 'haupt', 'Scharfe Salami', 'Brennt zweimal.', 40, 'g'),
  z('schinken', 'haupt', 'Schinken', 'Das Schwein ist nicht umsonst gestorben.', 40, 'g'),
  z('thunfisch', 'haupt', 'Thunfisch', 'Um die halbe Welt geschwommen. Für deine Pizza.', 40, 'g'),
  z('pilze', 'haupt', 'Champignons', 'Die legalen.', 35, 'g'),
  z('zwiebeln', 'haupt', 'Zwiebeln', 'Endlich ein Grund zum Heulen.', 20, 'g'),
  z('paprika', 'haupt', 'Paprika', 'Damit du sagen kannst, es war Gemüse dabei.', 35, 'g'),
  z('peperoni', 'haupt', 'Peperoni', 'Sieht harmlos aus. Sagte dein Ex auch.', 3, 'Stück'),
  z('oliven', 'haupt', 'Oliven', 'Liebe oder Trennungsgrund.', 6, 'Stück'),
  z('spinat', 'haupt', 'Spinat', 'Zählt offiziell als Salat.', 25, 'g'),
  z('basilikum', 'zugabe', 'Basilikum', 'Fürs Foto. Und fürs Gewissen.', 5, 'Blätter'),
  z('rucola', 'zugabe', 'Rucola', 'Unkraut mit Abitur.', 10, 'g'),
  z('knoblauch', 'zugabe', 'Knoblauch', 'Damit du heute Abend deine Ruhe hast.', 1, 'Zehen'),
  z('knobioel', 'zugabe', 'Knoblauchöl', 'Küssen wird überbewertet.', 5, 'ml'),
  z('chilioel', 'zugabe', 'Scharfes Chiliöl', 'Du wolltest es so.', 5, 'ml'),
  z('pesto', 'zugabe', 'Pesto of the Day', 'Jeden Abend anders. Wie Danis Laune.', 15, 'g'),
];
// kurz steht auf dem Etikett der Flasche, farbe gilt für Etikett und Hintergrund
const g = (id, name, preis, kurz, farbe, spruch, aktiv = true) => ({ id, name, preis, aktiv, bild: id, kurz, farbe, spruch });
export const GETRAENKE = [
  g('cola', 'Paulaner Cola', 250, 'Cola', '#b3231a', 'Schwarz wie die Nacht. Nur süßer.'),
  g('spezi', 'Paulaner Spezi', 250, 'Spezi', '#c9560f', 'Für alle, die sich nicht entscheiden können.'),
  g('spezi2', 'Flötzinger Spezi', 250, 'Spezi', '#1f4fa3', 'Für Kenner. Sagen die Kenner.'),
  g('energy', 'Spezi Energy', 300, 'Energy', '#2b2422', 'Schlafen kannst du nächstes Jahr.'),
  g('sprudel', 'Wasser mit Kohlensäure', 200, 'Sprudel', '#1c7443', 'Mit Bläschen. Man gönnt sich ja sonst nichts.'),
  g('still', 'Wasser ohne Kohlensäure', 200, 'Still', '#476f7b', 'Redet nicht viel.'),
  // Preise dafür legt Dani erst fest, deshalb noch ausgeblendet
  g('helles', 'Helles', 300, 'Helles', '#946a10', 'Grundnahrungsmittel.', false), g('alkfrei', 'Alkoholfreies Bier', 300, 'Alkfrei', '#2b5cae', 'Für Fahrer und andere Helden.', false),
  g('schorle', 'Apfelschorle', 250, 'Schorle', '#2f7d3f', 'Ein Apfel am Tag. Nur flüssig.', false), g('rotwein', 'Rotwein (Flasche)', 1200, 'Rotwein', '#6e1a2b', 'Teilen ist freiwillig.', false),
  // nach: Nachspeise, wird pro Stück bestellt
  { ...g('tiramisu', 'Tiramisu', 350, 'Dolce', '#5b3423', 'Zieht dich hoch. Heißt wirklich so.'), nach: true },
];
// Die 14 Allergene, die in der EU genannt werden müssen
export const ALLERGENE = { gluten: 'Gluten', milch: 'Milch', ei: 'Eier', nuss: 'Schalenfrüchte (Nüsse)', erdnuss: 'Erdnüsse', fisch: 'Fisch', soja: 'Soja', sellerie: 'Sellerie', senf: 'Senf', sesam: 'Sesam', sulfit: 'Sulfite', lupine: 'Lupinen', krebs: 'Krebstiere', weich: 'Weichtiere' };
// Vorschlag je Eintrag: l steckt sicher oder meistens drin, ok heißt geprüft. Alles aus einer Packung vergleicht Dani erst selbst
const frisch = { l: [], ok: true }, packung = (...l) => ({ l, ok: false });
export const ENTHAELT = { pilze: frisch, zwiebeln: frisch, paprika: frisch, spinat: frisch, basilikum: frisch, rucola: frisch, knoblauch: frisch, sprudel: frisch, still: frisch, kaese: packung('milch'), parmesan: packung('milch'), gorgonzola: packung('milch'), thunfisch: packung('fisch'), pesto: packung('milch', 'nuss'), helles: packung('gluten'), alkfrei: packung('gluten'), rotwein: packung('sulfit'), tiramisu: packung('gluten', 'milch', 'ei') };
export const EINSTELLUNGEN = {
  // Nachspeise gibt es erst, wenn Dani sie im Admin-Bereich einschaltet
  nachspeise: false,
  design: 6, preis: 500, maxZutaten: 8, maxPizzen: 2, takt: 10,
  gruppen: { muss: 'Standardbelegung', fundament: 'Fundament', haupt: 'Hauptdarsteller', zugabe: 'Zugabe' },
  ueberTitel: 'Ein Ofen, ein Hof, ein paar Freunde.',
  ueberText: 'Ich bin Dani und ich rede zu viel über Teig. Der liegt 48 Stunden rum und wird dabei immer besser. Bei mir klappt das leider nicht.\n\nEine Größe, eine Soße, Tomaten aus San Marzano. Den Rest entscheidest du. Ich verurteile niemanden. Außer du fragst nach Ananas.',
  // Adresse trägt Dani im Admin-Bereich ein, sie gehört nicht ins öffentliche Repo
  anfahrt: { strasse: '', ort: '', hinweis: '', ueber: '', pin: null },
  zahlung: 'Bezahlt wird bar beim Abholen.',
};
// Rezepte bestehen aus Schritten. Mengen gelten für stueck Pizzen, pause steht in Minuten und heißt pt. Startvorschläge, Dani ändert sie im Rechner.
const s = (titel, zutaten = [], pause = 0, pt = '', text = '') => ({ titel, text, pause, pt, zutaten: zutaten.map(([name, g, e = 'g']) => ({ name, g, e })) });
const teig = hefe => [['Mehl', 1000], ['Wasser', 650, 'ml'], ['Frische Hefe', hefe], ['Salz', 28]];
export const REZEPTE = { stand: 2, aktiv: 'r48', liste: [
  { id: 'biga', name: 'Biga', notiz: 'Teig in zwei Schritten, auf 1 kg Pizzamehl für 6 Pizzen.', stueck: 6, schritte: [s('Biga ansetzen', [['Mehl', 1000], ['Kaltes Wasser', 500, 'ml'], ['Frische Hefe', 4]], 1440, 'Biga gehen lassen', 'Nur grob mischen, nicht kneten. Dann abdecken.'), s('Ab in die Knetmaschine', [['Wasser', 175, 'ml'], ['Frische Hefe', 2], ['Salz', 30]], 0, '', 'Biga dazu und das Wasser nach und nach.'), s('Teiglinge formen', [], 240, 'Stückgare'), s('Backen')] },
  { id: 'r48', name: '48 Stunden', notiz: 'Lange kalte Gare, viel Geschmack.', stueck: 6, schritte: [s('Teig kneten', teig(2.3), 2520, 'Im Kühlschrank'), s('Raus aus dem Kühlschrank', [], 360, 'Bei Raumtemperatur'), s('Backen')] },
  { id: 'r24', name: 'Über Nacht', notiz: 'Am Vorabend kneten, am nächsten Tag backen.', stueck: 6, schritte: [s('Teig kneten', teig(3.3), 1080, 'Im Kühlschrank'), s('Raus aus dem Kühlschrank', [], 360, 'Bei Raumtemperatur'), s('Backen')] },
  { id: 'r8', name: 'Am selben Tag', notiz: 'Morgens kneten, abends backen.', stueck: 6, schritte: [s('Teig kneten', teig(4.9), 480, 'Bei Raumtemperatur'), s('Backen')] }] };
// Ältere Rezepte standen in Prozent vom Mehl. Unveränderte Vorschläge kommen neu, eigene werden mit ihren Mengen für 6 Pizzen übernommen
const hefe = r => { const st = r.raum * 1.14 ** (r.temp - 22) + r.kalt * 1.14 ** (5 - 22) + (r.kalt ? 2 : 0), p = Math.min(3, Math.max(.02, 8.06 * Math.max(1, st) ** -1.44)); return p / (r.art === 'trocken' ? 3 : 1); };
export const umbauen = r => {
  if (r.schritte) return r; const neu = REZEPTE.liste.find(x => x.id === r.id); if (neu && r.id !== 'biga' && r.gewicht === 250 && r.wasser === 65 && r.salz === 2.8 && r.auto) return structuredClone({ ...neu, name: r.name, notiz: r.notiz });
  const H = r.art === 'trocken' ? 'Trockenhefe' : 'Frische Hefe', B = r.biga, h = r.auto ? hefe(r) : r.hefe, w = r.weitere || [], sum = 100 + r.wasser + r.salz + h + (B ? B.wasser + B.hefe : 0) + w.reduce((a, x) => a + x.p, 0), m = 6 * r.gewicht / sum, g = p => { const v = m * p; return v < 20 ? Math.round(v * 10) / 10 : Math.round(v); };
  const rest = [['Wasser', g(r.wasser), 'ml'], [H, g(h)], ['Salz', g(r.salz)], ...w.map(x => [x.name, g(x.p)])].filter(x => x[1]);
  return { id: r.id, name: r.name, notiz: r.notiz || '', stueck: 6, schritte: B ? [s('Biga ansetzen', [['Mehl', g(100)], ['Kaltes Wasser', g(B.wasser), 'ml'], [H, g(B.hefe)]], B.std * 60, 'Biga gehen lassen', 'Nur grob mischen, nicht kneten. Dann abdecken.'), s('Ab in die Knetmaschine', rest, B.ruhe, 'Pause', 'Biga dazu und das Wasser nach und nach.'), s('Teiglinge formen', [], r.raum * 60, 'Stückgare'), s('Backen')]
    : [s('Teig kneten', [['Mehl', g(100)], ...rest], (r.kalt || r.raum) * 60, r.kalt ? 'Im Kühlschrank' : 'Bei Raumtemperatur'), ...(r.kalt && r.raum ? [s('Raus aus dem Kühlschrank', [], r.raum * 60, 'Bei Raumtemperatur')] : []), s('Backen')] };
};
export const TERMIN = { id: 'silvester', datum: '2026-12-31', von: '17:00', bis: '21:00', schluss: '2026-12-31T12:00', teiglinge: 30, proSlot: 2, aktiv: true, titel: '' };
// Ungefähre Einkaufspreise, Richtwerte Ende 2026: Cent je Packung, Inhalt in der Einheit der Zutat. z Zutat, g Getränk, t Teig. Dani passt sie im Admin-Bereich an.
const e = (p, m) => ({ p, m });
export const PREISE = {
  't-mehl': e(229, 1000), 't-semola': e(249, 1000), 't-salz': e(49, 500), 't-hefe-frisch': e(25, 42), 't-hefe-trocken': e(20, 7),
  'z-sosse': e(249, 400), 'z-kaese': e(850, 1000), 'z-parmesan': e(449, 200), 'z-gorgonzola': e(299, 200), 'z-salami': e(199, 100), 'z-scharf': e(229, 100), 'z-schinken': e(159, 125), 'z-thunfisch': e(139, 130), 'z-pilze': e(199, 400), 'z-zwiebeln': e(129, 1000), 'z-paprika': e(299, 500), 'z-peperoni': e(179, 15), 'z-oliven': e(179, 40), 'z-spinat': e(179, 200),
  'z-basilikum': e(179, 40), 'z-rucola': e(119, 125), 'z-knoblauch': e(79, 10), 'z-knobioel': e(399, 250), 'z-chilioel': e(449, 250), 'z-pesto': e(249, 190),
  'g-cola': e(85, 1), 'g-spezi': e(85, 1), 'g-spezi2': e(95, 1), 'g-energy': e(120, 1), 'g-sprudel': e(50, 1), 'g-still': e(50, 1), 'g-helles': e(95, 1), 'g-alkfrei': e(95, 1), 'g-schorle': e(90, 1), 'g-rotwein': e(600, 1), 'g-tiramisu': e(150, 1),
};
