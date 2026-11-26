import { WorkGallery } from "@/components/work/gallery/WorkGallery";
import { getPortfolio } from "@/lib/api/portfolio";

export const metadata = { title: "Work" };

export default function WorkPage() {
  const portfolio = getPortfolio();
  return <WorkGallery projects={portfolio.projects} />;
}
