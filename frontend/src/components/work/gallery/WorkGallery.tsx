import Image from "next/image";
import Link from "next/link";
import { AppWindow } from "@/components/shared/window/AppWindow";
import type { Project } from "@/types/portfolio";

export function WorkGallery({ projects }: { projects: Project[] }) {
  return (
    <AppWindow label="Work" status="Newest first">
      <div className="project-grid">
        {projects.map((project) => (
          <Link
            className="project-tile"
            href={"/work/" + project.slug}
            key={project.slug}
          >
            <Image src={project.image} alt="" width={400} height={300} />
            <strong>{project.title}</strong>
            <small>{project.year}</small>
          </Link>
        ))}
      </div>
    </AppWindow>
  );
}
