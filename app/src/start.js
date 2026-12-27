// Startbestand: gilt nur beim allerersten Start. Danach wird alles im Admin-Bereich gepflegt.
const z = (id, gruppe, name, spruch, menge, einheit, mehr = {}) => ({ id, gruppe, name, spruch, preis: 0, aktiv: true, bild: id, menge, einheit, ...mehr });
export const ZUTATEN = [
  z('sosse', 'fundament', 'San-Marzano-Soße', 'Ohne die läuft hier gar nichts.', 80, 'g', { fix: true, bild: '' }),
  z('kaese', 'fundament', 'Fior di Latte', 'Zieht Fäden. Und Blicke.', 90, 'g'),
  z('parmesan', 'fundament', 'Parmesan', 'Alt, hart und trotzdem beliebt.', 10, 'g'),
  z('gorgonzola', 'fundament', 'Gorgonzola', 'Riecht wie Sporttasche, schmeckt wie Urlaub.', 40, 'g'),
  z('salami', 'haupt', 'Salami', 'Der sichere Hafen für Entscheidungsschwache.', 40, 'g'),
  z('scharf', 'haupt', 'Scharfe Salami', 'Brennt zweimal.', 40, 'g'),
  z('schinken', 'haupt', 'Schinken', 'Das Schwein ist nicht umsonst gestorben.', 40, 'g'),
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
const g = (id, name, preis, aktiv = true) => ({ id, name, preis, aktiv, bild: id });
export const GETRAENKE = [
  g('cola', 'Paulaner Cola', 250), g('spezi', 'Paulaner Spezi', 250), g('spezi2', 'Flötzinger Spezi', 250), g('energy', 'Spezi Energy', 300),
  g('sprudel', 'Wasser mit Kohlensäure', 200), g('still', 'Wasser ohne Kohlensäure', 200),
  // Preise dafür legt Dani erst fest, deshalb noch ausgeblendet
  g('helles', 'Helles', 300, false), g('alkfrei', 'Alkoholfreies Bier', 300, false), g('schorle', 'Apfelschorle', 250, false), g('rotwein', 'Rotwein (Flasche)', 1200, false),
];
export const EINSTELLUNGEN = {
  design: 6, preis: 500, maxZutaten: 8, maxPizzen: 2, takt: 10,
  gruppen: { fundament: 'Fundament', haupt: 'Hauptdarsteller', zugabe: 'Zugabe' },
  ueberTitel: 'Ein Ofen, ein Hof, ein paar Freunde.',
  ueberText: 'Ich bin Dani und ich rede zu viel über Teig. Der liegt 48 Stunden rum und wird dabei immer besser. Bei mir klappt das leider nicht.\n\nEine Größe, eine Soße, Tomaten aus San Marzano. Den Rest entscheidest du. Ich verurteile niemanden. Außer du fragst nach Ananas.',
  zahlung: 'Bezahlt wird bar beim Abholen.',
};
export const TERMIN = { id: 'silvester', datum: '2026-12-31', von: '17:00', bis: '21:00', schluss: '2026-12-31T12:00', teiglinge: 30, proSlot: 2, aktiv: true, titel: '' };
