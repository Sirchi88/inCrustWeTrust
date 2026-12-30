// Vorschau: ersetzt den Server durch einen Speicher im Browser und legt Beispielbestellungen an
import { Hof } from '../src/kern.js'; import { ZUTATEN, GETRAENKE, EINSTELLUNGEN } from '../src/start.js';
const K = 'hof-demo-1', c = v => v === undefined ? v : structuredClone(v); let m; try { m = new Map(JSON.parse(localStorage.getItem(K)) || []); } catch { m = new Map(); }
// Ältere Vorschau-Daten im Browser auf den neuen Stand der Karte bringen, eigene Änderungen bleiben
{ const e = m.get('einstellungen'), z = m.get('zutaten'), g = m.get('getraenke'); if (e && !e.gruppen.muss) e.gruppen = { muss: 'Standardbelegung', ...e.gruppen }; if (e?.gruppen.muss === 'Must Have') e.gruppen.muss = 'Standardbelegung';
  // Adresse und Karte aus app/privat (nicht im Repo), eigene Eingaben bleiben
  const p = JSON.parse(document.getElementById('privat')?.textContent || 'null'), e2 = m.get('einstellungen') || EINSTELLUNGEN; if (p && !m.has('karte')) { m.set('karte', p.karte); m.set('einstellungen', { ...e2, anfahrt: p.anfahrt }); }
  // Neue Nadel aus der Datei übernehmen, solange keine eigene gesetzt wurde
  const e3 = m.get('einstellungen'); if (p?.altePins?.some(x => x.join() === e3?.anfahrt?.pin?.join())) m.set('einstellungen', { ...e3, anfahrt: { ...e3.anfahrt, pin: p.anfahrt.pin } });
  if (z && !z.some(x => x.gruppe === 'muss')) m.set('zutaten', [...ZUTATEN.filter(x => x.gruppe === 'muss'), ...z.filter(x => x.id !== 'sosse' && x.id !== 'kaese').map(x => ['parmesan', 'gorgonzola'].includes(x.id) ? { ...x, spruch: ZUTATEN.find(y => y.id === x.id).spruch } : x)]);
  if (g && !g.some(x => x.nach)) g.push(...GETRAENKE.filter(x => x.nach));
  for (const x of g || []) if (x.id === 'tiramisu' && !x.bild) x.bild = 'tiramisu';
  // Wort-Stile aus der früheren Vorschau (stil.spruch.w) in die heutige Form bringen
  for (const x of [...m.get('zutaten') || [], ...g || []]) if (Array.isArray(x.stil?.spruch?.w)) { const { w, ...r } = x.stil.spruch; x.stil.spruch = r; x.stil.worte ??= w.map(([i, y]) => ({ i, f: !!y?.f, u: !!y?.u, c: y?.c || '', ...(y?.s ? { s: y.s } : {}) })); }
  if (g) m.set('getraenke', g.map(x => ({ ...GETRAENKE.find(y => y.id === x.id), ...x }))); }
const sichern = () => { try { localStorage.setItem(K, JSON.stringify([...m])); } catch { } };
const hof = new Hof({ get: async k => c(m.get(k)), put: async (k, v) => { m.set(k, c(v)); sichern(); }, delete: async k => { m.delete(k); sichern(); }, list: async ({ prefix }) => new Map([...m].filter(([k]) => k.startsWith(prefix)).sort(([a], [b]) => a < b ? -1 : 1).map(([k, v]) => [k, c(v)])) });
const frage = (p, d, s, ip = 'du') => hof.anfrage(p, d, { jetzt: Date.now(), ip, pin: DEMO_PIN, sitzung: s, seite: 'https://vorschau.test' });
const D = JSON.parse(document.getElementById('dateien').textContent), U = {}, A = { webp: 'image/webp', jpg: 'image/jpeg', mp4: 'video/mp4', webm: 'video/webm' };
window.hofDatei = p => U[p] ??= URL.createObjectURL(new Blob([Uint8Array.from(atob(D[p]), z => z.charCodeAt(0))], { type: A[p.split('.').pop()] }));
window.hofBytes = p => Uint8Array.from(atob(D[p]), z => z.charCodeAt(0)).buffer;
window.hofBild = (b, i) => { const l = m.get('bild:' + b); return l ? l[i % l.length] : ''; };
const start = [...m.keys()].some(k => !['einstellungen', 'karte'].includes(k)) ? Promise.resolve() : (async () => {
  let n = 0; for (const [name, slot, pizzen, getraenke] of [['Lena', '18:00', [['kaese', 'salami', 'pilze'], ['kaese', 'gorgonzola', 'spinat', 'knoblauch']], { spezi: 1, still: 1 }], ['Markus', '18:10', [['kaese', 'scharf', 'peperoni', 'chilioel', 'zwiebeln']], { cola: 2 }], ['Resi', '17:30', [['kaese', 'schinken', 'rucola', 'parmesan']], {}], ['Basti', '19:00', [['kaese', 'paprika', 'oliven', 'basilikum'], ['kaese', 'scharf', 'pesto']], { energy: 2 }], ['Jana', '18:40', [['kaese', 'spinat', 'knoblauch', 'pilze', 'pesto']], { sprudel: 1 }]]) await frage('bestellen', { termin: 'silvester', name, slot, pizzen, getraenke }, null, 'bsp' + n++);
})();
window.hofApi = async (p, d, s) => { await start; const r = await frage(p, JSON.parse(JSON.stringify(d)), s, p === 'bestellen' ? 'du' + Date.now() : 'du'); if (r.status >= 400) throw Object.assign(Error(r.daten.fehler), { status: r.status }); return structuredClone(r.daten); };
