// Bestätigung per E-Mail. Verschickt wird über ein kleines Skript in einem eigenen Google-Konto, hier entstehen nur die Texte.
const h = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
const euro = c => (c / 100).toLocaleString('de-DE', { style: 'currency', currency: 'EUR' });
const tag = d => new Date(d + 'T12:00Z').toLocaleDateString('de-DE', { weekday: 'long', day: 'numeric', month: 'long', timeZone: 'UTC' }).replace('. ', '.\u00a0');
export const NAME = "Dani's Hof Pizza - In Crust we Trust";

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

const PLAKAT = "font-family:'Avenir Next Condensed','Arial Narrow',Arial,sans-serif;font-weight:800;text-transform:uppercase";
const huelle = (seite, titel, vorab, innen, fuss = '') => `<!doctype html><html lang="de"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width"><meta name="color-scheme" content="light only"></head><body style="margin:0;background:#f6efe2">
<div style="display:none;max-height:0;overflow:hidden">${h(vorab)}</div>
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#f6efe2"><tr><td align="center" style="padding:16px 10px 24px">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:520px;background:#ffffff;border-radius:26px;overflow:hidden;font-family:Helvetica,Arial,sans-serif;font-size:17px;line-height:1.4;color:#241a14">
<tr><td style="background:#c62a18"><img src="${h(seite)}/img/mail-kopf.jpg" width="520" alt="In Crust We Trust, Hof-Pizza by Dani" style="display:block;width:100%;height:auto;border:0;color:#fff3df;font-size:22px;font-weight:bold;text-align:center"></td></tr>
<tr><td style="padding:24px 22px 26px"><div style="${PLAKAT};font-size:31px;line-height:1.08;color:#c62a18;text-align:center;margin:0 0 8px">${h(titel)}</div>${innen}</td></tr></table>
${fuss ? `<div style="max-width:460px;font-family:Helvetica,Arial,sans-serif;font-size:13px;line-height:1.4;color:#6b5d52;padding:14px 12px 0;text-align:center">${h(fuss)}</div>` : ''}</td></tr></table></body></html>`;
const p = (t, mehr = '') => `<p style="margin:0 0 14px;text-align:center;${mehr}">${t}</p>`;
const tabelle = (innen, stil = '') => `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="${stil}">${innen}</table>`;
const knopf = (link, t) => tabelle(`<tr><td align="center" style="background:#c62a18;border-radius:99px"><a href="${h(link)}" style="display:block;padding:15px 12px;color:#ffffff;font-weight:bold;text-decoration:none">${t}</a></td></tr>`, 'margin:22px 0 10px');

// o ist die Bestellung, wie der Gast sie sieht. art: neu, geaendert, storno
export const brief = (art, o, e, seite) => {
  // Namen mit Punkt oder Schrägstrich könnten Werbelinks sein, die sollen nicht in fremde Postfächer
  const wer = /[/:@]|\.\S/.test(o.name) ? '' : ' ' + o.name, am = tag(o.datum), um = `${o.ab ? 'ab ' : ''}${o.slot} Uhr`, a = e.anfahrt || {}, ort = [a.strasse, a.ort].filter(Boolean).join(', '), n = o.pizzen.length, P = n === 1 ? 'Deine Pizza' : 'Deine Pizzen', ist = n === 1 ? 'ist' : 'sind';
  const fuss = 'Deine E-Mail-Adresse nutze ich nur für diese Bestellung. Nach dem Pizza-Abend lösche ich sie von der Seite.';
  if (art === 'storno') { const satz = `Servus${wer}, deine Bestellung für ${am} ist storniert. Der Teig ist ein bisschen traurig.`; return { betreff: `${P} am ${am} ${ist} storniert`, text: [satz, '', `Doch wieder Hunger? ${seite}`, '', 'Dani', '', fuss].join('\n'), html: huelle(seite, 'Storniert', satz, p(h(satz)) + knopf(seite, 'Doch wieder Hunger?'), fuss) }; }
  const neu = art !== 'geaendert', titel = neu ? `${P} ${ist} bestellt` : 'Änderung gespeichert', satz = `Servus${wer}, ${neu ? 'komm hungrig!' : 'so sieht deine Bestellung jetzt aus.'}`;
  const zeilen = [...o.pizzen.map((x, i) => [n > 1 ? `Pizza ${i + 1}` : 'Pizza', x.z.map(z => z.name).join(', ') || 'Nur Tomatensoße', x.preis]), ...o.getraenke.map(g => [`${g.n} × ${g.name}`, '', g.preis * g.n])];
  const link = `${seite}/#b=${o.token}`, route = ort && 'https://www.google.com/maps/dir/?api=1&destination=' + encodeURIComponent(ort), [sd, sz] = o.schluss.split('T'), bis = `Ändern oder stornieren geht bis ${tag(sd)}, ${sz} Uhr.`;
  const text = [satz, '', titel + '.', '', `${am}, ${um}`, `Abholcode: ${o.code}`, '', ...zeilen.map(([t, z, c]) => `${t}${z ? ': ' + z : ''}${o.familie ? '' : ` (${euro(c)})`}`), ...(o.familie ? [] : ['', `Zusammen: ${euro(o.summe)}. ${e.zahlung}`]), '', `Bestellung ansehen oder ändern: ${link}`, bis, ...(ort ? ['', `Hier findest du mich: ${ort}`, ...(a.hinweis ? [a.hinweis] : [])] : []), '', 'Bis dann', 'Dani', '', fuss].join('\n');
  const strich = 'border-bottom:1px solid #eadfcd', html = huelle(seite, titel, `${am}, ${um}. Abholcode ${o.code}`, p(h(satz)) +
    tabelle(`<tr><td style="padding:16px 6px 16px 18px;color:#fff3df"><div style="font-size:15px">${h(am.split(', ')[0])}</div><div style="${PLAKAT};font-size:23px;line-height:1.15">${h(am.split(', ')[1].replace('\u00a0', ' '))}</div><div style="${PLAKAT};font-size:23px;line-height:1.15">${h(um)}</div></td><td align="right" style="padding:16px 18px 16px 6px;color:#fff3df;white-space:nowrap"><div style="font-size:15px">Abholcode</div><div style="${PLAKAT};font-size:56px;line-height:1">${o.code}</div></td></tr>`, 'background:#c62a18;border-radius:20px;margin:18px 0 8px') +
    tabelle(zeilen.map(([t, z, c]) => `<tr><td style="padding:12px 10px 12px 0;${strich}"><b>${h(t)}</b>${z ? `<br><span style="color:#5e5147">${h(z)}</span>` : ''}</td><td align="right" valign="top" style="padding:12px 0;${strich};white-space:nowrap">${o.familie ? '' : euro(c)}</td></tr>`).join('') + (o.familie ? '' : `<tr><td style="padding:14px 0 0;${PLAKAT};font-size:24px">Zusammen</td><td align="right" style="padding:14px 0 0;${PLAKAT};font-size:24px;white-space:nowrap">${euro(o.summe)}</td></tr><tr><td colspan="2" style="font-size:15px;color:#5e5147">${h(e.zahlung)}</td></tr>`), 'font-size:16px') +
    knopf(link, 'Ansehen oder ändern') + p(h(bis), 'font-size:14px;color:#5e5147') +
    (ort ? tabelle(`<tr><td style="padding:14px 18px;font-size:16px"><b>Hier findest du mich</b><br>${h(a.strasse)}<br>${h(a.ort)}${a.hinweis ? `<br><span style="color:#5e5147">${h(a.hinweis)}</span>` : ''}</td><td align="right" style="padding:14px 18px 14px 0;white-space:nowrap"><a href="${h(route)}" style="color:#c62a18;font-weight:bold">Route</a></td></tr>`, 'background:#f6efe2;border-radius:18px;margin:20px 0') : '') +
    p('Bis dann<br><b>Dani</b>', 'margin:20px 0 0'), fuss);
  return { betreff: `${neu ? '' : 'Geändert: '}${P} am ${am} um ${o.slot} Uhr`.replace('um', o.ab ? 'ab' : 'um'), text, html };
};
export const probebrief = seite => ({ betreff: 'Testmail von deiner Pizza-Seite', text: `Servus Dani,\n\nes klappt! Ab jetzt kann deine Seite E-Mails verschicken.\n\n${seite}`, html: huelle(seite, 'Es klappt!', 'Deine Seite kann jetzt E-Mails verschicken.', p('Servus Dani, das ist deine Testmail. Ab jetzt kann deine Seite E-Mails verschicken.')) });
