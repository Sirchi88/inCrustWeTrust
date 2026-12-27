// Ofen-Szene in echtem 3D (WebGL): Pizza auf dem Schieber rein, backen, fertig wieder raus. Rund 4 Sekunden, davon 2 im Ofen.
import { male, lade, calm, datei } from './pizza.js';
const VS = `#version 300 es
precision highp float;in vec4 a;/* Radius, Winkel, Rand roh, Rand gebacken */
uniform mat3 lage;/* x: sin/cos Neigung, Größe | y: Ort X,Y,Tiefe | z: Drehung, Backgrad, Art */
uniform vec4 bild;/* Ax,Bx,Ay,By */uniform sampler2D hoch;out vec2 ur,ub,uq;out vec3 nn,pp;
float rand(float r){float m=lage[2].y,t=clamp((r-.70)/.30,0.,1.);return mix(.075,.125,m)*pow(max(0.,sin(3.14159*pow(t,.82))),.7)+.022*(1.-smoothstep(.9,1.,r));}
vec3 ort(float r,float w){float R=mix(a.z,a.w,lage[2].y);vec2 q=vec2(cos(w),sin(w))*r;float h=rand(r)+textureLod(hoch,q*a.w*.5+.5,1.).a*.045*(1.-smoothstep(.72,.8,r));float c=w+lage[2].x;return vec3(cos(c)*r*R,h,sin(c)*r*R);}
void main(){vec3 p,n=vec3(0,1,0);if(lage[2].z<.5){p=ort(a.x,a.y);vec3 dr=ort(a.x+.012,a.y)-ort(max(a.x-.012,0.),a.y),dw=ort(max(a.x,.02),a.y+.03)-ort(max(a.x,.02),a.y-.03);n=normalize(cross(dw,dr));if(n.y<0.)n=-n;vec2 q=vec2(cos(a.y),sin(a.y))*a.x;ur=q*a.z*.5+.5;ub=q*a.w*.5+.5;}
else{p=vec3(a.x,lage[2].z>1.5?-.03:-.012,a.y);}uq=a.zw;
float s=lage[0].x,c=lage[0].y,g=lage[0].z;vec3 w=vec3(p.x*g,g*(p.y*c-p.z*s),g*(p.y*s+p.z*c));nn=vec3(n.x,n.y*c-n.z*s,n.y*s+n.z*c);w.x+=lage[1].x;w.y+=lage[1].y;float d=lage[1].z-w.z;pp=vec3(w.xy,d);
gl_Position=vec4(bild.x*d+bild.y*w.x,bild.z*d+bild.w*w.y,.999*d-.2,d);}`;
const FS = `#version 300 es
precision highp float;in vec2 ur,ub,uq;in vec3 nn,pp;uniform mat3 lage;uniform sampler2D roh,back,schieber;uniform vec4 licht;/* Glut, Deckkraft, Flackern, Frontal */out vec4 o;
void main(){float art=lage[2].z,m=lage[2].y;if(art>1.5){float r=length(uq*2.-1.);o=vec4(.06,.02,.0,1.)*(1.-smoothstep(.45,1.,r))*.62*licht.y;return;}
vec4 t;vec3 n=normalize(nn);if(art>.5){t=texture(schieber,uq);n=normalize(vec3(0,.96,.25));}else{vec4 A=texture(roh,ur),B=texture(back,ub);float lokal=clamp(m*1.5-.5*(1.-smoothstep(.55,1.,length(ub*2.-1.))),0.,1.);t=mix(A,B,lokal);}
if(t.a<.02)discard;vec3 c=t.rgb/max(t.a,.001);c=pow(c,vec3(2.2));
vec3 v=normalize(vec3(-pp.x,-pp.y,pp.z));vec3 l1=normalize(vec3(-.35,.9,.45)),l2=normalize(vec3(.1,.55,-.85));
float d1=max(dot(n,l1),0.),d2=max(dot(n,l2)*.7+.3,0.);vec3 h=normalize(l1+v);float sp=pow(max(dot(n,h),0.),art>.5?18.:38.)*(art>.5?.35:.16);
vec3 aussen=c*(vec3(.46,.43,.42)+vec3(.82,.77,.68)*d1)+sp*vec3(1.,.9,.75);
vec3 innen=c*(vec3(.40,.22,.13)+vec3(1.7,.72,.24)*d2*licht.z+vec3(.42,.30,.22)*d1)+vec3(1.,.5,.15)*pow(max(dot(n,normalize(l2+v)),0.),16.)*.4;
vec3 f=mix(aussen,innen,licht.x);f=mix(f,c*(.9+.13*n.z)+sp*.5,licht.w);o=vec4(pow(f,vec3(1./2.2)),1.)*t.a*licht.y;}`;
const klemm = (t, a, b) => Math.min(1, Math.max(0, (t - a) / (b - a))), weich = t => t * t * (3 - 2 * t), raus = t => 1 - (1 - t) ** 3, mix = (a, b, t) => a + (b - a) * t;
const umriss = c => { const n = c.width, d = c.getContext('2d', { willReadFrequently: true }).getImageData(0, 0, n, n).data, R = []; for (let i = 0; i < 160; i++) { const w = i / 160 * 6.28318; let r = n / 2 - 1; while (r > n * .3 && d[(((n / 2 + Math.sin(w) * r) | 0) * n + ((n / 2 + Math.cos(w) * r) | 0)) * 4 + 3] < 130) r--; R.push(r / (n / 2) - .006); } return R; };

export async function backen(pizza, karte, flaschen = []) {
  if (calm) return; const o = document.createElement('div'); o.className = 'ofen'; o.setAttribute('role', 'img'); o.setAttribute('aria-label', 'Deine Pizza wird gebacken');
  o.innerHTML = `<img class="foto" alt="" src="${datei('img/ofen.jpg')}"><video muted playsinline loop preload="auto"><source src="${datei('img/feuer.mp4')}" type="video/mp4"><source src="${datei('img/feuer.webm')}" type="video/webm"></video><div class="glut"></div><div class="fin"><p>Bestellung<br>fertig</p></div><canvas class="gl"></canvas><canvas class="fu"></canvas>`;
  const q = s => o.querySelector(s), gc = q('.gl'), g = gc.getContext('webgl2', { alpha: true, premultipliedAlpha: true, antialias: true }); if (!g) return;
  const neu = () => Object.assign(document.createElement('canvas'), { width: 1024, height: 1024 }), [roh, back, top, blech] = await Promise.all([male(neu(), pizza, karte, false), male(neu(), pizza, karte, true), male(Object.assign(document.createElement('canvas'), { width: 256, height: 256 }), pizza, karte, true, true), lade(datei('img/schieber.webp')), lade(datei('img/ofen.jpg'))]), fl = (await Promise.all(flaschen.map(lade))).filter(Boolean);
  let p; try {
    const s = (t, c) => { const x = g.createShader(t); g.shaderSource(x, c); g.compileShader(x); if (!g.getShaderParameter(x, g.COMPILE_STATUS)) throw Error(g.getShaderInfoLog(x)); return x; };
    p = g.createProgram(); g.attachShader(p, s(g.VERTEX_SHADER, VS)); g.attachShader(p, s(g.FRAGMENT_SHADER, FS)); g.linkProgram(p); if (!g.getProgramParameter(p, g.LINK_STATUS)) throw Error(g.getProgramInfoLog(p)); g.useProgram(p);
  } catch (e) { console.warn(e); return; }
  // Netz: Kreis aus Ringen, außen folgt er dem echten Teigrand
  const RI = 76, SE = 160, ra = umriss(roh), rb = umriss(back), vt = [], ix = [];
  for (let r = 0; r <= RI; r++) for (let w = 0; w <= SE; w++) { vt.push(r / RI, w / SE * 6.28318, ra[w % SE], rb[w % SE]); if (r && w) { const i = r * (SE + 1) + w; ix.push(i - SE - 2, i - 1, i, i - SE - 2, i, i - SE - 1); } }
  const nM = ix.length, basis = vt.length / 4, viereck = (x0, x1, z0, z1, v1 = 1) => { const b = vt.length / 4; vt.push(x0, z0, 0, 0, x1, z0, 1, 0, x1, z1, 1, v1, x0, z1, 0, v1); ix.push(b, b + 1, b + 2, b, b + 2, b + 3); };
  const B = 1.05, lang = blech ? blech.height / blech.width : 1; viereck(-B, B, -B, -B + 2 * B * lang); viereck(-1.22, 1.22, -1.2, 1.3);
  g.bindBuffer(g.ARRAY_BUFFER, g.createBuffer()); g.bufferData(g.ARRAY_BUFFER, new Float32Array(vt), g.STATIC_DRAW); g.bindBuffer(g.ELEMENT_ARRAY_BUFFER, g.createBuffer()); g.bufferData(g.ELEMENT_ARRAY_BUFFER, new Uint16Array(ix), g.STATIC_DRAW); const al = g.getAttribLocation(p, 'a'); g.enableVertexAttribArray(al); g.vertexAttribPointer(al, 4, g.FLOAT, false, 0, 0);
  const U = n => g.getUniformLocation(p, n), u = { lage: U('lage'), bild: U('bild'), licht: U('licht') }; g.pixelStorei(g.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true);
  [['roh', roh], ['back', back], ['schieber', blech || top], ['hoch', top]].forEach(([n, c], i) => { g.activeTexture(g.TEXTURE0 + i); g.bindTexture(g.TEXTURE_2D, g.createTexture()); g.texImage2D(g.TEXTURE_2D, 0, g.RGBA, g.RGBA, g.UNSIGNED_BYTE, c); g.generateMipmap(g.TEXTURE_2D); g.texParameteri(g.TEXTURE_2D, g.TEXTURE_MIN_FILTER, g.LINEAR_MIPMAP_LINEAR); g.texParameteri(g.TEXTURE_2D, g.TEXTURE_WRAP_S, g.CLAMP_TO_EDGE); g.texParameteri(g.TEXTURE_2D, g.TEXTURE_WRAP_T, g.CLAMP_TO_EDGE); g.uniform1i(U(n), i); });
  const ani = g.getExtension('EXT_texture_filter_anisotropic'); if (ani) for (let i = 0; i < 3; i++) { g.activeTexture(g.TEXTURE0 + i); g.texParameterf(g.TEXTURE_2D, ani.TEXTURE_MAX_ANISOTROPY_EXT, 8); }
  g.enable(g.BLEND); g.blendFunc(g.ONE, g.ONE_MINUS_SRC_ALPHA);

  document.body.append(o); document.body.classList.add('fest'); const W = o.clientWidth, H = o.clientHeight, dp = Math.min(devicePixelRatio || 1, 2); for (const c of [gc, q('.fu')]) { c.width = W * dp; c.height = H * dp; } g.viewport(0, 0, gc.width, gc.height);
  const v = q('video'); v.muted = true; v.play().catch(() => v.remove()); const foto = q('.foto'), glut = q('.glut'), fin = q('.fin'), fx = q('.fu').getContext('2d'); fx.scale(dp, dp);
  // Kamera passend zum Ofenfoto (900 × 1600): Fluchtpunkt, Brennweite, Steinhöhe
  const F = 1336, HOR = 852, CX = 450, CY = 1085, STEIN = -.56, TIEF = 3.04, TX = W / 2, TY = H * .5, K0 = Math.max(W / 900, H * .5 / 515) * 1.02, G = .365;
  const funken = Array.from({ length: 60 }, () => ({ x: Math.random(), y: Math.random(), s: .35 + Math.random() * .9, w: Math.random() * 6, g: .8 + Math.random() * 1.6 }));
  const mitte = H * (fl.length ? .5 : .53), endD = fl.length ? Math.min(W * .76, H * .47) : Math.min(W * .9, H * .56), t0 = performance.now(); let schluss, vorbei = false; const ende = new Promise(ok => schluss = ok);
  // Getränke: zwei große Flaschen neben der Pizza, weitere kleiner davor
  const dazu = fl.map((b, i) => { const e = b.cloneNode(), r = b.naturalWidth / b.naturalHeight, gross = i < 2, h = Math.min(H * (gross ? .44 : .23), (r > 1 ? (gross ? Math.min(W * .36, H * .3) : Math.min(W * .22, H * .2)) : gross ? W * .27 : W * .16) / r), w = h * r, s = i ? -1 : 1, n = fl.length - 2; e.className = 'flasche'; e.alt = '';
    const x = gross ? Math.min(W / 2 - w / 2 - 6, endD * .5 + w * .12) * s : (i - 2 - (n - 1) / 2) * W * .16; e.style.cssText = `width:${w}px;height:${h}px;left:${W / 2 + x - w / 2}px;top:${H * .95 - h}px`; o.insertBefore(e, q('.fu')); return { e, s: gross ? s : 0, i }; });
  // Im Ofen läuft die Szene langsamer, damit man dem Rand beim Aufgehen zusehen kann
  const L0 = 1.02, L1 = 1.62, LANG = 1.75, szene = z => z < L0 ? z : z < L0 + LANG ? L0 + (z - L0) / LANG * (L1 - L0) : z - LANG + L1 - L0;
  const bild = jetzt => {
    if (vorbei) return; const T = (window.hofZeit ?? (jetzt - t0) / 1000), t = szene(T), K = K0 * mix(1, 1.42, weich(klemm(t, .15, 1.45))), px = x => (x - CX) * K + TX, py = y => (y - CY) * K + TY;
    const rein = weich(klemm(t, 0, .78)), weg = weich(klemm(t, .72, 1.02)), hitze = klemm(t, .8, 1.05) * (1 - klemm(t, 1.68, 1.95)), gar = weich(klemm(t, .92, 1.66)), out = weich(klemm(t, 1.62, 2.24)), drin = klemm(t, .5, .85) * (1 - klemm(t, 1.66, 1.95));
    foto.style.transform = `translate(${px(0)}px,${py(0)}px) scale(${K})`; const oe = [px(168), py(955), 565 * K, 205 * K];
    for (const e of [v, glut]) e.style.cssText = `left:${oe[0]}px;top:${oe[1]}px;width:${oe[2]}px;height:${oe[3]}px;opacity:${hitze}`; o.style.setProperty('--hz', hitze * (.9 + .1 * Math.sin(T * 31)));
    // Weg der Pizza: vom Betrachter in den Ofen, gebacken wieder heraus und aufgerichtet
    const endT = F * K * 2 * G * .97 / endD; let d = mix(1.12, TIEF, rein), a = mix(.62, 0, raus(klemm(t, 0, .7))), y = mix(-.66, STEIN + .028 * (1 - weg), rein); if (out) { d = 1 / mix(1 / TIEF, 1 / endT, out); a = mix(0, Math.PI / 2, weich(klemm(t, 1.72, 2.26))); }
    let sy = py(HOR) - F * K * y / d; if (out) { sy = mix(sy, mitte, out) - Math.sin(out * Math.PI) * H * .05; y = (py(HOR) - sy) * d / (F * K); }
    const nach = klemm(t, 2.2, 2.5), fed = out === 1 ? 1 + .05 * Math.sin(nach * 9) * (1 - nach) ** 2 * (nach > 0) : 1;
    const Ax = px(CX) / W * 2 - 1, By = F * K / H * 2, Ay = 1 - py(HOR) / H * 2, Bx = F * K / W * 2, dreh = -.5 + gar * .55 + out * .35;
    const mal = (art, von, n, tiefe, hoehe, neig, alpha, gr = G * fed, spin = 0) => { g.uniformMatrix3fv(u.lage, false, [Math.sin(neig), Math.cos(neig), gr, 0, hoehe, tiefe, spin, gar, art]); g.uniform4f(u.licht, art === 1 ? drin * (1 - weg) : drin, alpha, .88 + .12 * Math.sin(T * 29) * Math.sin(T * 13), weich(klemm(t, 1.95, 2.3))); g.drawElements(g.TRIANGLES, n, g.UNSIGNED_SHORT, von * 2); };
    g.uniform4f(u.bild, Ax, Bx, Ay, By); g.clearColor(0, 0, 0, 0); g.clear(g.COLOR_BUFFER_BIT | g.DEPTH_BUFFER_BIT); g.disable(g.DEPTH_TEST);
    if (rein > .8 && out < .2) mal(2, nM + 6, 6, TIEF, STEIN + .012, 0, klemm(rein, .8, 1) * (1 - out * 5));
    if (weg < 1) mal(1, nM, 6, d - weg * 2.6, y - .004, a, 1 - klemm(weg, .75, 1));
    g.enable(g.DEPTH_TEST); mal(0, 0, nM, d, y, a, 1, G * fed, dreh);
    // Funken und Dampf
    fx.clearRect(0, 0, W, H); if (hitze > 0) { fx.globalCompositeOperation = 'lighter'; fx.lineCap = 'round'; for (const f of funken) { const h = (f.y + T * f.s) % 1, X = oe[0] + oe[2] * (f.x + .04 * Math.sin(T * 5 + f.w)), Y = oe[1] + oe[3] * (.92 - h * 1.6); fx.strokeStyle = `rgba(255,${150 + f.w * 14 | 0},70,${hitze * (1 - h)})`; fx.lineWidth = f.g; fx.beginPath(); fx.moveTo(X, Y); fx.lineTo(X + Math.sin(T * 6 + f.w) * 2, Y + 4 + f.s * 7); fx.stroke(); } }
    if (t > 2.1) { fx.globalCompositeOperation = 'source-over'; for (let i = 0; i < 6; i++) { const h = (i / 6 + t * .55) % 1, X = W / 2 + (i - 2.5) * endD * .13 + Math.sin(t * 2 + i) * 9, Y = mitte - h * endD * .55, r = endD * (.08 + h * .16), z = fx.createRadialGradient(X, Y, 0, X, Y, r); z.addColorStop(0, `rgba(255,255,255,${.3 * Math.sin(h * Math.PI) * klemm(t, 2.1, 2.4)})`); z.addColorStop(1, 'rgba(255,255,255,0)'); fx.fillStyle = z; fx.fillRect(X - r, Y - r, 2 * r, 2 * r); } }
    const kreis = weich(klemm(t, 1.74, 2.14)); fin.style.clipPath = `circle(${kreis * 150}% at 50% 56%)`; fin.firstChild.style.transform = `scale(${mix(.6, 1, raus(klemm(t, 2.02, 2.3)))})`; fin.firstChild.style.opacity = klemm(t, 2.0, 2.15);
    for (const { e, s, i } of dazu) { const r = raus(klemm(t, 2.02 + i * .09, 2.42 + i * .09)); e.style.opacity = klemm(r, 0, .4); e.style.transform = `translate(${s * W * .3 * (1 - r)}px,${s ? 0 : H * .2 * (1 - r)}px) rotate(${s * (4 + 14 * (1 - r))}deg)`; }
    if (t > (dazu.length ? 3.3 : 2.95) && window.hofZeit === undefined) return schluss(); requestAnimationFrame(bild);
  };
  requestAnimationFrame(bild); o.onclick = () => schluss(); if (window.hofZeit === undefined) setTimeout(schluss, 8000); await ende; vorbei = true; document.body.classList.remove('fest');
  return () => { o.classList.add('weg'); setTimeout(() => { g.getExtension('WEBGL_lose_context')?.loseContext(); o.remove(); }, 350); };
}
