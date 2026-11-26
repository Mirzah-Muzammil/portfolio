import { getPortfolio } from "@/lib/api/portfolio";
import { WorkHistory } from "@/components/experience/history/WorkHistory";

export const metadata = { title: "Experience" };

export default function ExperiencePage() {
  const { experience, cv } = getPortfolio();
  return <WorkHistory positions={experience} cv={cv} />;
}
