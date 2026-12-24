// 웹 푸시 규격 (RFC 8291 암호화, RFC 8292 서명). 외부 묶음 없이 기본 암호 기능만 쓴다
const te = new TextEncoder();
export const b64 = (b: ArrayBuffer | Uint8Array) => btoa(String.fromCharCode(...new Uint8Array(b as ArrayBuffer))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=/g, '');
export const un64 = (s: string) => Uint8Array.from(atob(s.replace(/-/g, '+').replace(/_/g, '/')), (c) => c.charCodeAt(0));
const cat = (...a: Uint8Array[]) => { const o = new Uint8Array(a.reduce((n, x) => n + x.length, 0)); let i = 0; for (const x of a) { o.set(x, i); i += x.length } return o };
const EC = { name: 'ECDH', namedCurve: 'P-256' }, DSA = { name: 'ECDSA', namedCurve: 'P-256' };
const hkdf = async (salt: Uint8Array, ikm: Uint8Array, info: Uint8Array, n: number) => new Uint8Array(await crypto.subtle.deriveBits({ name: 'HKDF', hash: 'SHA-256', salt, info }, await crypto.subtle.importKey('raw', ikm, 'HKDF', false, ['deriveBits']), n * 8));
export async function newKeys() {
  const k = await crypto.subtle.generateKey(DSA, true, ['sign', 'verify']) as CryptoKeyPair;
  return { prv: JSON.stringify(await crypto.subtle.exportKey('jwk', k.privateKey)), pub: b64(await crypto.subtle.exportKey('raw', k.publicKey)) };
}
export async function seal(text: string, p256dh: string, auth: string) {
  const ua = un64(p256dh), k = await crypto.subtle.generateKey(EC, true, ['deriveBits']) as CryptoKeyPair, as = new Uint8Array(await crypto.subtle.exportKey('raw', k.publicKey)), salt = crypto.getRandomValues(new Uint8Array(16));
  const ecdh = new Uint8Array(await crypto.subtle.deriveBits({ name: 'ECDH', public: await crypto.subtle.importKey('raw', ua, EC, false, []) }, k.privateKey, 256));
  const ikm = await hkdf(un64(auth), ecdh, cat(te.encode('WebPush: info\0'), ua, as), 32);
  const cek = await crypto.subtle.importKey('raw', await hkdf(salt, ikm, te.encode('Content-Encoding: aes128gcm\0'), 16), 'AES-GCM', false, ['encrypt']), iv = await hkdf(salt, ikm, te.encode('Content-Encoding: nonce\0'), 12);
  return cat(salt, new Uint8Array([0, 0, 16, 0, 65]), as, new Uint8Array(await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, cek, cat(te.encode(text), new Uint8Array([2])))));
}
export async function vapid(endpoint: string, prv: string, sub: string) {
  const { d, x, y } = JSON.parse(prv), jwk = { kty: 'EC', crv: 'P-256', d, x, y }, pub = b64(cat(new Uint8Array([4]), un64(x), un64(y)));
  const body = b64(te.encode(JSON.stringify({ typ: 'JWT', alg: 'ES256' }))) + '.' + b64(te.encode(JSON.stringify({ aud: new URL(endpoint).origin, exp: Math.floor(Date.now() / 1000) + 43200, sub })));
  const sig = await crypto.subtle.sign({ name: 'ECDSA', hash: 'SHA-256' }, await crypto.subtle.importKey('jwk', jwk, DSA, false, ['sign']), te.encode(body));
  return `vapid t=${body}.${b64(sig)}, k=${pub}`;
}
