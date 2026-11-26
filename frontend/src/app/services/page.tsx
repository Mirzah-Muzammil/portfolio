import { ServiceCatalog } from "@/components/services/catalog/ServiceCatalog";
import { getPortfolio } from "@/lib/api/portfolio";

export const metadata = { title: "Services" };

export default function ServicesPage() {
  const portfolio = getPortfolio();
  return <ServiceCatalog services={portfolio.services} />;
}
