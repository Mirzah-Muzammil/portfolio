"use client";

import { useLayoutEffect, useRef, useState } from "react";

// The blue book on the shelf. The photo is stored encrypted with the code
// (public/book/kept.bin, made by scripts/seal-book-photo.mjs), so neither the
// code nor the photo exists in the site: typing the right code is the only
// way to decrypt it, and a wrong code simply fails to.
async function unseal(code: string) {
  const res = await fetch("/book/kept.bin");
  const data = new Uint8Array(await res.arrayBuffer());
  const base = await crypto.subtle.importKey(
    "raw",
    new TextEncoder().encode(code),
    "PBKDF2",
    false,
    ["deriveKey"],
  );
  const key = await crypto.subtle.deriveKey(
    {
      name: "PBKDF2",
      hash: "SHA-256",
      salt: data.slice(0, 16),
      iterations: 600000,
    },
    base,
    { name: "AES-GCM", length: 256 },
    false,
    ["decrypt"],
  );
  const photo = await crypto.subtle.decrypt(
    { name: "AES-GCM", iv: data.slice(16, 28) },
    key,
    data.slice(28),
  );
  return URL.createObjectURL(new Blob([photo], { type: "image/webp" }));
}

// The shelf book is a secret: a single click or tap does nothing, a double one
// takes it down. Counted by hand because phones do not send dblclick.
let lastTap = -Infinity;
export function onDoubleTap(open: (from: DOMRect) => void) {
  return (e: React.MouseEvent<HTMLElement>) => {
    const now = e.timeStamp;
    if (now - lastTap < 450) {
      lastTap = -Infinity;
      open(e.currentTarget.getBoundingClientRect());
    } else lastTap = now;
  };
}

type Stage =
  | "locked"
  | "checking"
  | "wrong"
  | "unlocking"
  | "opening"
  | "open"
  | "closing";

export function SecretBook({
  from,
  onClose,
}: {
  // Where the book sat on the shelf, so it can fly out from there and back.
  from: DOMRect;
  onClose: () => void;
}) {
  const dialog = useRef<HTMLDialogElement>(null);
  const input = useRef<HTMLInputElement>(null);
  const timers = useRef<ReturnType<typeof setTimeout>[]>([]);
  const [code, setCode] = useState("");
  const [stage, setStage] = useState<Stage>("locked");
  const [leaving, setLeaving] = useState(false);
  const [photo, setPhoto] = useState("");
  const [flight, setFlight] = useState<React.CSSProperties>({});

  useLayoutEffect(() => {
    const box = dialog.current;
    if (!box) return;
    box.showModal();
    // Measure the untransformed book: the fly-in transform is already applied.
    const height = box.querySelector<HTMLElement>(".book")!.offsetHeight;
    // Start exactly where the book stands on the shelf, then fly to the front.
    setFlight({
      "--dx": from.left + from.width / 2 - innerWidth / 2 + "px",
      "--dy": from.top + from.height / 2 - innerHeight / 2 + "px",
      "--s": String(Math.max(0.05, from.height / height)),
    } as React.CSSProperties);
    const focus = setTimeout(() => input.current?.focus(), 900);
    const pending = timers.current;
    return () => {
      clearTimeout(focus);
      pending.forEach(clearTimeout);
      box.close();
    };
  }, [from]);

  const later = (ms: number, fn: () => void) =>
    timers.current.push(setTimeout(fn, ms));

  useLayoutEffect(() => () => URL.revokeObjectURL(photo), [photo]);

  async function tryCode(value: string) {
    setStage("checking");
    try {
      const url = await unseal(value.trim().toLowerCase());
      if (!dialog.current) return URL.revokeObjectURL(url);
      setPhoto(url);
      setStage("unlocking");
      later(650, () => setStage("opening"));
      later(650 + 2300, () => setStage("open"));
    } catch {
      setStage("wrong");
      later(650, () => {
        setStage("locked");
        setCode("");
        input.current?.focus();
      });
    }
  }

  function leave() {
    if (leaving || stage === "closing") return;
    timers.current.forEach(clearTimeout);
    timers.current = [];
    const fly = () => {
      setLeaving(true);
      later(1250, onClose);
    };
    // An open book closes its cover before it goes back on the shelf.
    if (stage === "opening" || stage === "open") {
      setStage("closing");
      later(1100, fly);
    } else fly();
  }

  return (
    <dialog
      ref={dialog}
      className="secret-book"
      aria-label="The blue book"
      data-leaving={leaving}
      onCancel={(e) => {
        e.preventDefault();
        leave();
      }}
      onClick={(e) => e.target === e.currentTarget && leave()}
    >
      <div className="book-flight" style={flight}>
        <div
          // Reversing an animation that keeps its name does not replay it, so
          // the book is remounted to play the closing animations from the start.
          key={stage === "closing" ? "closing" : "book"}
          className="book"
          data-stage={stage}
        >
          <div className="book-page">
            {photo && (
              <figure className="book-photo">
                <span
                  role="img"
                  aria-label="A photo kept inside the book"
                  style={{ backgroundImage: "url(" + photo + ")" }}
                />
              </figure>
            )}
          </div>
          <div className="book-cover">
            <div className="cover-front">
              <span className="cover-rule" aria-hidden="true" />
              <span className="cover-title">Kept</span>
              <span className="cover-heart" aria-hidden="true">
                ♥
              </span>
              <form
                className="book-lock"
                onSubmit={(e) => {
                  e.preventDefault();
                  if (code.length === 4) tryCode(code);
                }}
              >
                <label htmlFor="book-code">
                  {stage === "wrong"
                    ? "Not quite…"
                    : stage === "checking"
                      ? "Turning the key…"
                      : "Four letters open it"}
                </label>
                <div
                  className="lock-tiles"
                  onClick={() => input.current?.focus()}
                >
                  {[0, 1, 2, 3].map((i) => (
                    <span key={i} data-filled={!!code[i]}>
                      {code[i] ?? ""}
                    </span>
                  ))}
                  <input
                    id="book-code"
                    ref={input}
                    value={code}
                    maxLength={4}
                    autoComplete="off"
                    autoCapitalize="characters"
                    autoCorrect="off"
                    spellCheck={false}
                    disabled={stage !== "locked"}
                    aria-label="Book code"
                    onChange={(e) => {
                      const next = e.target.value
                        .replace(/[^a-z]/gi, "")
                        .toUpperCase()
                        .slice(0, 4);
                      setCode(next);
                      if (next.length === 4) tryCode(next);
                    }}
                  />
                </div>
              </form>
            </div>
            <div className="cover-inside">
              <p className="inside-note">For you, always.</p>
            </div>
          </div>
        </div>
      </div>
    </dialog>
  );
}
