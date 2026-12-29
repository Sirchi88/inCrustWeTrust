// Startbestand: gilt nur beim allerersten Start. Danach wird alles im Admin-Bereich gepflegt.
const z = (id, gruppe, name, spruch, menge, einheit, mehr = {}) => ({ id, gruppe, name, spruch, preis: 0, aktiv: true, bild: id, menge, einheit, ...mehr });
export const ZUTATEN = [
  // fix: steckt in jeder Pizza, ohne eigens gezeichnet zu werden. muss: liegt immer drauf und lässt sich nicht abwählen.
  z('sosse', 'muss', 'San-Marzano-Tomaten', 'Ohne die läuft hier gar nichts.', 80, 'g', { fix: true, bild: 'tomaten' }),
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
  z('oliven', 'haupt', 'Oliven', 'Liebe oder Trennungsgrund.', 20, 'g'),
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
// Rezepte in Bäckerprozenten (Mehl = 100). Startvorschläge, Dani ändert sie im Pizzarechner.
const r = (id, name, raum, kalt, notiz) => ({ id, name, gewicht: 250, wasser: 65, salz: 2.8, hefe: .2, art: 'frisch', auto: true, raum, temp: 21, kalt, weitere: [], notiz });
// biga: Vorteig am Vortag mit dem ganzen Mehl. wasser und hefe darin gehören zum Vorteig, std ist seine Gehzeit, ruhe die Pause nach dem Kneten in Minuten.
// Was sonst im Rezept steht (wasser, hefe, salz), kommt beim zweiten Schritt in die Knetmaschine, raum ist die Stückgare.
export const BIGA = { ...r('biga', 'Biga', 4, 0, 'Teig in zwei Schritten, auf 1 kg Pizzamehl für 6 Pizzen.'), gewicht: 285.17, wasser: 17.5, salz: 3, hefe: .2, auto: false, biga: { wasser: 50, hefe: .4, std: 24, ruhe: 0 } };
export const REZEPTE = { stand: 1, aktiv: 'r48', liste: [BIGA, r('r48', '48 Stunden', 6, 42, 'Lange kalte Gare, viel Geschmack.'), r('r24', 'Über Nacht', 6, 18, 'Am Vorabend kneten, am nächsten Tag backen.'), r('r8', 'Am selben Tag', 8, 0, 'Morgens kneten, abends backen.')] };
export const TERMIN = { id: 'silvester', datum: '2026-12-31', von: '17:00', bis: '21:00', schluss: '2026-12-31T12:00', teiglinge: 30, proSlot: 2, aktiv: true, titel: '' };
// Ungefähre Einkaufspreise, Richtwerte Ende 2026: Cent je Packung, Inhalt in der Einheit der Zutat. z Zutat, g Getränk, t Teig. Dani passt sie im Admin-Bereich an.
const e = (p, m) => ({ p, m });
export const PREISE = {
  't-mehl': e(229, 1000), 't-salz': e(49, 500), 't-hefe-frisch': e(25, 42), 't-hefe-trocken': e(20, 7),
  'z-sosse': e(249, 400), 'z-kaese': e(850, 1000), 'z-parmesan': e(449, 200), 'z-gorgonzola': e(299, 200), 'z-salami': e(199, 100), 'z-scharf': e(229, 100), 'z-schinken': e(159, 125), 'z-thunfisch': e(139, 130), 'z-pilze': e(199, 400), 'z-zwiebeln': e(129, 1000), 'z-paprika': e(299, 500), 'z-peperoni': e(179, 15), 'z-oliven': e(179, 150), 'z-spinat': e(179, 200),
  'z-basilikum': e(179, 40), 'z-rucola': e(119, 125), 'z-knoblauch': e(79, 10), 'z-knobioel': e(399, 250), 'z-chilioel': e(449, 250), 'z-pesto': e(249, 190),
  'g-cola': e(85, 1), 'g-spezi': e(85, 1), 'g-spezi2': e(95, 1), 'g-energy': e(120, 1), 'g-sprudel': e(50, 1), 'g-still': e(50, 1), 'g-helles': e(95, 1), 'g-alkfrei': e(95, 1), 'g-schorle': e(90, 1), 'g-rotwein': e(600, 1), 'g-tiramisu': e(150, 1),
};
