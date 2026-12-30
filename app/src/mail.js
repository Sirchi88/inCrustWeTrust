// Bestätigung per E-Mail. Verschickt wird über ein kleines Skript in einem eigenen Google-Konto, hier entstehen nur die Texte.
const h = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
const euro = c => (c / 100).toLocaleString('de-DE', { style: 'currency', currency: 'EUR' });
const tag = d => new Date(d + 'T12:00Z').toLocaleDateString('de-DE', { weekday: 'long', day: 'numeric', month: 'long', timeZone: 'UTC' });
export const NAME = 'In Crust We Trust';

export const ADRESSE = /^[^\s@,;:<>"()[\]\\]+@[a-z0-9-]+(\.[a-z0-9-]+)*\.[a-z]{2,}$/i;
export const verdeckt = m => m ? m[0] + '…' + m.slice(m.indexOf('@')) : '';

// Der Text, den Dani einmal bei Google einfügt. Nur wer den Schlüssel kennt, kann darüber etwas verschicken.
export const skript = schluessel => `// Post-Skript: verschickt E-Mails für deine Pizza-Seite
const SCHLUESSEL = '${schluessel}';

function doPost(e) {
  let antwort;
  try {
    const d = JSON.parse(e.postData.contents);
    if (d.schluessel !== SCHLUESSEL) throw new Error('Der Schlüssel passt nicht.');
    MailApp.sendEmail({ to: d.an, subject: d.betreff, body: d.text, htmlBody: d.html, name: d.name });
    antwort = { ok: true };
  } catch (f) {
    antwort = { fehler: String(f.message || f) };
  }
  return ContentService.createTextOutput(JSON.stringify(antwort)).setMimeType(ContentService.MimeType.JSON);
}

// Einmal ausführen, damit Google nach der Erlaubnis fragt
function erlauben() {
  console.log('Alles gut. Heute gehen noch ' + MailApp.getRemainingDailyQuota() + ' E-Mails.');
}
`;

const huelle = (seite, innen) => `<!doctype html><html lang="de"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width"></head><body style="margin:0;background:#f6efe2">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#f6efe2"><tr><td align="center" style="padding:20px 12px">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:520px;background:#ffffff;border-radius:24px;overflow:hidden;font-family:Helvetica,Arial,sans-serif;font-size:17px;line-height:1.45;color:#241a14">
<tr><td align="center" style="background:#c62a18;padding:20px"><img src="${h(seite)}/img/logo-mail.png" width="138" height="144" alt="In Crust We Trust, Hof-Pizza by Dani" style="display:block;border:0;color:#fff3df;font-size:20px;font-weight:bold"></td></tr>
<tr><td style="padding:26px 24px 28px">${innen}</td></tr></table></td></tr></table></body></html>`;
const p = (t, mehr = '') => `<p style="margin:0 0 14px;${mehr}">${t}</p>`;

// o ist die Bestellung, wie der Gast sie sieht. art: neu, geaendert, storno
export const brief = (art, o, e, seite) => {
  // Namen mit Punkt oder Schrägstrich könnten Werbelinks sein, die sollen nicht in fremde Postfächer
  const hallo = /[/:@]|\.\S/.test(o.name) ? 'Servus,' : `Servus ${o.name},`, am = tag(o.datum), um = `${o.ab ? 'ab ' : 'um '}${o.slot} Uhr`, weg = art === 'storno', a = e.anfahrt || {}, ort = [a.strasse, a.ort].filter(Boolean).join(', '), n = o.pizzen.length;
  const satz = weg ? `deine Bestellung für ${am} ist storniert. Der Teig ist ein bisschen traurig.` : art === 'geaendert' ? 'deine Änderung ist gespeichert. So sieht deine Bestellung jetzt aus:' : `deine ${n === 1 ? 'Pizza ist' : 'Pizzen sind'} notiert. Komm hungrig!`;
  const zeilen = [...o.pizzen.map((x, i) => [n > 1 ? `Pizza ${i + 1}` : 'Deine Pizza', x.z.map(z => z.name).join(', ') || 'Nur Tomatensoße', x.preis]), ...o.getraenke.map(g => [`${g.n} × ${g.name}`, '', g.preis * g.n])];
  const link = `${seite}/#b=${o.token}`, kal = `${seite}/api/kalender.ics?d=${o.ics.d}&t=${o.ics.t}${o.ics.ab ? '&ab=1' : ''}`, route = ort && 'https://www.google.com/maps/dir/?api=1&destination=' + encodeURIComponent(ort), [sd, sz] = o.schluss.split('T'), bis = `Ändern oder stornieren geht bis ${tag(sd)}, ${sz} Uhr.`, warum = 'Du bekommst diese Mail, weil diese Adresse bei einer Pizza-Bestellung angegeben wurde. Warst du das nicht, ignorier sie einfach. Die Adresse wird nach dem Pizza-Abend gelöscht.';
  const betreff = weg ? `Storniert: Pizza am ${am}` : `${art === 'geaendert' ? 'Geändert: ' : ''}Pizza am ${am}, ${um}. Dein Code: ${o.code}`;
  if (weg) return { betreff, text: [hallo, '', satz, '', 'Neu bestellen: ' + seite, '', warum].join('\n'), html: huelle(seite, p(h(hallo)) + p(h(satz)) + p(`<a href="${h(seite)}" style="color:#c62a18;font-weight:bold">Doch wieder Hunger? Neu bestellen</a>`) + p(h(warum), 'font-size:13px;color:#6b5d52;margin:22px 0 0')) };
  const text = [hallo, '', satz, '', `Dein Abholcode: ${o.code}`, `${am}, ${um}`, '', ...zeilen.map(([t, z, c]) => `${t}${z ? ': ' + z : ''}${o.familie ? '' : ` (${euro(c)})`}`), ...(o.familie ? [] : ['', `Zusammen: ${euro(o.summe)}`, e.zahlung]), '', `Bestellung ansehen oder ändern: ${link}`, bis, ...(ort ? ['', `Hier findest du mich: ${ort}`, ...(a.hinweis ? [a.hinweis] : []), route] : []), '', `In den Kalender: ${kal}`, '', 'Bis dann, Dani', '', warum].join('\n');
  const html = huelle(seite, p(h(hallo)) + p(h(satz)) +
    `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#f6efe2;border-radius:18px;margin:18px 0"><tr><td align="center" style="padding:16px"><div style="font-size:15px">Dein Abholcode</div><div style="font-size:64px;line-height:1.1;font-weight:bold;color:#c62a18">${o.code}</div><div style="font-weight:bold">${h(am)}, ${h(um)}</div></td></tr></table>` +
    `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="font-size:16px;line-height:1.4">${zeilen.map(([t, z, c]) => `<tr><td style="padding:10px 8px 10px 0;border-bottom:1px solid #eadfcd"><b>${h(t)}</b>${z ? `<br>${h(z)}` : ''}</td><td align="right" valign="top" style="padding:10px 0;border-bottom:1px solid #eadfcd;white-space:nowrap">${o.familie ? '' : euro(c)}</td></tr>`).join('')}${o.familie ? '' : `<tr><td style="padding:12px 0;font-weight:bold">Zusammen</td><td align="right" style="padding:12px 0;font-weight:bold;white-space:nowrap">${euro(o.summe)}</td></tr>`}</table>` +
    (o.familie || !e.zahlung ? '' : p(h(e.zahlung))) +
    `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="margin:20px 0 10px"><tr><td align="center" style="background:#c62a18;border-radius:99px"><a href="${h(link)}" style="display:block;padding:15px 12px;color:#ffffff;font-weight:bold;text-decoration:none">Bestellung ansehen oder ändern</a></td></tr></table>` + p(h(bis), 'font-size:15px;color:#5e5147;text-align:center') +
    (ort ? p(`<b>Hier findest du mich</b><br>${h(ort)}${a.hinweis ? `<br>${h(a.hinweis)}` : ''}<br><a href="${h(route)}" style="color:#c62a18;font-weight:bold">Route öffnen</a>`, 'margin-top:24px') : '') +
    p(`<a href="${h(kal)}" style="color:#c62a18;font-weight:bold">In den Kalender eintragen</a>`) + p('Bis dann, Dani') + p(h(warum), 'font-size:13px;color:#6b5d52;margin:22px 0 0'));
  return { betreff, text, html };
};
export const probebrief = seite => ({ betreff: 'Testmail von deiner Pizza-Seite', text: `Servus Dani,\n\nes klappt! Ab jetzt kann deine Seite E-Mails verschicken.\n\n${seite}`, html: huelle(seite, p('Servus Dani,') + p('es klappt! Ab jetzt kann deine Seite E-Mails verschicken.')) });
