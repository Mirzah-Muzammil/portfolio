import { Profile } from "@/components/about/profile/Profile";
import { getPortfolio } from "@/lib/api/portfolio";

export const metadata = { title: "About me" };

export default function AboutPage() {
  const portfolio = getPortfolio();
  return <Profile person={portfolio} />;
}
