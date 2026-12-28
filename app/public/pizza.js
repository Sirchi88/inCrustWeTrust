// Pizza zeichnen: Verteilung der Zutaten, Vorschau, Kreisel und Pfeile
export const calm = matchMedia('(prefers-reduced-motion:reduce)').matches;
export const esc = t => String(t ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
// Bild: [Anzahl Stücke, Breite eines Stücks bei Pizza = 400]
const STUECK = { kaese: [8, 80], schinken: [5, 88], thunfisch: [6, 62], salami: [7, 84], scharf: [7, 84], pilze: [6, 72], zwiebeln: [6, 64], oliven: [9, 38], rucola: [7, 46], parmesan: [7, 50], basilikum: [5, 56], paprika: [6, 44], peperoni: [5, 44], spinat: [6, 58], knoblauch: [8, 42], gorgonzola: [7, 54], knobioel: [6, 64], chilioel: [6, 64], pesto: [6, 64] };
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
// Eigene Schrift je Zutat (im Admin-Bereich einstellbar), Größen gleichen die Schriftarten optisch an
export const STIL = { name: { s: 'archivo', f: true, u: false, c: '' }, spruch: { s: 'caveat', f: true, u: false, c: '' } };
const FAM = { archivo: 'Archivo,sans-serif', anton: 'Anton,sans-serif', caveat: 'Caveat,cursive' }, GR = { name: { archivo: 1, anton: 1.08, caveat: 1.36 }, spruch: { archivo: .74, anton: .78, caveat: 1 } };
export const stil = (z, was) => { const t = z.stil?.[was]; return t && FAM[t.s] ? ` style="font-family:${FAM[t.s]};--g:${GR[was][t.s]};font-weight:${t.f ? 700 : 400};text-decoration:${t.u ? 'underline' : 'none'};text-underline-offset:.16em${/^#[0-9a-f]{6}$/i.test(t.c) ? `;color:${t.c};opacity:1` : ''}"` : ''; };
// Spruch mit einzeln hervorgehobenen Wörtern. Gleich markierte Nachbarn werden ein Stück, damit der Strich durchläuft
export const woerter = t => String(t ?? '').trim().split(/\s+/).filter(Boolean);
export const spruch = z => { const m = new Map((z.stil?.worte || []).map(w => [w.i, w])), t = []; woerter(z.spruch).forEach((w, i) => { const s = m.get(i), k = s ? `${s.f}${s.u}${s.c}${s.s || ''}` : '', a = t.at(-1); a && a.k === k ? a.w.push(w) : t.push({ k, s, w: [w] }); });
  const grund = GR.spruch[z.stil?.spruch?.s] || 1; return t.map(({ s, w }) => { const h = esc(w.join(' ')); if (!s) return h; const css = (/^#[0-9a-f]{6}$/i.test(s.c) ? `color:${s.c};` : '') + (FAM[s.s] ? `font-family:${FAM[s.s]};font-size:${(GR.spruch[s.s] / grund).toFixed(3)}em` : ''); return `<span class="wo${s.f ? ' wo-f' : ''}${s.u ? ' wo-u' : ''}"${css ? ` style="${css}"` : ''}>${h}</span>`; }).join(' '); };
export const pizzaHtml = (p, karte) => `<div class="pz sh"><img class="rw" alt="" src="${datei('img/teig.webp')}"><div class="top">${karte.filter(z => !z.fix).map(z => `<div data-k="${esc(z.id)}">${p.ids.includes(z.id) ? p.pos[z.id].map((q, i) => stueck(z, q, i, false)).join('') : ''}</div>`).join('')}</div></div>`;

/* Flaschen: Glas, kalte Perlen und Hof-Etikett werden einmal zu einem fertigen Bild zusammengesetzt */
const regal = new Map(), schl = g => [g.bild, g.kurz, g.name, g.farbe].join('|');
export const flasche = g => regal.get(schl(g)) || bildUrl(g.bild);
const perle = (c, x, y, r) => {
  c.save(); c.beginPath(); c.ellipse(x, y, r, r * 1.18, 0, 0, 7); c.shadowColor = 'rgba(0,0,0,.5)'; c.shadowBlur = r * .7; c.shadowOffsetY = r * .4; let f = c.createLinearGradient(x, y - r, x, y + r * 1.2); f.addColorStop(0, 'rgba(70,90,100,.42)'); f.addColorStop(.5, 'rgba(210,228,236,.3)'); f.addColorStop(1, 'rgba(255,255,255,.78)'); c.fillStyle = f; c.fill(); c.restore();
  c.fillStyle = 'rgba(255,255,255,.95)'; c.beginPath(); c.ellipse(x - r * .34, y - r * .48, r * .24, r * .3, .5, 0, 7); c.fill(); };
async function fuelle(g) {
  const k = schl(g); if (g.nach || !g.bild || regal.has(k)) return; const lg = getComputedStyle(document.documentElement).getPropertyValue('--lg').match(/url\(["']?(.*?)["']?\)/)?.[1], [b, logo] = await Promise.all([lade(bildUrl(g.bild)), lg && lade(lg), document.fonts?.load('40px Anton').catch(() => { })]); if (!b) return;
  const H = 780, W = Math.round(H * b.width / b.height), c = Object.assign(document.createElement('canvas'), { width: W, height: H }), x = c.getContext('2d'), form = Object.assign(document.createElement('canvas'), { width: W, height: H }), fx = form.getContext('2d'), r = wuerfel(17 + [...k].reduce((a, z) => (a * 31 + z.charCodeAt(0)) % 99991, 7)); for (let i = 0; i < 16; i++) fx.drawImage(b, 0, 0, W, H); // Umriss: auch klares Glas wird deckend
  // Beschlag, dann Perlen in vielen Größen, ein paar laufen herunter
  const n = x.createLinearGradient(0, H * .12, 0, H); n.addColorStop(0, 'rgba(225,242,250,0)'); n.addColorStop(.35, 'rgba(225,242,250,.13)'); n.addColorStop(1, 'rgba(225,242,250,.2)'); x.fillStyle = n; x.fillRect(0, H * .12, W, H);
  for (let i = 0; i < 260; i++) { x.fillStyle = `rgba(255,255,255,${.2 + r() * .35})`; x.beginPath(); x.arc(r() * W, H * (.13 + r() * .86), .6 + r() * 1.1, 0, 7); x.fill(); }
  for (let i = 0; i < 95; i++) perle(x, r() * W, H * (.13 + r() * .85), 1.8 + r() ** 2.6 * 7);
  for (let i = 0; i < 4; i++) { const X = W * (.12 + r() * .76), Y = H * (.2 + r() * .22), l = 34 + r() * 60, f = x.createLinearGradient(0, Y, 0, Y + l); f.addColorStop(0, 'rgba(255,255,255,0)'); f.addColorStop(1, 'rgba(255,255,255,.4)'); x.strokeStyle = f; x.lineWidth = 3.4; x.lineCap = 'round'; x.beginPath(); x.moveTo(X, Y); x.quadraticCurveTo(X + 2, Y + l / 2, X, Y + l); x.stroke(); perle(x, X, Y + l, 4.6); }
  // Etikett
  const y0 = H * .55, h = H * .325, farbe = g.farbe || '#b3231a', t = (g.kurz || g.name).toUpperCase(); x.fillStyle = 'rgba(0,0,0,.28)'; x.fillRect(0, y0 + 5, W, h); x.fillStyle = '#fff6e2'; x.fillRect(0, y0, W, h); x.fillStyle = farbe; x.fillRect(0, y0, W, h * .05); x.fillRect(0, y0 + h * .95, W, h * .05);
  if (logo) { const lh = h * .47, lw = lh * logo.width / logo.height, m = Object.assign(document.createElement('canvas'), { width: Math.ceil(lw), height: Math.ceil(lh) }), q = m.getContext('2d'); q.imageSmoothingQuality = 'high'; q.drawImage(logo, 0, 0, lw, lh); q.globalCompositeOperation = 'source-in'; q.fillStyle = '#2a1a12'; q.fillRect(0, 0, lw + 1, lh + 1); x.drawImage(m, (W - lw) / 2, y0 + h * .1); }
  let s = 62; x.textAlign = 'center'; x.textBaseline = 'middle'; x.font = `${s}px Anton, sans-serif`; s = Math.min(s, s * W * .84 / x.measureText(t).width); x.font = `${s}px Anton, sans-serif`; x.fillStyle = farbe; x.fillText(t, W / 2, y0 + h * .76);
  const v = x.createLinearGradient(0, 0, W, 0); for (const [p, f] of [[0, 'rgba(0,0,0,.5)'], [.2, 'rgba(0,0,0,.04)'], [.32, 'rgba(255,255,255,.4)'], [.48, 'rgba(255,255,255,0)'], [.76, 'rgba(0,0,0,.03)'], [1, 'rgba(0,0,0,.45)']]) v.addColorStop(p, f); x.fillStyle = v; x.fillRect(0, y0, W, h);
  for (let i = 0; i < 9; i++) perle(x, r() * W, y0 + h * (.06 + r() * .5), 1.8 + r() * 3.4);
  x.globalCompositeOperation = 'destination-in'; x.drawImage(form, 0, 0); x.globalCompositeOperation = 'destination-over'; x.drawImage(b, 0, 0, W, H);
  const blob = await new Promise(ok => c.toBlob(ok, 'image/png')); if (blob) regal.set(k, URL.createObjectURL(blob));
}
// Schon gezeigte Flaschen tauschen sich aus, sobald sie fertig sind
export const abfuellen = l => Promise.all(l.map(g => fuelle(g).then(() => document.querySelectorAll(`img[data-fl="${CSS.escape(g.id)}"]`).forEach(i => { if (i.src !== flasche(g)) i.src = flasche(g); })).catch(f => console.warn(f))));

const lager = new Map();
export const lade = u => { if (!lager.has(u)) lager.set(u, new Promise(ok => { const i = new Image(); i.onload = () => ok(i); i.onerror = () => { lager.delete(u); ok(null); }; i.src = u; })); return lager.get(u); };
// Fertige Pizza als Zeichenfläche: schnell genug für die ganze Wall of Pizza
export async function male(c, p, karte, b = true, nur = false) {
  const g = c.getContext('2d'), n = c.width, f = n / 400, teig = nur ? null : await lade(datei(b ? 'img/teigb.webp' : 'img/teig.webp')), alle = [];
  for (const z of karte) if (p.ids.includes(z.id)) for (const [i, q] of p.pos[z.id].entries()) alle.push([z, q, lade(bildUrl(z.bild, i, b))]);
  const im = await Promise.all(alle.map(a => a[2])); g.clearRect(0, 0, n, n); if (teig) g.drawImage(teig, 0, 0, n, n);
  alle.forEach(([z, q], i) => { const e = im[i]; if (!e) return; const w = mass(z)[1] * f, h = w * e.height / e.width; g.save(); g.translate(q[0] * f, q[1] * f); g.rotate(q[2] * Math.PI / 180); g.drawImage(e, -w / 2, -h / 2, w, h); g.restore(); }); return c;
}
// roh: vor dem Bestellen, gebacken erst nach dem Ofen
export const flaeche = (ids, saat = 1, px = 260, roh = false) => `<canvas class="fl" width="${px}" height="${px}" data-ids="${esc(JSON.stringify(ids))}" data-saat="${saat}"${roh ? ' data-roh="1"' : ''}></canvas>`;
export function maleAlle(el, karte) {
  const io = new IntersectionObserver(l => l.forEach(e => { if (e.isIntersecting) { io.unobserve(e.target); male(e.target, neuePizza(JSON.parse(e.target.dataset.ids), karte, +e.target.dataset.saat), karte, !e.target.dataset.roh); } }), { rootMargin: '200px' });
  el.querySelectorAll('canvas.fl').forEach(c => io.observe(c));
}

/* Pfeile: jede Zutat behält ihren Platz links/rechts, der Pfeil zielt auf ein sichtbares Stück */
// Reihen: erst die Ecken, dort ist neben der runden Pizza am meisten Platz
const ROW = [0, 0, 3, 3, 1, 1, 2, 2];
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
    l.className = `lb ${q ? 'R' : 'L'} ${k === frisch ? 'new' : ''}`; l.dataset.weg = k; l.textContent = nm; l.setAttribute('aria-label', karte.find(z => z.id === k).muss ? nm : nm + ' entfernen'); l.style.top = ly + 'px'; const luft = Math.max(8, ox - 150); l.style[q ? 'right' : 'left'] = luft + 'px'; pl.append(l);
    // Langer Name neben großer Pizza: erst auf zwei Zeilen, dann etwas kleiner
    const dy = ly - H / 2, platz = W / 2 - Math.sqrt(Math.max(0, P * P / 4 - dy * dy)) * .94 - luft + P * .03;
    if (l.offsetWidth > platz) { const br = [...nm.matchAll(/[ -]/g)].map(m => m.index + 1).sort((a, b) => Math.abs(a - nm.length / 2) - Math.abs(b - nm.length / 2))[0]; if (br) l.textContent = nm.slice(0, br).trimEnd() + '\n' + nm.slice(br); if (l.offsetWidth > platz) l.style.fontSize = Math.max(15, 21 * platz / l.offsetWidth) + 'px'; }
    const lw = luft + l.offsetWidth + 4; an[k] = { x0: q ? W - lw : lw, ly, row };
  }
  const kurve = (k, [tx, ty]) => { const { x0, ly, row } = an[k], b = (row < 2 ? -1 : 1) * P * (row % 3 ? .13 : .04), dx = tx - x0, c1 = [x0 + dx * .35, ly + b], c2 = [tx - dx * .12, ty + b * 1.15]; let vx = tx - c2[0], vy = ty - c2[1]; const v = Math.hypot(vx, vy) || 1; vx /= v; vy /= v; const e = [tx - vx * P * .02, ty - vy * P * .02];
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
  const tick = t => { if (!el.isConnected) return; const dt = Math.min(.04, (t - (letzt || t)) / 1000); letzt = t; if (document.documentElement.classList.contains('splash')) ruhe = t + 3000; if (!zug) { if (!calm && t > ruhe) { ziel++; ruhe = t + 3000; } v += ((ziel - pos) * 58 - v * 11.5) * dt; pos += v * dt; if (Math.abs(ziel - pos) + Math.abs(v) < .0006) { pos = ziel; v = 0; } } mal(); kRaf = requestAnimationFrame(tick); };
  el.onpointerdown = e => { zug = { x: e.clientX, p: pos, t: e.timeStamp, lx: e.clientX, v: 0 }; try { el.setPointerCapture(e.pointerId); } catch { } };
  el.onpointermove = e => { if (!zug) return; const w = Math.min(el.clientWidth, el.clientHeight * 1.4) * .66, dt = Math.max(1, e.timeStamp - zug.t); zug.v = .6 * zug.v + .4 * (-(e.clientX - zug.lx) / w / dt * 1000); zug.lx = e.clientX; zug.t = e.timeStamp; pos = zug.p - (e.clientX - zug.x) / w; };
  el.onpointerup = el.onpointercancel = () => { if (!zug) return; v = Math.max(-7, Math.min(7, zug.v)); const s0 = Math.round(zug.p); ziel = Math.max(s0 - 1, Math.min(s0 + 1, Math.round(pos + v * .22))); zug = null; ruhe = performance.now() + 5000; };
  mal(); kRaf = requestAnimationFrame(tick);
}
