"use client";

import Image from "next/image";
import { useRef, useState } from "react";

type Photo = { image: string; caption: string };

export function ProjectImage({
  photos,
  title,
}: {
  photos: Photo[];
  title: string;
}) {
  const dialog = useRef<HTMLDialogElement>(null);
  const [index, setIndex] = useState(0);
  const current = photos[index];
  function step(amount: number) {
    setIndex((i) => (i + amount + photos.length) % photos.length);
  }
  return (
    <>
      <div className="project-photos">
        {photos.map((photo, i) => (
          <button
            key={photo.image}
            className="cover"
            type="button"
            aria-label={"Enlarge " + photo.caption}
            onClick={() => {
              setIndex(i);
              dialog.current?.showModal();
            }}
          >
            <Image
              src={photo.image}
              alt={photo.caption}
              width={900}
              height={620}
            />
          </button>
        ))}
      </div>
      <dialog
        ref={dialog}
        className="image-viewer"
        aria-label={title + " photo viewer"}
        onClick={(event) => {
          if (event.target === event.currentTarget) dialog.current?.close();
        }}
        onKeyDown={(event) => {
          if (event.key === "ArrowLeft" || event.key === "ArrowRight") {
            event.preventDefault();
            step(event.key === "ArrowLeft" ? -1 : 1);
          }
        }}
      >
        <div className="photo-bar">
          <span>
            {index + 1} / {photos.length}
          </span>
          <button
            autoFocus
            type="button"
            onClick={() => dialog.current?.close()}
          >
            Close ×
          </button>
        </div>
        <Image
          src={current.image}
          alt={current.caption}
          width={1280}
          height={900}
        />
        <div className="photo-bar">
          <span aria-live="polite">{current.caption}</span>
          {photos.length > 1 && (
            <div>
              <button
                type="button"
                aria-label="Previous photo"
                onClick={() => step(-1)}
              >
                ‹
              </button>
              <button
                type="button"
                aria-label="Next photo"
                onClick={() => step(1)}
              >
                ›
              </button>
            </div>
          )}
        </div>
      </dialog>
    </>
  );
}
