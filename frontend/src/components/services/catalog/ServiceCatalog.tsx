import Link from "next/link";
import { AppWindow } from "@/components/shared/window/AppWindow";
import type { Service } from "@/types/portfolio";

export function ServiceCatalog({ services }: { services: Service[] }) {
  return (
    <AppWindow label="Services" status="Project enquiries">
      <article className="article">
        <h1>Services</h1>
        <p className="lead">
          Four ways I can help, from a website to the tools that keep it
          running.
        </p>
        {services.map((service) => (
          <section key={service.title} className="service-row">
            <h2>{service.title}</h2>
            <div>
              <p>{service.summary}</p>
              <Link
                className="action"
                href={{ pathname: "/contact", query: { topic: service.title } }}
              >
                Get in touch
              </Link>
            </div>
            <ul>
              {service.items.map((item) => (
                <li key={item}>{item}</li>
              ))}
            </ul>
          </section>
        ))}
      </article>
    </AppWindow>
  );
}
