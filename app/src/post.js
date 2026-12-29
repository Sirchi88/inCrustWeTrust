// Verschlüsselt den Text einer Mitteilung für genau ein Handy (RFC 8291). Apple, Google und Co. leiten ihn nur weiter und können ihn nicht lesen.
export const b64 = u => btoa(String.fromCharCode(...new Uint8Array(u))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
export const vonB64 = t => Uint8Array.from(atob(t.replace(/-/g, '+').replace(/_/g, '/')), c => c.charCodeAt(0));
const txt = t => new TextEncoder().encode(t), kette = (...l) => { const r = new Uint8Array(l.reduce((s, x) => s + x.length, 0)); let i = 0; for (const x of l) { r.set(x, i); i += x.length; } return r; };
const ziehe = async (salt, ikm, info, n) => new Uint8Array(await crypto.subtle.deriveBits({ name: 'HKDF', hash: 'SHA-256', salt, info }, await crypto.subtle.importKey('raw', ikm, 'HKDF', false, ['deriveBits']), n * 8));
// h: { k öffentlicher Schlüssel, a Geheimnis } des Handys. paar und salz gibt nur der Test vor
export async function verschluesseln(text, h, paar, salz = crypto.getRandomValues(new Uint8Array(16))) {
  const kurve = { name: 'ECDH', namedCurve: 'P-256' }, handy = vonB64(h.k); paar ??= await crypto.subtle.generateKey(kurve, true, ['deriveBits']);
  const eigen = new Uint8Array(await crypto.subtle.exportKey('raw', paar.publicKey)), ecdh = new Uint8Array(await crypto.subtle.deriveBits({ name: 'ECDH', public: await crypto.subtle.importKey('raw', handy, kurve, false, []) }, paar.privateKey, 256));
  const ikm = await ziehe(vonB64(h.a), ecdh, kette(txt('WebPush: info\0'), handy, eigen), 32), key = await crypto.subtle.importKey('raw', await ziehe(salz, ikm, txt('Content-Encoding: aes128gcm\0'), 16), 'AES-GCM', false, ['encrypt']), iv = await ziehe(salz, ikm, txt('Content-Encoding: nonce\0'), 12);
  return kette(salz, new Uint8Array([0, 0, 16, 0, 65]), eigen, new Uint8Array(await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, key, kette(txt(text), new Uint8Array([2])))));
}
