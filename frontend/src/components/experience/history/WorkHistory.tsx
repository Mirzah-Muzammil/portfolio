import { AppWindow } from "@/components/shared/window/AppWindow";
import type { Position } from "@/types/portfolio";

export function WorkHistory({
  positions,
  cv,
}: {
  positions: Position[];
  cv: string;
}) {
  return (
    <AppWindow label="Experience" status="Work history">
      <article className="article work-history">
        <h1>Experience</h1>
        <ol className="career-list">
          {positions.map((job) => (
            <li key={job.company}>
              <p className="career-dates">{job.period}</p>
              <h2>{job.company}</h2>
              <p className="career-role">
                {job.role}
                {job.location && <span> · {job.location}</span>}
              </p>
              <ul>
                {job.highlights.map((text) => (
                  <li key={text}>{text}</li>
                ))}
              </ul>
            </li>
          ))}
        </ol>
        <a className="action" href={cv} target="_blank" rel="noreferrer">
          Open full CV
        </a>
      </article>
    </AppWindow>
  );
}
