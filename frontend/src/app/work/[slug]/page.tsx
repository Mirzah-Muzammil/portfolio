import { notFound } from "next/navigation";
import { getPortfolio } from "@/lib/api/portfolio";
import { WorkGallery } from "@/components/work/gallery/WorkGallery";
import { ProjectDetail } from "@/components/work/project/ProjectDetail";

type Props = { params: Promise<{ slug: string }> };
export function generateStaticParams() {
  return getPortfolio().projects.map(({ slug }) => ({ slug }));
}
export async function generateMetadata({ params }: Props) {
  const { slug } = await params;
  return { title: getPortfolio().projects.find((p) => p.slug === slug)?.title };
}
export default async function ProjectPage({ params }: Props) {
  const { slug } = await params;
  const { projects } = getPortfolio();
  const index = projects.findIndex((p) => p.slug === slug);
  if (index < 0) notFound();
  return (
    <>
      <div inert className="background-window">
        <WorkGallery projects={projects} />
      </div>
      <ProjectDetail
        project={projects[index]}
        next={projects[(index + 1) % projects.length]}
      />
    </>
  );
}
