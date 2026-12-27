// Start: Logo → Schriftzug → Mini-Pizza hüpft runter, springt hoch, öffnet die Seite und liegt dann im Pizza-Kreisel
import { calm, datei } from './pizza.js';
import { startTon } from './ton.js';
const HOCH = 'cubic-bezier(.12,.62,.3,1)', FEDER = 'cubic-bezier(.3,1.6,.5,1)', html = document.documentElement;
// bereit: Versprechen, das erfüllt ist, sobald die Startseite steht. danach: läuft, wenn alles sichtbar ist
export async function splash(bereit, danach, farbe) {
  const s = document.getElementById('splash'), app = document.getElementById('app'), A = [], wecker = new Set(); let schnell = false, fertig = false, ton;
  const weg = () => { if (fertig) return; fertig = true; html.classList.remove('splash', 'auf'); s?.remove(); A.forEach(a => a.cancel()); ton?.stopp(schnell); danach(); };
  if (!s || calm) { try { await bereit; } finally { weg(); } return; }
  ton = startTon(); // Logo bleibt still, Ton gibt es zum Schriftzug und zur Pizza
  const an = (e, f, o) => { const a = e.animate(f, { fill: 'both', ...o }); A.push(a); if (schnell) a.finish(); return a; };
  // Eigene Uhr statt animation.finished: Safari meldet das Ende nicht zuverlässig
  const nach = ms => new Promise(ok => { if (schnell) return ok(); const f = () => { clearTimeout(t); wecker.delete(f); ok(); }, t = setTimeout(f, ms); wecker.add(f); });
  s.onpointerdown = () => { schnell = true; ton.stopp(true); A.forEach(a => a.finish()); [...wecker].forEach(f => f()); }; // Antippen überspringt
  const lg = s.querySelector('.logo'), w = s.querySelector('b');
  an(lg, [{ transform: 'none', opacity: 1 }, { transform: 'none', opacity: 1, offset: .8, easing: 'ease-in' }, { transform: 'scale(.18)', opacity: 0 }], { duration: 1200 });
  const sw = an(w, [{ clipPath: 'inset(-10% 50%)' }, { clipPath: 'inset(-10% 0%)' }], { duration: 330, delay: 1160, easing: HOCH });
  nach(1160).then(() => nach(Math.min(300, Math.max(0, 1160 - (sw.currentTime ?? 1160))))).then(() => ton.spiel('satz'));
  try { await Promise.all([bereit, nach(2240)]); } catch (f) { weg(); throw f; }
  setTimeout(weg, 5000); // Notbremse: Die Seite geht auf jeden Fall auf
  const rot = document.createElement('div'); rot.className = 'sp-rot'; document.body.append(rot); A.push({ cancel: () => rot.remove(), finish() { } }); // hält das Rot hinter dem Kreis, wenn sich die Seite schon umfärbt
  const span = app.querySelector('#rad span'); if (!span) return weg();
  span.style.visibility = 'hidden'; const r = span.getBoundingClientRect(), g = r.width, X = r.left + g / 2, Y = r.top + g / 2, H = innerHeight, mx = innerWidth / 2 - X, my = H / 2 - Y, ty = H * .76 - Y, k = 47 / g;
  const p = document.createElement('div'); p.className = 'sp-pizza'; p.innerHTML = `<img alt="" src="${datei('img/p-salami.webp')}">`; p.style.cssText = `left:${r.left}px;top:${r.top}px;width:${g}px;height:${g}px;transform:scale(0)`; s.append(p);
  // Erst losspringen, wenn das Bild fertig ist und das Handy Luft hat
  await Promise.race([p.firstChild.decode().catch(() => { }), nach(1200)]); for (let i = 0, l = performance.now(); i < 12 && !schnell; i++) { await nach(16); const j = performance.now(), d = j - l; l = j; if (i && d < 45) break; }
  if (fertig) return;
  const t = (x, y, z, d, a = 1, b = 1) => `translate(${x}px,${y}px) scale(${z * a},${z * b}) rotate(${d}deg)`, zug = (l) => l.map(([z, tr, easing = 'linear']) => ({ offset: z / 1550, transform: tr, easing }));
  an(w, [{ clipPath: 'inset(-10% 0%)' }, { clipPath: 'inset(-10% 50%)' }], { duration: 300, easing: 'cubic-bezier(.6,0,.9,.4)' });
  an(p, zug([[0, t(mx, my, 0, -180)], [220, t(mx, my, 0, -180), FEDER], [480, t(mx, my, k, 0), 'cubic-bezier(.45,0,.85,.55)'], [780, t(mx, ty, k, 60), 'ease-out'], [855, t(mx, ty + 6, k, 60, 1.35, .62), HOCH], [1300, t(0, -g * .07, 1.07, 322), 'ease-in-out'], [1550, t(0, 0, 1, 360)]]), { duration: 1550 });
  nach(220).then(() => ton.spiel('pizza'));
  const weit = Math.hypot(innerWidth, H); an(app, [{ clipPath: `circle(0px at ${X}px ${Y}px)` }, { clipPath: `circle(${weit}px at ${X}px ${Y}px)` }], { duration: 520, delay: 920, easing: 'cubic-bezier(.5,0,.6,1)' });
  const im = app.querySelectorAll('#rad span'); [[im[1], 70], [im[3], -70]].forEach(([e, x]) => e && an(e, [{ translate: x + 'px 0' }, { translate: '0 0' }], { duration: 600, delay: 1080, easing: FEDER }));
  const l = app.querySelector('.date .logo'), b = app.querySelector('.deko'); if (l) an(l, [{ scale: .6, opacity: 0 }, { scale: 1, opacity: 1 }], { duration: 380, delay: 1200, easing: FEDER });
  if (b) an(b, [{ opacity: 0 }, { opacity: 1 }], { duration: 250, delay: 1430 });
  // Leiste des Handys über der Seite: genau dann umfärben, wenn der Kreis oben ankommt
  await nach(1130); html.classList.add('auf'); farbe(); await nach(590); span.style.visibility = ''; weg();
}
