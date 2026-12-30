// Cloudflare-Hülle: nimmt Anfragen an und reicht sie an ein einziges Durable Object weiter.
// Weil dort alles nacheinander läuft, kann kein Zeitfenster doppelt vergeben werden.
import { DurableObject } from 'cloudflare:workers';
import { Hof, anschluss } from './kern.js';
import { NAME } from './mail.js';
import { b64, verschluesseln } from './post.js';

const json = (d, status = 200) => Response.json(d, { status, headers: { 'cache-control': 'no-store', 'x-content-type-options': 'nosniff' } });

export class HofSpeicher extends DurableObject {
  constructor(ctx, env) { super(ctx, env); this.hof = new Hof(ctx.storage); this.reihe = Promise.resolve(); }
  nacheinander(f) { const p = this.reihe.then(f); this.reihe = p.catch(() => {}); return p; }

  async fetch(r) {
    const u = new URL(r.url), pfad = u.pathname.replace(/^\/api\//, '');
    if (r.method === 'GET' && pfad.startsWith('bild/')) {
      const [, id, nr] = pfad.split('/'), l = await this.ctx.storage.get('bild:' + String(id).slice(0, 40)), d = l?.[(+nr || 0) % l.length];
      if (!d) return new Response('Nicht gefunden', { status: 404 });
      return new Response(Uint8Array.from(atob(d.split(',')[1]), c => c.charCodeAt(0)), { headers: { 'content-type': d.slice(5, d.indexOf(';')), 'cache-control': 'public, max-age=31536000, immutable', 'x-content-type-options': 'nosniff' } });
    }
    if (pfad === 'admin/push-schluessel') return json({ schluessel: (await this.vapid()).oeffentlich });
    if (r.method !== 'POST') return json({ fehler: 'Das kenne ich nicht.' }, 404);
    const roh = await r.text(); if (roh.length > (pfad.startsWith('admin/') ? 700000 : 20000)) return json({ fehler: 'Das ist zu groß.' }, 413);
    let k; try { k = JSON.parse(roh || '{}'); } catch { return json({ fehler: 'Das habe ich nicht verstanden.' }, 400); }
    let meldung = null, brief = null;
    const a = await this.nacheinander(() => this.hof.anfrage(pfad, k, { jetzt: Date.now(), ip: r.headers.get('cf-connecting-ip') || 'lokal', pin: this.env.ADMIN_PIN, sitzung: r.headers.get('x-sitzung'), melde: m => { meldung = m; }, post: m => { brief = m; }, seite: u.origin }));
    if (pfad === 'admin/mail-test' && brief) { const f = await this.mailen(brief); return f ? json({ fehler: f }, 502) : json({}); }
    if ((brief || pfad === 'storno' || /^admin\/(erinnerung|termin)/.test(pfad)) && a.status === 200) await this.nacheinander(async () => { await this.ctx.storage.put('seite', u.origin); await this.stellen(); });
    if (meldung) this.ctx.waitUntil(this.melden(u.origin, meldung));
    if (brief) this.ctx.waitUntil(this.mailen(brief));
    return json(a.daten, a.status);
  }

  // Wecker für die Erinnerung. Klappt das Verschicken nicht, versucht Cloudflare es von selbst noch mal
  async stellen() { const n = await this.hof.naechsterWecker(); n ? await this.ctx.storage.setAlarm(n) : await this.ctx.storage.deleteAlarm(); }
  // Übergibt die Mail an das Google-Skript. Gibt einen Fehlertext zurück oder nichts, wenn alles geklappt hat
  async mailen(m) {
    const p = await this.ctx.storage.get('mail'); let f = '';
    try {
      const r = await fetch(p.url, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ schluessel: p.schluessel, name: NAME, ...m }), signal: AbortSignal.timeout(25000) }), t = await r.text(); let d; try { d = JSON.parse(t); } catch { }
      f = d?.ok ? '' : d?.fehler ? 'Google sagt: ' + String(d.fehler).slice(0, 200) : 'Google lässt die Seite nicht rein. Prüf bei der Bereitstellung: Zugriff „Jeder“.';
    } catch { f = 'Google hat nicht geantwortet. Probier es gleich noch mal.'; }
    if (f) console.log('Mail fehlgeschlagen', f);
    await this.nacheinander(async () => { const q = await this.ctx.storage.get('mail'); if ((q.fehler || '') !== f) await this.ctx.storage.put('mail', { ...q, fehler: f }); }); return f;
  }
  async alarm() {
    await this.nacheinander(() => this.hof.mailsWeg(Date.now()));
    const l = await this.nacheinander(() => this.hof.faellig(Date.now())), seite = await this.ctx.storage.get('seite');
    for (const { m } of l) if (m && await this.melden(seite, m) === false) throw Error('Erinnerung kam nicht raus');
    await this.nacheinander(async () => { await this.hof.gewecktVon(l); await this.stellen(); });
  }

  async vapid() {
    let v = await this.ctx.storage.get('vapid');
    if (!v) { const p = await crypto.subtle.generateKey({ name: 'ECDSA', namedCurve: 'P-256' }, true, ['sign', 'verify']); v = { privat: await crypto.subtle.exportKey('jwk', p.privateKey), oeffentlich: b64(await crypto.subtle.exportKey('raw', p.publicKey)) }; await this.ctx.storage.put('vapid', v); }
    return v;
  }
  // Namen und Bestellung gehen nur verschlüsselt raus. Handys ohne Schlüssel (ältere Anmeldung) bekommen eine Mitteilung ohne Inhalt.
  async melden(seite, m) {
    const l = await this.ctx.storage.get('push') || []; if (!l.length) return;
    const v = await this.vapid(), s = await crypto.subtle.importKey('jwk', v.privat, { name: 'ECDSA', namedCurve: 'P-256' }, false, ['sign']), t = x => b64(new TextEncoder().encode(JSON.stringify(x))), tot = []; let raus = 0;
    await Promise.all(l.map(async h => {
      const e = h.e || h;
      try {
        const kopf = t({ typ: 'JWT', alg: 'ES256' }) + '.' + t({ aud: new URL(e).origin, exp: (Date.now() / 1000 | 0) + 43200, sub: seite }), sig = b64(await crypto.subtle.sign({ name: 'ECDSA', hash: 'SHA-256' }, s, new TextEncoder().encode(kopf)));
        const body = h.k ? await verschluesseln(JSON.stringify(m), h) : undefined, r = await fetch(e, { method: 'POST', body, headers: { ...(body ? { 'content-encoding': 'aes128gcm', 'content-type': 'application/octet-stream' } : {}), TTL: '86400', Urgency: 'high', Authorization: `vapid t=${kopf}.${sig}, k=${v.oeffentlich}` } }); if (r.status === 404 || r.status === 410) tot.push(e); else if (r.ok) raus++;
      } catch (f) { console.log('Mitteilung fehlgeschlagen', f.message); }
    }));
    if (tot.length) await this.nacheinander(async () => this.ctx.storage.put('push', (await this.ctx.storage.get('push') || []).filter(h => !tot.includes(h.e || h))));
    return raus > 0 || tot.length === l.length;
  }
}

// Kalendereintrag. Enthält nur Datum und Uhrzeit, keinen Namen und keinen Code.
const kalender = u => {
  const d = u.searchParams.get('d') || '', t = u.searchParams.get('t') || ''; if (!/^\d{4}-\d\d-\d\d$/.test(d) || !/^\d\d:\d\d$/.test(t)) return new Response('Nicht gefunden', { status: 404 });
  const a = d.replaceAll('-', '') + 'T' + t.replace(':', '') + '00';
  const z = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//In Crust We Trust//Hof-Pizza//DE', 'BEGIN:VTIMEZONE', 'TZID:Europe/Berlin', 'BEGIN:DAYLIGHT', 'TZOFFSETFROM:+0100', 'TZOFFSETTO:+0200', 'DTSTART:19700329T020000', 'RRULE:FREQ=YEARLY;BYMONTH=3;BYDAY=-1SU', 'END:DAYLIGHT', 'BEGIN:STANDARD', 'TZOFFSETFROM:+0200', 'TZOFFSETTO:+0100', 'DTSTART:19701025T030000', 'RRULE:FREQ=YEARLY;BYMONTH=10;BYDAY=-1SU', 'END:STANDARD', 'END:VTIMEZONE',
    'BEGIN:VEVENT', `UID:${a}@hof-pizza`, `DTSTAMP:${new Date().toISOString().replace(/[-:]|\.\d+/g, '')}`, `DTSTART;TZID=Europe/Berlin:${a}`, ...(u.searchParams.get('ab') ? ['DURATION:PT3H', 'SUMMARY:Pizza bei Dani'] : ['DURATION:PT10M', 'SUMMARY:Pizza abholen bei Dani']), 'DESCRIPTION:Abholcode nicht vergessen!', 'BEGIN:VALARM', 'ACTION:DISPLAY', 'DESCRIPTION:Pizza!', 'TRIGGER:-PT30M', 'END:VALARM', 'END:VEVENT', 'END:VCALENDAR'];
  return new Response(z.join('\r\n') + '\r\n', { headers: { 'content-type': 'text/calendar; charset=utf-8', 'content-disposition': 'inline; filename="pizza.ics"' } });
};

export default {
  async fetch(r, env) {
    const u = new URL(r.url);
    if (u.pathname === '/api/kalender.ics') return kalender(u);
    if (u.pathname.startsWith('/api/')) {
      // Fremde Seiten, riesige Pakete und Dauerfeuer schon hier abweisen, bevor sie den Speicher beschäftigen
      if (r.headers.get('sec-fetch-site') === 'cross-site' && r.method !== 'GET') return json({ fehler: 'Bestellen geht nur auf der Seite selbst.' }, 403);
      if (+r.headers.get('content-length') > 700000) return json({ fehler: 'Das ist zu groß.' }, 413);
      if (env.FLUT && !(await env.FLUT.limit({ key: anschluss(r.headers.get('cf-connecting-ip')) })).success) return json({ fehler: 'Ganz ruhig, der Ofen läuft nicht weg. Probier es in einer Minute noch mal.' }, 429);
    }
    if (u.pathname.startsWith('/api/')) return env.HOF.get(env.HOF.idFromName('hof')).fetch(r);
    return env.ASSETS.fetch(r);
  },
};
