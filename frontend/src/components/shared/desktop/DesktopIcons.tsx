import Link from "next/link";

export const apps = [
  { id: "work", name: "Work" },
  { id: "about", name: "About me" },
  { id: "services", name: "Services" },
  { id: "experience", name: "Experience" },
  { id: "contact", name: "Contact" },
  { id: "arcade", name: "Arcade" },
  { id: "settings", name: "Settings" },
] as const;

export function DesktopIcons({ cv }: { cv: string }) {
  return (
    <nav className="desktop-icons" aria-label="Desktop shortcuts">
      {[...apps, { id: "cv", name: "CV" }].map(({ id, name }) => (
        <Link
          key={id}
          className="shortcut"
          href={id === "cv" ? cv : "/" + id}
          target={id === "cv" ? "_blank" : undefined}
        >
          {/* Pixel icons have fixed intrinsic dimensions. */}
          <span
            className="pixel-icon"
            style={{ backgroundImage: `url(/icons/${id}.svg)` }}
          />
          <span className="shortcut-label">{name}</span>
        </Link>
      ))}
    </nav>
  );
}
