// Start: Logo → Schriftzug → Mini-Pizza hüpft runter, federt hoch und landet im Pizza-Kreisel. Dabei zieht sich das Rot in das Wort PIZZA hinein:
// Es ist von Anfang an dieses Wort, nur so groß, dass das I den ganzen Bildschirm füllt
import { calm, datei } from './pizza.js';
import { startTon } from './ton.js';
const HOCH = 'cubic-bezier(.12,.62,.3,1)', FEDER = 'cubic-bezier(.3,1.6,.5,1)', html = document.documentElement;
// Buchstaben aus der Schrift Anton (2048 Einheiten je Geviert, y nach oben)
const ABC = { P: 'M78 0V1760H543Q689 1760 774 1695Q860 1630 897 1510Q934 1390 934 1224Q934 1064 903 946Q872 827 792 762Q713 697 567 697H424V0ZM424 1013H444Q542 1013 564 1068Q586 1123 586 1230Q586 1330 564 1384Q543 1439 463 1439H424Z', I: 'M62 0V1760H402V0Z', Z: 'M32 0V320L435 1436H71V1760H806V1452L396 324H789V0Z', A: 'M30 0 200 1760H797L964 0H631L606 284H394L372 0ZM419 565H579L502 1460H486Z' };
// Eine einzige Feder von 0 nach 1 (t in Sekunden, d = Dämpfung): ein Schwung ohne Halt dazwischen
const feder = (t, d, w = 9.6) => { const q = w * Math.sqrt(1 - d * d); return t <= 0 ? 0 : 1 - Math.exp(-d * w * t) * (Math.cos(q * t) + d * w / q * Math.sin(q * t)); };
const LOS = 855, ENDE = 1800, bis = (t, d, w) => feder(t, d, w) / feder((ENDE - LOS) / 1000, d, w); // landet am Ende genau auf 1
/* Malt das rote Wort über die Seite. e: 0 = alles rot, 1 = genau auf dem echten Schriftzug */
function rotesWort(big, c) {
  const W = innerWidth, H = innerHeight, dpr = Math.min(3, devicePixelRatio || 1), x = c.getContext('2d'), fs = parseFloat(getComputedStyle(big).fontSize) / 2048, tx = big.firstChild, r = document.createRange();
  const bu = [...tx.data].map((z, i) => { r.setStart(tx, i); r.setEnd(tx, i + 1); const b = r.getBoundingClientRect(); return { p: new Path2D(ABC[z.toUpperCase()]), x: b.left, y: b.top + Math.round(2409 * fs) }; });
  const I = bu[1], fx = I.x + 232 * fs, fy = I.y - 880 * fs, S = Math.max(W / (340 * fs), H / (1760 * fs)) * 1.08, zu = getComputedStyle(big).color.match(/[\d.]+/g).map(Number), von = [198, 42, 24];
  c.width = Math.round(W * dpr); c.height = Math.round(H * dpr);
  return e => {
    const s = S ** (1 - e), px = W / 2 + (fx - W / 2) * e, py = H / 2 + (fy - H / 2) * e, f = Math.max(0, Math.min(1, e));
    x.setTransform(1, 0, 0, 1, 0, 0); x.clearRect(0, 0, c.width, c.height); x.fillStyle = `rgb(${von.map((v, i) => Math.round(v + (zu[i] - v) * f))})`;
    for (const b of bu) { x.setTransform(dpr * s * fs, 0, 0, -dpr * s * fs, dpr * (px + (b.x - fx) * s), dpr * (py + (b.y - fy) * s)); x.fill(b.p); }
    return py + (I.y - 1760 * fs - fy) * s; // Oberkante des Worts
  };
}
// bereit: Versprechen, das erfüllt ist, sobald die Startseite steht. danach: läuft, wenn alles sichtbar ist
export async function splash(bereit, danach, farbe) {
  const s = document.getElementById('splash'), app = document.getElementById('app'), A = []; let fertig = false, ton;
  const weg = () => { if (fertig) return; fertig = true; html.classList.remove('splash', 'auf'); s?.remove(); A.forEach(a => a.cancel()); ton?.stopp(); danach(); };
  if (!s || calm) { try { await bereit; } finally { weg(); } return; }
  ton = startTon(); // Logo bleibt still, Ton gibt es zum Schriftzug und zur Pizza
  const an = (e, f, o) => { const a = e.animate(f, { fill: 'both', ...o }); A.push(a); return a; };
  // Eigene Uhr statt animation.finished: Safari meldet das Ende nicht zuverlässig
  const nach = ms => new Promise(ok => setTimeout(ok, ms));
  // Der Splash läuft immer ganz durch. Antippen beendet ihn nicht, erlaubt dem Handy aber den Ton
  s.onclick = () => ton.erlaube();
  const lg = s.querySelector('.logo'), w = s.querySelector('b');
  an(lg, [{ transform: 'none', opacity: 1 }, { transform: 'none', opacity: 1, offset: .8, easing: 'ease-in' }, { transform: 'scale(.18)', opacity: 0 }], { duration: 1200 });
  const sw = an(w, [{ clipPath: 'inset(-10% 50%)' }, { clipPath: 'inset(-10% 0%)' }], { duration: 330, delay: 1160, easing: HOCH });
  nach(1160).then(() => nach(Math.min(300, Math.max(0, 1160 - (sw.currentTime ?? 1160))))).then(() => ton.spiel('satz'));
  try { await Promise.all([bereit, nach(2240)]); } catch (f) { weg(); throw f; }
  setTimeout(weg, 5000); // Notbremse: Die Seite geht auf jeden Fall auf
  const span = app.querySelector('#rad span'), big = app.querySelector('.big'); if (!span || !big) return weg();
  span.style.visibility = 'hidden'; const r = span.getBoundingClientRect(), g = r.width, X = r.left + g / 2, Y = r.top + g / 2, H = innerHeight, mx = innerWidth / 2 - X, my = H / 2 - Y, ty = H * .76 - Y, k = 47 / g;
  const c = document.createElement('canvas'); c.className = 'sp-wort'; c.setAttribute('aria-hidden', 'true'); s.prepend(c); const male = rotesWort(big, c); male(0);
  big.style.visibility = 'hidden'; A.push({ cancel() { big.style.visibility = span.style.visibility = ''; } });
  const p = document.createElement('div'); p.className = 'sp-pizza'; p.innerHTML = `<img alt="" src="${datei('img/p-salami.webp')}">`; p.style.cssText = `left:${r.left}px;top:${r.top}px;width:${g}px;height:${g}px;transform:scale(0)`; s.append(p);
  // Erst losspringen, wenn das Bild fertig ist und das Handy Luft hat
  await Promise.race([p.firstChild.decode().catch(() => { }), nach(1200)]); for (let i = 0, l = performance.now(); i < 12; i++) { await nach(16); const j = performance.now(), d = j - l; l = j; if (i && d < 45) break; }
  if (fertig) return;
  const t = (x, y, z, d, a = 1, b = 1) => `translate(${x}px,${y}px) scale(${z * a},${z * b}) rotate(${d}deg)`, zug = (l) => l.map(([z, tr, easing = 'linear']) => ({ offset: z / ENDE, transform: tr, easing }));
  an(w, [{ clipPath: 'inset(-10% 0%)' }, { clipPath: 'inset(-10% 50%)' }], { duration: 300, easing: 'cubic-bezier(.6,0,.9,.4)' });
  // Nach dem Aufkommen federt sie in einem Zug bis an ihren Platz: Ort, Größe und Drehung laufen gemeinsam aus
  const sprung = Array.from({ length: 64 }, (_, i) => { const u = i / 63, z = u * (ENDE - LOS) / 1000, e = bis(z, .74), n = Math.exp(-13 * z) * Math.cos(16 * z), dr = bis(z, .92, 7.6); return [LOS + u * (ENDE - LOS), i < 63 ? t(0, (ty + 6) * (1 - e), k + (1 - k) * e, 60 + 300 * dr, 1 + .35 * n, 1 - .38 * n) : t(0, 0, 1, 360)]; });
  const pa = an(p, zug([[0, t(mx, my, 0, -180)], [220, t(mx, my, 0, -180), FEDER], [480, t(mx, my, k, 0), 'cubic-bezier(.45,0,.85,.55)'], [780, t(mx, ty, k, 60), 'ease-out'], ...sprung]), { duration: ENDE });
  nach(220).then(() => ton.spiel('pizza'));
  const im = app.querySelectorAll('#rad span'); [[im[1], 70], [im[3], -70]].forEach(([e, x]) => e && an(e, [{ translate: x + 'px 0' }, { translate: '0 0' }], { duration: 600, delay: 1020, easing: FEDER }));
  const l = app.querySelector('.date .logo'), b = app.querySelector('.deko'); if (l) an(l, [{ scale: .6, opacity: 0 }, { scale: 1, opacity: 1 }], { duration: 380, delay: 1240, easing: FEDER });
  if (b) an(b, [{ opacity: 0 }, { opacity: 1 }], { duration: 250, delay: 1540 });
  // Das Rot läuft auf der Uhr der Pizza mit. Leiste des Handys genau dann umfärben, wenn das Rot den oberen Rand verlässt
  await Promise.race([nach(ENDE + 900), new Promise(ok => { const bild = () => { if (fertig) return ok(); const z = pa.currentTime ?? 0, oben = male(z >= ENDE ? 1 : bis((z - LOS - 40) / 1000, .8)); if (oben > 0 && !html.classList.contains('auf')) { html.classList.add('auf'); farbe(); } if (z >= ENDE) return ok(); requestAnimationFrame(bild); }; requestAnimationFrame(bild); })]);
  if (!html.classList.contains('auf')) farbe(); weg();
}
