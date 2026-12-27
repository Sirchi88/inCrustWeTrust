// Vorschau: ersetzt den Server durch einen Speicher im Browser und legt Beispielbestellungen an
import { Hof } from '../src/kern.js'; import { ZUTATEN, GETRAENKE, EINSTELLUNGEN } from '../src/start.js';
const K = 'hof-demo-1', c = v => v === undefined ? v : structuredClone(v); let m; try { m = new Map(JSON.parse(localStorage.getItem(K)) || []); } catch { m = new Map(); }
// Ältere Vorschau-Daten im Browser auf den neuen Stand der Karte bringen, eigene Änderungen bleiben
{ const e = m.get('einstellungen'), z = m.get('zutaten'), g = m.get('getraenke'); if (e && !e.gruppen.muss) e.gruppen = { muss: 'Must Have', ...e.gruppen };
 // Beispieladresse, damit man die Karte in der Vorschau sieht
  const b = { strasse: 'Musterweg 1', ort: '12345 Musterdorf', hinweis: 'Parken am besten auf der Wiese.', punkte: [{ t: 'An der Kirche links', s: 'kirche' }, { t: 'An der Tankstelle vorbei', s: 'tanke' }, { t: 'Durchs Wäldchen', s: 'wald' }, { t: 'Der Nase nach', s: 'hof' }] };
  if (!e?.anfahrt) m.set('einstellungen', { ...(e || EINSTELLUNGEN), anfahrt: b });
  if (z && !z.some(x => x.gruppe === 'muss')) m.set('zutaten', [...ZUTATEN.filter(x => x.gruppe === 'muss'), ...z.filter(x => x.id !== 'sosse' && x.id !== 'kaese').map(x => ['parmesan', 'gorgonzola'].includes(x.id) ? { ...x, spruch: ZUTATEN.find(y => y.id === x.id).spruch } : x)]);
  if (g) m.set('getraenke', g.map(x => ({ ...GETRAENKE.find(y => y.id === x.id), ...x }))); }
const sichern = () => { try { localStorage.setItem(K, JSON.stringify([...m])); } catch { } };
const hof = new Hof({ get: async k => c(m.get(k)), put: async (k, v) => { m.set(k, c(v)); sichern(); }, delete: async k => { m.delete(k); sichern(); }, list: async ({ prefix }) => new Map([...m].filter(([k]) => k.startsWith(prefix)).sort(([a], [b]) => a < b ? -1 : 1).map(([k, v]) => [k, c(v)])) });
const frage = (p, d, s, ip = 'du') => hof.anfrage(p, d, { jetzt: Date.now(), ip, pin: DEMO_PIN, sitzung: s });
const D = JSON.parse(document.getElementById('dateien').textContent), U = {}, A = { webp: 'image/webp', jpg: 'image/jpeg', mp4: 'video/mp4', webm: 'video/webm' };
window.hofDatei = p => U[p] ??= URL.createObjectURL(new Blob([Uint8Array.from(atob(D[p]), z => z.charCodeAt(0))], { type: A[p.split('.').pop()] }));
window.hofBild = (b, i) => { const l = m.get('bild:' + b); return l ? l[i % l.length] : ''; };
const start = [...m.keys()].some(k => k !== 'einstellungen') ? Promise.resolve() : (async () => {
  let n = 0; for (const [name, slot, pizzen, getraenke] of [['Lena', '18:00', [['kaese', 'salami', 'pilze'], ['kaese', 'gorgonzola', 'spinat', 'knoblauch']], { spezi: 1, still: 1 }], ['Markus', '18:10', [['kaese', 'scharf', 'peperoni', 'chilioel', 'zwiebeln']], { cola: 2 }], ['Resi', '17:30', [['kaese', 'schinken', 'rucola', 'parmesan']], {}], ['Basti', '19:00', [['kaese', 'paprika', 'oliven', 'basilikum'], ['kaese', 'scharf', 'pesto']], { energy: 2 }], ['Jana', '18:40', [['kaese', 'spinat', 'knoblauch', 'pilze', 'pesto']], { sprudel: 1 }]]) await frage('bestellen', { termin: 'silvester', name, slot, pizzen, getraenke }, null, 'bsp' + n++);
})();
window.hofApi = async (p, d, s) => { await start; const r = await frage(p, JSON.parse(JSON.stringify(d)), s); if (r.status >= 400) throw Object.assign(Error(r.daten.fehler), { status: r.status }); return structuredClone(r.daten); };
