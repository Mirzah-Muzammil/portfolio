// Seals Mirzah's owner key for the /admin sign in:
//   OWNER_KEY=<d> ADMIN_USER=<name> ADMIN_PASSWORD=<password> node scripts/seal-owner-key.mjs
// The site is static, so there is no server to check a password. Instead the
// key is encrypted with the username and password, and only the right pair
// can unlock it in the browser. Use a long password: the sealed file is public.
import { webcrypto as crypto } from "node:crypto";
import { writeFile } from "node:fs/promises";

const { OWNER_KEY: d, ADMIN_USER: user, ADMIN_PASSWORD: password } =
  process.env;
if (!d || !user || !password)
  throw new Error("set OWNER_KEY, ADMIN_USER and ADMIN_PASSWORD");

const salt = crypto.getRandomValues(new Uint8Array(16));
const iv = crypto.getRandomValues(new Uint8Array(12));
const base = await crypto.subtle.importKey(
  "raw",
  new TextEncoder().encode(user.trim().toLowerCase() + ":" + password),
  "PBKDF2",
  false,
  ["deriveKey"],
);
const key = await crypto.subtle.deriveKey(
  { name: "PBKDF2", hash: "SHA-256", salt, iterations: 600000 },
  base,
  { name: "AES-GCM", length: 256 },
  false,
  ["encrypt"],
);
const sealed = new Uint8Array(
  await crypto.subtle.encrypt(
    { name: "AES-GCM", iv },
    key,
    new TextEncoder().encode(d),
  ),
);
await writeFile("public/admin/owner.bin", Buffer.concat([salt, iv, sealed]));
console.log("sealed the owner key into public/admin/owner.bin");
