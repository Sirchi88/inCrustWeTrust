// Ton zum Start. Handys erlauben ihn meist erst nach einem Antippen: dann bleibt es einfach still und es kommt auch nichts verspätet
const hol = p => window.hofBytes ? Promise.resolve(window.hofBytes(p)) : fetch(p).then(r => r.ok ? r.arrayBuffer() : Promise.reject(Error(r.status)));
const LEER = { erlaube() { }, spiel() { }, stopp() { } };
export function startTon() {
  const AC = window.AudioContext || window.webkitAudioContext, da = {}; let ac, geladen = false, aus = false, still = false; if (!AC) return LEER;
  try { ac = new AC(); try { if (navigator.audioSession) navigator.audioSession.type = 'ambient'; } catch { } } catch { return LEER; }
  const lade = () => { if (geladen || aus || ac.state !== 'running') return; geladen = true; for (const n of ['satz', 'pizza']) hol(`ton/${n}.mp3`).then(b => new Promise((ok, nein) => ac.decodeAudioData(b, ok, nein))).then(p => { da[n] = p; }).catch(() => { }); };
  ac.onstatechange = lade; lade();
  const zu = () => { if (!aus) { aus = true; ac.close().catch(() => { }); } };
  return {
    erlaube() { if (!still && ac.state === 'suspended') ac.resume().catch(() => { }); },
    spiel(n) { if (aus || still || ac.state !== 'running' || !da[n] || document.hidden) return; const q = ac.createBufferSource(); q.buffer = da[n]; q.connect(ac.destination); q.start(); if (n === 'pizza') q.onended = zu; },
    // Seite ist offen: nichts Neues mehr, der letzte Klang darf ausklingen
    stopp() { if (aus || still) return; still = true; setTimeout(zu, ac.state === 'running' ? 3000 : 0); },
  };
}
