// Pizza zeichnen: Verteilung der Zutaten, Vorschau, Kreisel und Pfeile
export const calm = matchMedia('(prefers-reduced-motion:reduce)').matches;
export const esc = t => String(t ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
// Bild: [Anzahl Stücke, Breite eines Stücks bei Pizza = 400]
const STUECK = { kaese: [8, 80], schinken: [5, 88], salami: [7, 84], scharf: [7, 84], pilze: [6, 72], zwiebeln: [6, 64], oliven: [9, 38], rucola: [7, 46], parmesan: [7, 50], basilikum: [5, 56], paprika: [6, 44], peperoni: [5, 44], spinat: [6, 58], knoblauch: [8, 42], gorgonzola: [7, 54], knobioel: [6, 64], chilioel: [6, 64], pesto: [6, 64] };
const mass = z => STUECK[z.bild] || [6, 66];
// In der Vorschau stecken alle Dateien in der Seite selbst, auf dem Server ist das einfach der Pfad
export const datei = p => window.hofDatei ? window.hofDatei(p) : p;
export const bildUrl = (bild, i = 0, b = false) => !bild ? '' : bild.startsWith('b-') ? (window.hofBild ? window.hofBild(bild, i) : `/api/bild/${bild}/${i % 4}`) : STUECK[bild] ? datei(`img/${bild}${i % 4}${b ? 'b' : ''}.webp`) : datei(`img/${bild}.webp`);
const wuerfel = s => () => (s = (s * 16807) % 2147483647) / 2147483647;
// Jedes Stück sucht sich den freiesten Platz, damit jede Zutat sichtbar bleibt
export function platz(z, belegt, saat) {
  const r = wuerfel(saat + 11 + [...z.id].reduce((a, c) => (a * 31 + c.charCodeAt(0)) % 99991, 7)), own = [], [n] = mass(z); if (!z.bild) return own;
  for (let i = 0; i < n; i++) { let b, bs = -1; for (let c = 0; c < 200; c++) { const a = r() * 6.2832, d = 122 * Math.sqrt(r()), q = [200 + d * Math.cos(a), 200 + d * Math.sin(a)], m = (l, f) => l.reduce((v, p) => Math.min(v, Math.hypot(p[0] - q[0], p[1] - q[1]) * f), 99), s = Math.min(m(belegt, 1), m(own, .45)); if (s > bs) { bs = s; b = q; } } b.push(r() * 360 | 0); own.push(b); }
  return own;
}
export const neuePizza = (ids = [], karte = [], saat = 1) => { const p = { ids: [], pos: {}, slot: {}, saat }; for (const i of ids) { const z = karte.find(x => x.id === i); if (z) drauf(p, z); } return p; };
export function drauf(p, z) { p.pos[z.id] = platz(z, Object.values(p.pos).flat(), p.saat); const u = p.ids.map(i => p.slot[i]); p.slot[z.id] = [0, 1, 2, 3, 4, 5, 6, 7].find(n => !u.includes(n)); p.ids.push(z.id); }
export function runter(p, id) { p.ids = p.ids.filter(i => i !== id); delete p.pos[id]; delete p.slot[id]; }
export const stueck = (z, q, i, b) => `<img alt="" src="${bildUrl(z.bild, i, b)}" style="width:${mass(z)[1] / 4}%;left:${q[0] / 4}%;top:${q[1] / 4}%;transform:translate(-50%,-50%) rotate(${q[2]}deg)">`;
export const pizzaHtml = (p, karte) => `<div class="pz sh"><img class="rw" alt="" src="${datei('img/teig.webp')}"><div class="top">${karte.filter(z => !z.fix).map(z => `<div data-k="${esc(z.id)}">${p.ids.includes(z.id) ? p.pos[z.id].map((q, i) => stueck(z, q, i, false)).join('') : ''}</div>`).join('')}</div></div>`;

const lager = new Map();
export const lade = u => { if (!lager.has(u)) lager.set(u, new Promise(ok => { const i = new Image(); i.onload = () => ok(i); i.onerror = () => { lager.delete(u); ok(null); }; i.src = u; })); return lager.get(u); };
// Fertige Pizza als Zeichenfläche: schnell genug für die ganze Wall of Pizza
export async function male(c, p, karte, b = true, nur = false) {
  const g = c.getContext('2d'), n = c.width, f = n / 400, teig = nur ? null : await lade(datei(b ? 'img/teigb.webp' : 'img/teig.webp')), alle = [];
  for (const z of karte) if (p.ids.includes(z.id)) for (const [i, q] of p.pos[z.id].entries()) alle.push([z, q, lade(bildUrl(z.bild, i, b))]);
  const im = await Promise.all(alle.map(a => a[2])); g.clearRect(0, 0, n, n); if (teig) g.drawImage(teig, 0, 0, n, n);
  alle.forEach(([z, q], i) => { const e = im[i]; if (!e) return; const w = mass(z)[1] * f, h = w * e.height / e.width; g.save(); g.translate(q[0] * f, q[1] * f); g.rotate(q[2] * Math.PI / 180); g.drawImage(e, -w / 2, -h / 2, w, h); g.restore(); }); return c;
}
export const flaeche = (ids, saat = 1, px = 260) => `<canvas class="fl" width="${px}" height="${px}" data-ids="${esc(JSON.stringify(ids))}" data-saat="${saat}"></canvas>`;
export function maleAlle(el, karte) {
  const io = new IntersectionObserver(l => l.forEach(e => { if (e.isIntersecting) { io.unobserve(e.target); male(e.target, neuePizza(JSON.parse(e.target.dataset.ids), karte, +e.target.dataset.saat), karte); } }), { rootMargin: '200px' });
  el.querySelectorAll('canvas.fl').forEach(c => io.observe(c));
}

/* Pfeile: jede Zutat behält ihren Platz links/rechts, der Pfeil zielt auf ein sichtbares Stück */
const ROW = [1, 1, 2, 2, 0, 0, 3, 3];
export function pfeile(pl, p, karte, frisch) {
  pl.querySelectorAll('.lb').forEach(e => e.remove()); const W = pl.clientWidth, H = pl.clientHeight, P = pl.querySelector('.pz').offsetWidth, ox = (W - P) / 2, oy = (H - P) / 2;
  const mit = p.ids.filter(k => p.pos[k].length), ord = karte.filter(z => mit.includes(z.id)).map(z => z.id), pts = ord.map(k => p.pos[k].map(q => [ox + q[0] / 400 * P, oy + q[1] / 400 * P])), ziel = {}, wahl = {}; let out = '';
  for (const q of [0, 1]) {
    const ks = mit.filter(k => p.slot[k] % 2 === q).sort((a, b) => ROW[p.slot[a]] - ROW[p.slot[b]]);
    const opts = ks.map(k => { const li = ord.indexOf(k), want = H / 2 + (ROW[p.slot[k]] - 1.5) * P * .19; return pts[li].map(s => { const dx = q ? W - s[0] : s[0]; let c = Math.abs(s[1] - want) * 1.3 + (dx - ox) * .5 + (dx > W * .47 ? 130 : 0) + (dx > W * .54 ? 300 : 0); pts.forEach((o, i) => { if (i > li) for (const z of o) { const e = Math.hypot(z[0] - s[0], z[1] - s[1]); c += e < P * .05 ? 260 : e < P * .066 ? 90 : e < P * .08 ? 15 : 0; } }); return { p: s, c }; }).sort((a, b) => a.c - b.c); });
    let bs = 1e9, best = []; const go = (i, c, ch) => { if (c >= bs) return; if (i === ks.length) { bs = c; best = ch; return; } for (const o of opts[i]) { let x = o.c; for (const u of ch) { const d = o.p[1] - u.p[1]; x += d < P * .02 ? 300 : d < P * .08 ? 60 : 0; } go(i + 1, c + x, [...ch, o]); } }; go(0, 0, []); ks.forEach((k, i) => { ziel[k] = best[i].p; wahl[k] = opts[i]; });
  }
  // Schilder setzen, dann Kurven prüfen: kreuzt sich etwas, sucht sich der Pfeil ein anderes Stück
  const reihe = [...mit].sort((a, b) => ROW[p.slot[a]] - ROW[p.slot[b]]), an = {};
  for (const k of reihe) {
    const n = p.slot[k], q = n % 2, row = ROW[n], ly = H / 2 + (row - 1.5) * Math.min(H, P * 1.12) * .27, l = document.createElement('button'), nm = karte.find(z => z.id === k).name;
    l.className = `lb ${q ? 'R' : 'L'} ${k === frisch ? 'new' : ''}`; l.dataset.weg = k; l.textContent = nm; l.setAttribute('aria-label', nm + ' entfernen'); l.style.top = ly + 'px'; const luft = Math.max(8, ox - 150); l.style[q ? 'right' : 'left'] = luft + 'px'; pl.append(l);
    const lw = luft + l.offsetWidth + 4; an[k] = { x0: q ? W - lw : lw, ly, row };
  }
  const kurve = (k, [tx, ty]) => { const { x0, ly, row } = an[k], b = (row < 2 ? -1 : 1) * P * .13, dx = tx - x0, c1 = [x0 + dx * .35, ly + b], c2 = [tx - dx * .12, ty + b * 1.15]; let vx = tx - c2[0], vy = ty - c2[1]; const v = Math.hypot(vx, vy) || 1; vx /= v; vy /= v; const e = [tx - vx * P * .02, ty - vy * P * .02];
    return { a: [x0, ly], c1, c2, e, w: Math.atan2(vy, vx), pt: Array.from({ length: 15 }, (_, i) => { const t = i / 14, u = 1 - t; return [0, 1].map(d => u * u * u * [x0, ly][d] + 3 * u * u * t * c1[d] + 3 * u * t * t * c2[d] + t * t * t * e[d]); }) }; };
  const seite = (a, b, c) => (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]), kreuzt = (a, b) => { for (let i = 0; i < 14; i++) for (let j = 0; j < 14; j++) if (seite(a[i], a[i + 1], b[j]) * seite(a[i], a[i + 1], b[j + 1]) < 0 && seite(b[j], b[j + 1], a[i]) * seite(b[j], b[j + 1], a[i + 1]) < 0) return true; return false; };
  const da = Object.fromEntries(reihe.map(k => [k, kurve(k, ziel[k])])), stoert = (k, c) => reihe.filter(o => o !== k && kreuzt(c.pt, da[o].pt)).length;
  for (let r = 0; r < 4; r++) { let gut = true; for (const k of reihe) { let n = stoert(k, da[k]); if (!n) continue; gut = false; for (const o of wahl[k]) { const c = kurve(k, o.p), m = stoert(k, c); if (m < n) { n = m; da[k] = c; if (!m) break; } } } if (gut) break; }
  for (const k of reihe) { const { a, c1, c2, e: [x1, y1], w: g0 } = da[k], w = g => `${x1 - 8 * Math.cos(g0 + g)} ${y1 - 8 * Math.sin(g0 + g)}`;
    out += `<g class="${k === frisch ? 'new' : ''}">${['h', 'f'].map(c => `<path pathLength="1" class="${c}" d="M${a}C${c1} ${c2} ${x1} ${y1}"/><path pathLength="1" class="${c} tip" d="M${w(.55)}L${x1} ${y1}L${w(-.55)}"/>`).join('')}</g>`; }
  pl.querySelector('.arr').innerHTML = out;
}

/* Kreisel: vier Pizzen auf einer Drehscheibe, rollt alle 3 Sekunden weiter oder per Wischen */
let kPos = 0, kRaf = 0;
export function kreisel(el) {
  cancelAnimationFrame(kRaf); if (!el) return; const im = [...el.children], n = im.length; let pos = kPos, ziel = Math.round(pos), v = 0, zug = null, ruhe = performance.now() + 3000, letzt = 0;
  const mal = () => { const w = el.clientWidth, ph = el.clientHeight; im.forEach((e, i) => { let o = ((i - pos) % n + n) % n; if (o > n / 2) o -= n; const a = Math.abs(o), t = o * 1.05; e.style.transform = `translate(${Math.sin(t) * Math.min(w * .5 + ph * .2, ph * 1.25) / .867}px,${(1 - Math.cos(t)) * ph * .42}px) scale(${1 - Math.min(a, 2) * .32})`; e.firstChild.style.transform = `rotate(${o * 150 + pos * 4}deg)`; e.style.zIndex = 20 - Math.round(a * 8); e.style.opacity = a > 1.45 ? Math.max(0, 1 - (a - 1.45) * 4) : 1; }); kPos = pos; };
  const tick = t => { if (!el.isConnected) return; const dt = Math.min(.04, (t - (letzt || t)) / 1000); letzt = t; if (!zug) { if (!calm && t > ruhe) { ziel++; ruhe = t + 3000; } v += ((ziel - pos) * 58 - v * 11.5) * dt; pos += v * dt; if (Math.abs(ziel - pos) + Math.abs(v) < .0006) { pos = ziel; v = 0; } } mal(); kRaf = requestAnimationFrame(tick); };
  el.onpointerdown = e => { zug = { x: e.clientX, p: pos, t: e.timeStamp, lx: e.clientX, v: 0 }; try { el.setPointerCapture(e.pointerId); } catch { } };
  el.onpointermove = e => { if (!zug) return; const w = Math.min(el.clientWidth, el.clientHeight * 1.4) * .66, dt = Math.max(1, e.timeStamp - zug.t); zug.v = .6 * zug.v + .4 * (-(e.clientX - zug.lx) / w / dt * 1000); zug.lx = e.clientX; zug.t = e.timeStamp; pos = zug.p - (e.clientX - zug.x) / w; };
  el.onpointerup = el.onpointercancel = () => { if (!zug) return; v = Math.max(-7, Math.min(7, zug.v)); const s0 = Math.round(zug.p); ziel = Math.max(s0 - 1, Math.min(s0 + 1, Math.round(pos + v * .22))); zug = null; ruhe = performance.now() + 5000; };
  mal(); kRaf = requestAnimationFrame(tick);
}
