import Image from "next/image";
import { AppWindow } from "@/components/shared/window/AppWindow";
import type { Portfolio } from "@/types/portfolio";
import { ProcessWizard } from "./ProfileControls";

export function Profile({ person }: { person: Portfolio }) {
  return (
    <AppWindow label="About me" status={person.location}>
      <article className="article">
        <h1>About</h1>
        <p className="lead">
          {person.role} based in {person.location}.
        </p>
        <div className="about-columns">
          <div>
            {person.bio.map((p) => (
              <p key={p}>{p}</p>
            ))}
          </div>
          <dl className="facts">
            {person.facts.map(({ label, value }) => (
              <div key={label}>
                <dt>{label}</dt>
                <dd>{value}</dd>
              </div>
            ))}
          </dl>
        </div>
        <Image
          className="portrait"
          src={person.portrait}
          alt={person.name}
          width={420}
          height={520}
        />
        <h2>How I work</h2>
        <ProcessWizard steps={person.process} />
        <h2>Timeline</h2>
        <dl className="facts">
          {person.timeline.map((t) => (
            <div key={t.year}>
              <dt>{t.year}</dt>
              <dd>{t.body}</dd>
            </div>
          ))}
        </dl>
        <h2>Selected projects</h2>
        <p>
          {person.projects
            .slice(0, 6)
            .map((p) => p.title)
            .join(" · ")}
        </p>
        <h2>FAQ</h2>
        {person.faq.map((item) => (
          <details className="faq" key={item.question}>
            <summary>{item.question}</summary>
            <p>{item.answer}</p>
          </details>
        ))}
      </article>
    </AppWindow>
  );
}
