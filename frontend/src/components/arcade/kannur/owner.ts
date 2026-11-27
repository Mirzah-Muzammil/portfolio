// Mirzah's own devices. Signing in at /admin (or opening
// /arcade/kannur/#owner=<key>) stores the private key on that device; from
// then on it plays as Mirzah, at home. Its updates carry a signature that every other visitor checks against the
// public key below, so nobody else can show up as Mirzah.
const PUBLIC = {
  kty: "EC",
  crv: "P-256",
  x: "nP3oruBPpQlDsKfGYzWB9PP9t4KC4weyeb119a775Dc",
  y: "pQGyfJWs0xNw6ScMzyvU7ihoYUAO0dc4ZQh_t-ZR66U",
};
const ALGO = { name: "ECDSA", namedCurve: "P-256" };
const SIGN = { name: "ECDSA", hash: "SHA-256" };
const STORE = "kannur-owner";

const b64 = (bytes: ArrayBuffer) =>
  btoa(String.fromCharCode(...new Uint8Array(bytes)))
    .replace(/\+/g, "-")
    .replace(/\//g, "_")
    .replace(/=+$/, "");
const unb64 = (text: string) =>
  Uint8Array.from(atob(text.replace(/-/g, "+").replace(/_/g, "/")), (c) =>
    c.charCodeAt(0),
  );

// The signing key, if this device belongs to Mirzah.
export async function ownerKey(): Promise<CryptoKey | null> {
  if (!crypto.subtle) return null;
  const fromLink = location.hash.match(/owner=([\w-]+)/)?.[1];
  let d: string | null = null;
  try {
    d = fromLink ?? localStorage.getItem(STORE);
  } catch {}
  if (!d) return null;
  const key = await checkKey(d);
  if (key && fromLink) {
    remember(d);
    history.replaceState(null, "", location.pathname + location.search);
  }
  return key;
}

// Only a key that really matches the public one is any use.
async function checkKey(d: string) {
  try {
    const key = await crypto.subtle.importKey(
      "jwk",
      { ...PUBLIC, d },
      ALGO,
      false,
      ["sign"],
    );
    const probe = new TextEncoder().encode("probe");
    const sig = await crypto.subtle.sign(SIGN, key, probe);
    return (await crypto.subtle.verify(SIGN, await publicKey(), sig, probe))
      ? key
      : null;
  } catch {
    return null;
  }
}

function remember(d: string | null) {
  try {
    if (d) localStorage.setItem(STORE, d);
    else localStorage.removeItem(STORE);
  } catch {}
}

// The /admin sign in: keeps the key on this device when it checks out.
export async function signIn(d: string) {
  if (!(await checkKey(d))) return false;
  remember(d);
  return true;
}

export function signOut() {
  remember(null);
}

export function signedIn() {
  try {
    return Boolean(localStorage.getItem(STORE));
  } catch {
    return false;
  }
}

let pub: Promise<CryptoKey> | undefined;
function publicKey() {
  pub ??= crypto.subtle.importKey("jwk", PUBLIC, ALGO, false, ["verify"]);
  return pub;
}

export type Proof = { stamp: number; sig: string };

// A fresh proof for this session, renewed every minute.
export async function prove(key: CryptoKey, id: string): Promise<Proof> {
  const stamp = Date.now();
  const sig = await crypto.subtle.sign(
    SIGN,
    key,
    new TextEncoder().encode(id + ":" + stamp),
  );
  return { stamp, sig: b64(sig) };
}

const checked = new Map<string, Promise<boolean>>();
// True when the proof was signed by Mirzah's key for this session, recently.
export function isMirzah(id: string, proof: Proof | undefined) {
  if (!proof || !crypto.subtle) return Promise.resolve(false);
  if (Math.abs(Date.now() - proof.stamp) > 3 * 60_000)
    return Promise.resolve(false);
  const key = id + ":" + proof.stamp + ":" + proof.sig;
  if (!checked.has(key))
    checked.set(
      key,
      publicKey()
        .then((k) =>
          crypto.subtle.verify(
            SIGN,
            k,
            unb64(proof.sig),
            new TextEncoder().encode(id + ":" + proof.stamp),
          ),
        )
        .catch(() => false),
    );
  return checked.get(key)!;
}
