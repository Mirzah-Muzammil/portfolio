import Image from "next/image";
import Link from "next/link";
import { AppWindow } from "@/components/shared/window/AppWindow";
import type { Project } from "@/types/portfolio";
import { ProjectImage } from "./ProjectImage";

export function ProjectDetail({
  project,
  next,
}: {
  project: Project;
  next: Project;
}) {
  return (
    <AppWindow
      label="Work"
      parent="/work"
      detail={project.title}
      status={project.year}
    >
      <article className="article project-story">
        <h1>{project.title}</h1>
        <p className="lead">{project.summary}</p>
        <dl className="facts">
          {[
            ["Project", project.title],
            ["Year", project.year],
            ["Work", project.category],
            ["Tools", project.stack.join(", ")],
          ].map(([key, value]) => (
            <div key={key}>
              <dt>{key}</dt>
              <dd>{value}</dd>
            </div>
          ))}
        </dl>
        <ProjectImage photos={project.gallery} title={project.title} />
        {project.body.map((p) => (
          <p key={p}>{p}</p>
        ))}
        {project.url && (
          <a
            className="action"
            href={project.url}
            target="_blank"
            rel="noreferrer"
          >
            Visit project
          </a>
        )}
        <Link className="next-project" href={"/work/" + next.slug}>
          <Image src={next.image} alt="" width={100} height={75} />
          <span>
            Next project
            <br />
            <strong>{next.title}</strong>
          </span>
        </Link>
      </article>
    </AppWindow>
  );
}
