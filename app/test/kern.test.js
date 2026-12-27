import test from 'node:test'; import assert from 'node:assert/strict';
import { Hof, inMs, ortszeit } from '../src/kern.js';
const ablage = () => { const m = new Map(), c = structuredClone; return { get: async k => c(m.get(k)), put: async (k, v) => void m.set(k, c(v)), delete: async k => m.delete(k), list: async ({ prefix }) => new Map([...m].filter(([k]) => k.startsWith(prefix)).sort().map(([k, v]) => [k, c(v)])) }; };
const J = inMs('2026-12-28T10:00');
const neu = () => { const h = new Hof(ablage()); let ip = 0; const f = (p, k, x = {}) => h.anfrage(p, k, { jetzt: J, ip: 'ip' + ip++, pin: '4711', ...x }); return f; };
const best = (mehr = {}) => ({ termin: 'silvester', name: 'Anna', slot: '18:00', pizzen: [['kaese', 'salami']], ...mehr });
const admin = async f => { const s = (await f('admin/login', { pin: '4711' })).daten.sitzung; return (p, k, x) => f('admin/' + p, k, { sitzung: s, ...x }); };

test('Ortszeit mit Sommer- und Winterzeit', () => { assert.equal(new Date(inMs('2026-12-31T17:00')).toISOString(), '2026-12-31T16:00:00.000Z'); assert.equal(new Date(inMs('2026-07-01T17:00')).toISOString(), '2026-07-01T15:00:00.000Z'); assert.equal(ortszeit(inMs('2026-03-29T12:00')).slice(0, 16), '2026-03-29T12:00'); });
test('Bestellen, wiederfinden, ändern, stornieren', async () => {
  const f = neu(), a = (await f('bestellen', best({ getraenke: { spezi: 2 } }))).daten; assert.ok(a.code >= 10 && a.code <= 99); assert.equal(a.summe, 1000);
  assert.equal((await f('finden', { name: ' ANNA ', code: String(a.code) })).daten.id, a.id); assert.equal((await f('finden', { name: 'Bert', code: a.code })).status, 404);
  const b = (await f('bestellen', best({ token: a.token, slot: '18:10', pizzen: [['kaese'], []] }))).daten; assert.equal(b.code, a.code); assert.equal(b.slot, '18:10'); assert.equal(b.summe, 1000);
  assert.equal((await f('storno', { token: a.token })).daten.status, 'storniert'); assert.equal((await f('storno', { token: a.token })).status, 409);
  const s = (await f('start')).daten; assert.ok(s.termin.slots.every(x => x.frei === 2)); assert.equal(s.wand.length, 0); });
test('Zeitfenster und Teiglinge sind begrenzt', async () => {
  const f = neu(); assert.equal((await f('bestellen', best({ pizzen: [[], []] }))).status, 200); assert.equal((await f('bestellen', best())).status, 409);
  const ad = await admin(f); await ad('termin', { id: 'silvester', teiglinge: 3 }); assert.equal((await f('bestellen', best({ slot: '19:00', pizzen: [[], []] }))).status, 409); assert.equal((await f('bestellen', best({ slot: '19:00' }))).status, 200);
  assert.equal((await f('start')).daten.termin.max, 0); assert.equal((await f('bestellen', best({ slot: '20:00' }))).status, 409); });
test('Eigener Platz zählt beim Ändern nicht doppelt', async () => { const f = neu(), a = (await f('bestellen', best({ pizzen: [[], []] }))).daten; assert.equal((await f('bestellen', best({ token: a.token, pizzen: [['kaese'], ['salami']] }))).status, 200); });
test('Bestellschluss', async () => { const f = neu(), spaet = { jetzt: inMs('2026-12-31T12:00') }, a = (await f('bestellen', best())).daten; for (const [p, k] of [['bestellen', best()], ['bestellen', best({ token: a.token })], ['storno', { token: a.token }]]) assert.equal((await f(p, k, spaet)).status, 409); assert.equal((await f('meine', { token: a.token }, spaet)).daten.aenderbar, false); });
test('Unsinn wird abgelehnt', async () => { const f = neu(); for (const k of [{ name: '' }, { pizzen: [] }, { pizzen: 'x' }, { pizzen: [['gibtsnicht']] }, { pizzen: [[], [], []] }, { slot: '03:00' }, { slot: null }, { termin: 'x' }, { getraenke: { spezi: -1 } }, { getraenke: { spezi: 1e9 } }, { getraenke: { helles: 1 } }, { name: 'x'.repeat(99) }, { pizzen: [['kaese', 'parmesan', 'gorgonzola', 'salami', 'scharf', 'schinken', 'pilze', 'zwiebeln', 'oliven']] }]) assert.ok((await f('bestellen', best(k))).status >= 400, JSON.stringify(k)); assert.equal((await f('bestellen', null)).status, 409); });
test('Codes sind je Abend eindeutig', async () => { const f = neu(), ad = await admin(f), c = new Set(); await ad('termin', { id: 'silvester', teiglinge: 90, proSlot: 20 }); for (let i = 0; i < 90; i++) { const r = await f('bestellen', best({ slot: `${17 + (i % 4)}:${(i / 4 | 0) % 6}0` })); assert.equal(r.status, 200, r.daten.fehler); c.add(r.daten.code); } assert.equal(c.size, 90); });
test('Admin nur mit Code, Sperre nach 5 Versuchen', async () => {
  const f = neu(); assert.equal((await f('admin/alles', {})).status, 401); assert.equal((await f('admin/login', { pin: '4711' }, { pin: undefined })).status, 503);
  for (let i = 0; i < 5; i++) assert.equal((await f('admin/login', { pin: '0000' }, { ip: 'boese' })).status, 401); assert.equal((await f('admin/login', { pin: '4711' }, { ip: 'boese' })).status, 429); assert.equal((await f('admin/login', { pin: '4711' }, { ip: 'boese', jetzt: J + 16 * 6e4 })).status, 200);
  const ad = await admin(f); assert.equal((await ad('alles')).status, 200); assert.equal((await ad('alles', {}, { pin: '9999' })).status, 401, 'neuer Code meldet alle ab'); });
test('Code-Raten wird gebremst', async () => { const f = neu(), a = (await f('bestellen', best())).daten; for (let i = 0; i < 8; i++) await f('finden', { name: 'Anna', code: 5 }, { ip: 'r' }); assert.equal((await f('finden', { name: 'Anna', code: a.code }, { ip: 'r' })).status, 429); });
test('Admin pflegt Karte, Preise und Status', async () => {
  const f = neu(), ad = await admin(f), a = (await f('bestellen', best())).daten;
  let d = (await ad('zutat', { name: 'Ananas', gruppe: 'haupt', spruch: 'Echt jetzt?', preis: 100 })).daten; const id = d.zutaten.find(z => z.name === 'Ananas').id; await ad('einstellungen', { preis: 700, design: 3 });
  assert.equal((await f('bestellen', best({ slot: '19:00', pizzen: [[id]] }))).daten.summe, 800); assert.equal((await f('meine', { token: a.token })).daten.summe, 500, 'alte Bestellung behält ihren Preis');
  await ad('zutat', { id, aktiv: false }); assert.equal((await f('bestellen', best({ slot: '20:00', pizzen: [[id]] }))).status, 409);
  await ad('bestellung', { termin: 'silvester', id: a.id, status: 'ofen', bezahlt: true }); assert.equal((await f('storno', { token: a.token })).status, 409); assert.equal((await ad('bestellung', { termin: 'silvester', id: a.id, status: 'quatsch' })).status, 400);
  d = (await ad('alles')).daten; assert.ok(d.bestellungen.every(o => !('token' in o))); await ad('loeschen', { id: 'sosse' }); assert.ok((await ad('alles')).daten.zutaten.some(z => z.id === 'sosse'));
  assert.equal((await ad('termin', { datum: '2026-02-30', von: '17:00', bis: '21:00', schluss: '2026-02-20T12:00', teiglinge: 5, proSlot: 2 })).status, 400); assert.equal((await ad('push', { endpoint: 'https://boese.example/x' })).status, 400);
  await ad('termin-loeschen', { id: 'silvester' }); assert.equal((await f('start')).daten.termin, null); assert.equal((await f('meine', { token: a.token })).status, 404); });
test('Start verrät weder Teiglinge noch Namen oder Codes', async () => { const f = neu(); await f('bestellen', best({ name: 'Geheimname' })); const s = JSON.stringify((await f('start')).daten); assert.ok(JSON.parse(s).wand.every(p => Number.isInteger(p.s + p.i))); assert.ok(!/Geheimname|teiglinge|token|"code"/.test(s)); });
