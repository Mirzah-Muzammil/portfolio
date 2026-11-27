// Seals a photo for the blue book: node scripts/seal-book-photo.mjs <photo> <code>
// The photo is cropped, stripped of metadata and encrypted with the code, so
// the site only ever ships scrambled bytes. Keep the original out of the repo.
import { webcrypto as crypto } from "node:crypto";
import { writeFile } from "node:fs/promises";
import sharp from "sharp";

const [photo, code] = process.argv.slice(2);
if (!photo || !code)
  throw new Error("usage: seal-book-photo.mjs <photo> <code>");

const crop = process.env.CROP?.split(",").map(Number); // left,top,width,height
let image = sharp(photo).rotate();
if (crop)
  image = image.extract({
    left: crop[0],
    top: crop[1],
    width: crop[2],
    height: crop[3],
  });
// sharp drops EXIF, GPS and other metadata unless asked to keep it.
const webp = await image
  .resize({ height: 1200, withoutEnlargement: true })
  .webp({ quality: 82 })
  .toBuffer();

const salt = crypto.getRandomValues(new Uint8Array(16));
const iv = crypto.getRandomValues(new Uint8Array(12));
const base = await crypto.subtle.importKey(
  "raw",
  new TextEncoder().encode(code.trim().toLowerCase()),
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
  await crypto.subtle.encrypt({ name: "AES-GCM", iv }, key, webp),
);
await writeFile("public/book/kept.bin", Buffer.concat([salt, iv, sealed]));
console.log("sealed", webp.length, "bytes into public/book/kept.bin");
