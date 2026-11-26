import { AppWindow } from "@/components/shared/window/AppWindow";
import type { Portfolio } from "@/types/portfolio";
import { Composer } from "./Composer";

export function ContactWindow({ person }: { person: Portfolio }) {
  return (
    <AppWindow label="Contact" title="New message" status="Email composer">
      <div className="contact-columns">
        <Composer
          name={person.name}
          email={person.email}
          topics={person.services.map((s) => s.title)}
        />
        <aside>
          <p>Write to</p>
          <a className="text-link" href={"mailto:" + person.email}>
            {person.email}
          </a>
          <p>Based in</p>
          <span>{person.location}</span>
          <p>Elsewhere</p>
          <a
            className="action"
            href={person.github}
            target="_blank"
            rel="noreferrer"
          >
            GitHub
          </a>
          <a
            className="action"
            href={person.linkedin}
            target="_blank"
            rel="noreferrer"
          >
            LinkedIn
          </a>
        </aside>
      </div>
    </AppWindow>
  );
}
