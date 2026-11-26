export interface Project {
  slug: string;
  title: string;
  category: string;
  year: string;
  summary: string;
  image: string;
  url: string;
  gallery: { image: string; caption: string }[];
  stack: string[];
  body: string[];
}

export interface Position {
  company: string;
  role: string;
  period: string;
  location?: string;
  highlights: string[];
}

export interface Service {
  title: string;
  summary: string;
  items: string[];
}

export interface Portfolio {
  name: string;
  role: string;
  location: string;
  intro: string;
  email: string;
  github: string;
  linkedin: string;
  cv: string;
  portrait: string;
  bio: string[];
  facts: { label: string; value: string }[];
  process: { title: string; body: string }[];
  timeline: { year: string; body: string }[];
  faq: { question: string; answer: string }[];
  projects: Project[];
  services: Service[];
  experience: Position[];
}
