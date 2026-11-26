import { ContactWindow } from "@/components/contact/composer/ContactWindow";
import { getPortfolio } from "@/lib/api/portfolio";

export const metadata = { title: "Contact" };

export default function ContactPage() {
  const portfolio = getPortfolio();
  return <ContactWindow person={portfolio} />;
}
