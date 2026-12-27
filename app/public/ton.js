// Ton zum Start. Handys erlauben ihn meist erst nach einem Antippen: dann bleibt es einfach still und es kommt auch nichts verspätet
const hol = p => window.hofBytes ? Promise.resolve(window.hofBytes(p)) : fetch(p).then(r => r.ok ? r.arrayBuffer() : Promise.reject(Error(r.status)));
export function startTon() {
  const AC = window.AudioContext || window.webkitAudioContext, da = {}; let ac, laut, geladen = false, aus = false, still = false; if (!AC) return { spiel() { }, stopp() { } };
  try { ac = new AC(); try { if (navigator.audioSession) navigator.audioSession.type = 'ambient'; } catch { } laut = ac.createGain(); laut.connect(ac.destination); } catch { return { spiel() { }, stopp() { } }; }
  const lade = () => { if (geladen || aus || ac.state !== 'running') return; geladen = true; for (const n of ['satz', 'pizza']) hol(`ton/${n}.mp3`).then(b => new Promise((ok, nein) => ac.decodeAudioData(b, ok, nein))).then(p => { da[n] = p; }).catch(() => { }); };
  ac.onstatechange = lade; lade();
  const zu = () => { if (!aus) { aus = true; ac.close().catch(() => { }); } };
  return {
    spiel(n) { if (aus || still || ac.state !== 'running' || !da[n] || document.hidden) return; const q = ac.createBufferSource(); q.buffer = da[n]; q.connect(laut); q.start(); if (n === 'pizza') q.onended = zu; },
    // sofort: beim Überspringen kurz ausblenden. Sonst darf der letzte Klang noch ausklingen
    stopp(sofort) { if (aus || still) return; still = true; if (sofort || ac.state !== 'running') { laut.gain.setTargetAtTime(0, ac.currentTime, .03); setTimeout(zu, 200); } else setTimeout(zu, 3000); },
  };
}
