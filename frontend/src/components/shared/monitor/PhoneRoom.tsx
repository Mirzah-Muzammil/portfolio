"use client";

import { useLayoutEffect, useRef, useState } from "react";

import { DeskRadio } from "./DeskRadio";
import { onDoubleTap } from "./SecretBook";

// The desk seen from a phone held upright: one light image you can pan around.
export function PhoneRoom({
  onBack,
  onLetter,
  onNote,
  onBook,
  bookOut,
}: {
  onBack: () => void;
  onLetter: () => void;
  onNote: () => void;
  onBook: (from: DOMRect) => void;
  bookOut: boolean;
}) {
  const pan = useRef<HTMLDivElement>(null);
  const [photo, setPhoto] = useState<"portrait" | "group" | null>(null);

  useLayoutEffect(() => {
    const view = pan.current;
    // Start framed on the computer, the way you would point a phone at it.
    if (view)
      view.scrollLeft = view.scrollWidth * 0.5007 - view.clientWidth / 2;
  }, []);

  return (
    <div className="phone-room" role="dialog" aria-label="Look around the desk">
      <div ref={pan} className="phone-pan">
        <div className="phone-scene">
          <button
            type="button"
            className="wall-photo portrait-print"
            aria-label="View framed portrait"
            onClick={() => setPhoto("portrait")}
          />
          <button
            type="button"
            className="wall-photo group-print"
            aria-label="View framed group photo"
            onClick={() => setPhoto("group")}
          />
          <button
            type="button"
            className="phone-tv"
            aria-label="Move closer to the TV"
            onClick={onBack}
          >
            <span>Mirzah Muzammil</span>
            <i>tap to use</i>
          </button>
          <DeskRadio disabled={false} />
          <button
            type="button"
            className="phone-drive"
            aria-label="Read the letter on the floppy disk"
            onClick={onLetter}
          />
          <button
            type="button"
            className="blue-book"
            aria-label="Open the blue book"
            data-out={bookOut}
            onClick={onDoubleTap(onBook)}
          />
          <button
            type="button"
            className="desk-paper"
            aria-label="Write Mirzah a note"
            onClick={onNote}
          />
        </div>
      </div>
      <div className="phone-hint" aria-hidden="true">
        ← drag to look around →
      </div>
      <button type="button" className="phone-back" onClick={onBack}>
        Back to screen
      </button>
      {photo && (
        <button
          type="button"
          className="phone-print"
          aria-label="Close photo"
          onClick={() => setPhoto(null)}
        >
          <span
            className="phone-print-image"
            role="img"
            aria-label={
              photo === "portrait"
                ? "Framed portrait of Mirzah"
                : "Framed group photo"
            }
            style={{
              backgroundImage: "url(/portfolio/wall-" + photo + ".webp)",
              aspectRatio: photo === "portrait" ? "3 / 4" : "3 / 2",
            }}
          />
        </button>
      )}
    </div>
  );
}
