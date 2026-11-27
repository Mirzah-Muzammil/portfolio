"use client";

import { useEffect, useLayoutEffect, useRef, useState } from "react";

// Notes are pushed to ntfy.sh, a free, signup-free notification service.
// Subscribe to this topic in the ntfy app to get each note on your phone.
const TOPIC = process.env.NEXT_PUBLIC_NTFY_TOPIC || "mirzah-desk-9b626d0111ac";

type Status = "writing" | "sending" | "sent" | "error";

export function LetterPad({ onClose }: { onClose: () => void }) {
  const dialog = useRef<HTMLDialogElement>(null);
  const sheet = useRef<HTMLDivElement>(null);
  const caret = useRef<HTMLSpanElement>(null);
  const input = useRef<HTMLTextAreaElement>(null);
  const [note, setNote] = useState({ text: "", from: 0 });
  const [name, setName] = useState("");
  const [pen, setPen] = useState({ x: 0, y: 0 });
  const [status, setStatus] = useState<Status>("writing");

  useEffect(() => {
    const box = dialog.current;
    if (!box) return;
    box.showModal();
    input.current?.focus();
    return () => box.close();
  }, []);

  useLayoutEffect(() => {
    const mark = caret.current?.getBoundingClientRect();
    const page = sheet.current?.getBoundingClientRect();
    if (mark && page)
      setPen({ x: mark.left - page.left, y: mark.bottom - page.top });
  }, [note.text]);

  useEffect(() => {
    if (status !== "sent") return;
    const timer = setTimeout(onClose, 2600);
    return () => clearTimeout(timer);
  }, [status, onClose]);

  async function send() {
    if (!note.text.trim() || status === "sending") return;
    setStatus("sending");
    try {
      const res = await fetch("https://ntfy.sh/" + TOPIC, {
        method: "POST",
        body: note.text.trim() + "\n\n— " + (name.trim() || "A visitor"),
        headers: { Title: "A note from your desk", Tags: "fountain_pen" },
      });
      setStatus(res.ok ? "sent" : "error");
    } catch {
      setStatus("error");
    }
  }

  const chars = Array.from(note.text);
  return (
    <dialog
      ref={dialog}
      className="letter-pad"
      aria-label="Write Mirzah a note"
      onCancel={(e) => {
        e.preventDefault();
        onClose();
      }}
      onClick={(e) => e.target === e.currentTarget && onClose()}
    >
      <div ref={sheet} className="pad-sheet" data-status={status}>
        <p className="pad-hint">
          {status === "sent"
            ? "Sealed and sent. Thank you."
            : "Type anything. Mirzah gets it the moment you send it."}
        </p>
        <div className="pad-page">
          <div className="pad-writing" aria-hidden="true">
            {chars.map((c, i) => (
              <span
                key={i}
                className="ink"
                style={{
                  animationDelay: Math.max(0, i - note.from) * 0.04 + "s",
                }}
              >
                {c}
              </span>
            ))}
            <span ref={caret} className="pad-caret" />
          </div>
          <textarea
            ref={input}
            className="pad-input"
            aria-label="Your note"
            maxLength={1200}
            spellCheck={false}
            value={note.text}
            disabled={status === "sending" || status === "sent"}
            onChange={(e) =>
              setNote((old) => ({
                text: e.target.value,
                from: Math.min(old.text.length, e.target.value.length),
              }))
            }
          />
        </div>
        <label className="pad-sign">
          <span>Signed,</span>
          <input
            value={name}
            maxLength={80}
            placeholder="your name or email"
            disabled={status === "sending" || status === "sent"}
            onChange={(e) => setName(e.target.value)}
          />
        </label>
        <div className="pad-actions">
          <button type="button" onClick={onClose}>
            Fold away
          </button>
          <button
            type="button"
            className="pad-send"
            disabled={
              !note.text.trim() || status === "sending" || status === "sent"
            }
            onClick={send}
          >
            {status === "sending"
              ? "Sending…"
              : status === "error"
                ? "Try again"
                : "Seal & send"}
          </button>
        </div>
        {status === "error" && (
          <p className="pad-error" role="alert">
            The post didn’t go through. Check your connection and try again.
          </p>
        )}
        <svg
          key={chars.length}
          className="pad-pen"
          style={{ translate: pen.x + "px " + pen.y + "px" }}
          viewBox="0 0 40 120"
          aria-hidden="true"
        >
          <path d="M2 118 L10 92 L18 96 Z" fill="#c9a24c" />
          <path d="M6 108 L13 94" stroke="#3b2a12" strokeWidth="1.2" />
          <rect
            x="12"
            y="20"
            width="14"
            height="76"
            rx="6"
            transform="rotate(20 19 58)"
            fill="#1d2433"
          />
          <rect
            x="12"
            y="18"
            width="14"
            height="10"
            rx="3"
            transform="rotate(20 19 58)"
            fill="#c9a24c"
          />
        </svg>
      </div>
    </dialog>
  );
}
