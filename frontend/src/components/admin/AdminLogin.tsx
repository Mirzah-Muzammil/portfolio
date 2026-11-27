"use client";

import { useState, useSyncExternalStore, type FormEvent } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { signIn, signOut, signedIn } from "@/components/arcade/kannur/owner";
import styles from "./admin.module.css";

// Unlocks Mirzah's owner key with the username and password, then opens the
// game as Mirzah. Nothing is sent anywhere: the check happens in the browser.
async function unseal(user: string, password: string) {
  const res = await fetch("/admin/owner.bin");
  if (!res.ok) return null;
  const bytes = new Uint8Array(await res.arrayBuffer());
  const base = await crypto.subtle.importKey(
    "raw",
    new TextEncoder().encode(user.trim().toLowerCase() + ":" + password),
    "PBKDF2",
    false,
    ["deriveKey"],
  );
  const key = await crypto.subtle.deriveKey(
    {
      name: "PBKDF2",
      hash: "SHA-256",
      salt: bytes.slice(0, 16),
      iterations: 600000,
    },
    base,
    { name: "AES-GCM", length: 256 },
    false,
    ["decrypt"],
  );
  try {
    const plain = await crypto.subtle.decrypt(
      { name: "AES-GCM", iv: bytes.slice(16, 28) },
      key,
      bytes.slice(28),
    );
    return new TextDecoder().decode(plain);
  } catch {
    return null;
  }
}

export function AdminLogin({ game }: { game: string }) {
  const router = useRouter();
  const [state, setState] = useState<"form" | "checking" | "wrong" | "out">(
    "form",
  );
  // The key lives in localStorage, which only the browser has.
  const stored = useSyncExternalStore(
    () => () => {},
    signedIn,
    () => false,
  );

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    setState("checking");
    const d = await unseal(
      String(form.get("user")),
      String(form.get("password")),
    );
    if (d && (await signIn(d))) router.push(game);
    else setState("wrong");
  }

  if (stored && state === "form")
    return (
      <section className={styles.admin}>
        <h1>Signed in as Mirzah</h1>
        <p>This device plays Kannur Trip as Mirzah, starting at home.</p>
        <div className={styles.row}>
          <Link className={styles.go} href={game}>
            Open Kannur Trip
          </Link>
          <button
            type="button"
            className={styles.quiet}
            onClick={() => {
              signOut();
              setState("out");
            }}
          >
            Sign out
          </button>
        </div>
      </section>
    );

  return (
    <section className={styles.admin}>
      <h1>Admin</h1>
      <p>Sign in to see Kannur Trip as Mirzah.</p>
      <form className={styles.form} onSubmit={submit}>
        <label>
          Username
          <input name="user" autoComplete="username" required />
        </label>
        <label>
          Password
          <input
            name="password"
            type="password"
            autoComplete="current-password"
            required
          />
        </label>
        <button className={styles.go} disabled={state === "checking"}>
          {state === "checking" ? "Checking…" : "Sign in"}
        </button>
        <p role="status" className={styles.error}>
          {state === "wrong" ? "Wrong username or password." : ""}
        </p>
      </form>
    </section>
  );
}
