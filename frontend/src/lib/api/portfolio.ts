import type { Portfolio } from "@/types/portfolio";

const portfolio: Portfolio = {
  name: "Mirzah Muzammil",
  role: "Full Stack Developer",
  location: "Kannur, Kerala, India",
  intro: "Full Stack Developer at EduInUk. Based in Kannur, Kerala.",
  email: "mirzaahmuzammil@gmail.com",
  github: "https://github.com/Mirzah-Muzammil",
  linkedin: "https://www.linkedin.com/in/mirzah-muzammil/",
  cv: "/portfolio/Mirzah-Muzammil-CV.pdf",
  portrait: "/portfolio/mirzah.jpg",
  bio: [
    "I’m Mirzah, a developer from Kannur, Kerala. I build websites with React and Next.js, and mobile apps with Flutter and React Native.",
    "My work ranges from a bilingual website for a psychologist to a lesson player for students. I like the parts visitors rarely think about, like finding a trip after its date has passed or picking up a half-written note.",
    "I studied computer science at Kannur University and worked as a frontend developer at IOTICS Middle East. Along the way I built the services behind apps, from checking a sign-in to saving sales and stock records.",
  ],
  facts: [
    { label: "Based in", value: "Kannur, Kerala" },
    { label: "Focus", value: "Web and mobile development" },
    { label: "Education", value: "Bachelor of Computer Science" },
    { label: "University", value: "Kannur University" },
    { label: "Contact", value: "mirzaahmuzammil@gmail.com" },
  ],
  process: [
    {
      title: "Direction",
      body: "Start with the person using the product. Work out what they need to do, what information they need and which screen they should reach first.",
    },
    {
      title: "Layout",
      body: "Give the main task a place on the page. Work through the same task on a phone before filling out the rest of the layout.",
    },
    {
      title: "Build",
      body: "Connect the screens to their real content. Add the small details, like a clear loading state, a keyboard shortcut or motion that follows a click.",
    },
    {
      title: "Ship",
      body: "Check the responsive layouts and the main paths through the finished build. Leave content editors a way to keep their pages current.",
    },
  ],
  timeline: [
    {
      year: "2020",
      body: "Started a computer science degree at Kannur University.",
    },
    {
      year: "2023",
      body: "Completed the degree and joined IOTICS Middle East as a frontend developer in October.",
    },
    {
      year: "2026",
      body: "Finished my role at IOTICS in March and joined EduInUk as a Full Stack Developer in July.",
    },
  ],
  faq: [
    {
      question: "What do you build?",
      answer:
        "Websites, mobile apps and the tools behind them. Recent work includes course publishing, retail checkout and bilingual websites.",
    },
    {
      question: "Can my team update the website?",
      answer:
        "Yes. For example, Monkey Adventures uses a content editor where staff can publish a new trip with its dates and photos.",
    },
    {
      question: "Do you build for phones?",
      answer:
        "Yes. I build responsive websites and apps for iOS and Android using Flutter and React Native.",
    },
    {
      question: "How can I get in touch?",
      answer:
        "Use the Contact icon on this desktop, or write to mirzaahmuzammil@gmail.com.",
    },
  ],
  projects: [
    {
      slug: "kelvora",
      title: "Kelvora",
      category: "Web design and development",
      year: "2026",
      summary:
        "Commercial kitchens, ventilation and fit-out work brought together on one website.",
      image: "/portfolio/kelvora.webp",
      url: "https://kelvora-website.vercel.app/",
      gallery: [
        {
          image: "/portfolio/kelvora.webp",
          caption: "Kelvora website overview",
        },
        {
          image: "/portfolio/kelvora-products.webp",
          caption: "Commercial kitchen equipment categories",
        },
        {
          image: "/portfolio/kelvora-mobile.webp",
          caption: "Kelvora homepage on a phone",
        },
      ],
      stack: ["Next.js", "TypeScript", "GSAP"],
      body: [
        "A kitchen project can involve equipment, air handling and the fit-out itself. Kelvora needed a site where someone looking for one service could see how the others fit around it.",
        "Each service has its own page. Product listings, technical guides and enquiry paths use the same navigation, so visitors can move from a broad question to a specific request.",
      ],
    },
    {
      slug: "the-analyst",
      title: "The Analyst",
      category: "Bilingual publishing",
      year: "2026",
      summary:
        "A personal site and publishing workspace for Fadil Musthafa, in English and Malayalam.",
      image: "/portfolio/fadil.webp",
      url: "https://fadil-personal-cms.vercel.app/en",
      gallery: [
        {
          image: "/portfolio/fadil.webp",
          caption: "The Analyst website overview",
        },
        {
          image: "/portfolio/analyst-home.webp",
          caption: "English homepage introduction",
        },
        {
          image: "/portfolio/analyst-malayalam.webp",
          caption: "Malayalam homepage on a phone",
        },
      ],
      stack: ["Next.js", "PostgreSQL", "CMS"],
      body: [
        "Fadil writes about people, psychology and work. His website places services, reader feedback and articles alongside an introduction to his practice.",
        "The publishing workspace keeps the two language versions editable. Fadil can update a page, add an article or change an image without editing the website’s code.",
      ],
    },
    {
      slug: "pluto",
      title: "Pluto",
      category: "Retail software",
      year: "2026",
      summary: "A checkout and stock workspace for ready-made garment shops.",
      image: "/portfolio/pluto.webp",
      url: "https://www.norbitsolutions.com/work/pluto",
      gallery: [
        {
          image: "/portfolio/pluto.webp",
          caption: "Retail checkout workspace",
        },
        {
          image: "/portfolio/pluto-mobile.webp",
          caption: "Product search on a phone using a test item",
        },
      ],
      stack: ["Flutter", "Node.js", "PostgreSQL"],
      body: [
        "This NorBit product connects a shop’s counter to its stock book. Cashiers can ring up a sale, while the owner has a record of purchases, returns and expenses.",
        "A return points back to the original bill. The record keeps the price the customer paid, even when someone changes the product’s price later.",
      ],
    },
    {
      slug: "p-desk",
      title: "P-Desk",
      category: "Clinical documentation",
      year: "2025",
      summary:
        "Intake forms, session notes and progress timelines for mental health practitioners.",
      image: "/portfolio/pdesk.webp",
      url: "https://pdesk.norbitsolutions.com/",
      gallery: [
        { image: "/portfolio/pdesk.webp", caption: "P-Desk website overview" },
        {
          image: "/portfolio/pdesk-intake.webp",
          caption: "Guided intake feature on the public website",
        },
        {
          image: "/portfolio/pdesk-templates.webp",
          caption: "Clinical documentation templates feature",
        },
      ],
      stack: ["Web app", "Guided intake", "Session history"],
      body: [
        "The first appointment and the next session ask different things of a practitioner. P-Desk includes a guided intake form for the first and a running history for later visits.",
        "Session notes save as the practitioner writes. The timeline brings those entries together so the next appointment can start from the last one.",
      ],
    },
    {
      slug: "orbit",
      title: "Orbit",
      category: "Social product",
      year: "2025",
      summary:
        "A nearby activity board for finding a game, a meetup or someone to join in.",
      image: "/portfolio/orbit.webp",
      url: "https://www.norbitsolutions.com/work/orbit",
      gallery: [
        { image: "/portfolio/orbit.webp", caption: "Orbit project identity" },
        {
          image: "/portfolio/orbit-case.webp",
          caption: "NorBit studio project overview",
        },
      ],
      stack: ["Activity discovery", "Host tools"],
      body: [
        "Orbit is a NorBit product for organising things people can do nearby. A host posts an activity, called a Pulse, so other people have a time, a place and a reason to join.",
        "Activities sit in categories such as sport, food and concerts. Hosts control participation from the same place they created the activity.",
      ],
    },
    {
      slug: "noor",
      title: "Noor",
      category: "Multilingual website",
      year: "2024",
      summary:
        "An English and French business website with scroll-led motion and page transitions.",
      image: "/portfolio/noor.webp",
      url: "https://societemnour.com/",
      gallery: [
        { image: "/portfolio/noor.webp", caption: "Noor website overview" },
        {
          image: "/portfolio/noor-collection.webp",
          caption: "Product categories on the French website",
        },
        {
          image: "/portfolio/noor-figures.webp",
          caption: "Company figures on the French website",
        },
      ],
      stack: ["Next.js", "GSAP", "i18n"],
      body: [
        "The site presents the business in both English and French. Each version needs to read naturally in its own language, even when a heading takes up a different amount of space.",
        "The page motion follows the reader through each section. Search-friendly pages carry the same material for visitors who arrive at an inner page first.",
      ],
    },
    {
      slug: "monkey-adventures",
      title: "Monkey Adventures",
      category: "Travel website",
      year: "2024",
      summary:
        "Trip and event pages that the adventure team can publish themselves.",
      image: "/portfolio/monkey-adventure.webp",
      url: "https://www.monkeyadventures.co.in/",
      gallery: [
        {
          image: "/portfolio/monkey-adventure.webp",
          caption: "Monkey Adventures website overview",
        },
        {
          image: "/portfolio/monkey-trek.webp",
          caption: "High-altitude trek on the homepage",
        },
        {
          image: "/portfolio/monkey-next.webp",
          caption: "Trip enquiry section",
        },
      ],
      stack: ["Next.js", "Payload CMS", "PostgreSQL"],
      body: [
        "The team needed a place to publish trips with dates, photos and practical details. Visitors also needed to know which trips were still ahead.",
        "The event editor keeps those details together in one record. Each event has a public page, while the listing distinguishes upcoming trips from past events.",
      ],
    },
    {
      slug: "learnspire",
      title: "Learnspire LMS",
      category: "Learning platform",
      year: "2024",
      summary:
        "A course website with a staff dashboard and a private lesson player for students.",
      image: "/portfolio/learnspire.webp",
      url: "https://www.learnspirepro.in/",
      gallery: [
        {
          image: "/portfolio/learnspire.webp",
          caption: "Learnspire website overview",
        },
        {
          image: "/portfolio/learnspire-courses.webp",
          caption: "ACCA course catalogue",
        },
        {
          image: "/portfolio/learnspire-enrolment.webp",
          caption: "Course enquiry section",
        },
      ],
      stack: ["Next.js", "AdonisJS", "MySQL", "Mux"],
      body: [
        "Staff organise each course into chapters and lessons and enrol students from a dashboard. Students see the courses assigned to them in their own portal.",
        "A lesson can contain video, text or a PDF. When a student opens a video, the service checks their enrolment before issuing a playback link.",
      ],
    },
    {
      slug: "textiles-crm",
      title: "Textiles CRM",
      category: "Retail dashboard",
      year: "2024",
      summary:
        "One daily workspace for cash, purchases, expenses and staff activity.",
      image: "/portfolio/textiles-crm.webp",
      url: "https://www.norbitsolutions.com/work/textiles-crm",
      gallery: [
        {
          image: "/portfolio/textiles-crm.webp",
          caption: "Textiles CRM project overview",
        },
        {
          image: "/portfolio/textiles-dashboard.webp",
          caption: "Daily balances and shortcuts in the retail dashboard",
        },
      ],
      stack: ["Web app", "Business dashboards"],
      body: [
        "A textile shop deals with cash and UPI payments, supplier purchases and staff expenses throughout the day. The dashboard brings the current balances and the common tasks onto one screen.",
        "Shortcuts lead straight to recording a purchase, an expense or a salary payment. At closing time the manager can review the day from the same workspace.",
      ],
    },
    {
      slug: "happy-trading",
      title: "Happy Trading",
      category: "Shop management",
      year: "2024",
      summary:
        "A browser-based shop manager for stock, sales, accounts and leads.",
      image: "/portfolio/happy-trading.webp",
      url: "https://www.norbitsolutions.com/work/happy-trading",
      gallery: [
        {
          image: "/portfolio/happy-trading.webp",
          caption: "Happy Trading shop dashboard",
        },
        {
          image: "/portfolio/happy-case.webp",
          caption: "Happy Trading studio case study on a phone",
        },
      ],
      stack: ["Progressive web app", "Offline access"],
      body: [
        "Happy Trading is a NorBit shop management project. It puts inventory, sales and customer leads in a browser app that staff can use across devices.",
        "Its dashboard shows current stock and revenue alongside leads that need a follow-up. An offline-first approach supports shops working with patchy connections.",
      ],
    },
  ],
  services: [
    {
      title: "Websites",
      summary:
        "Responsive websites for people reading on a phone or sitting at a desk.",
      items: [
        "React and Next.js",
        "Responsive layouts",
        "Search and sharing setup",
        "Scroll and hover motion",
      ],
    },
    {
      title: "Mobile apps",
      summary:
        "Apps for iOS and Android, from a shop floor to a student’s phone.",
      items: [
        "Flutter",
        "React Native",
        "iOS and Android",
        "Firebase integration",
      ],
    },
    {
      title: "Backend and APIs",
      summary:
        "The parts of an app that check sign-ins, save records and serve data to screens.",
      items: [
        "Node.js and Express",
        "REST and GraphQL",
        "MongoDB and SQL",
        "Authentication and validation",
      ],
    },
    {
      title: "Content systems",
      summary:
        "Editing tools for teams that publish articles, trips, products or lessons.",
      items: [
        "Payload CMS",
        "Admin dashboards",
        "Multilingual pages",
        "Publishing workflows",
      ],
    },
  ],
  experience: [
    {
      company: "EduInUk",
      role: "Full Stack Developer",
      location: "London, UK",
      period: "July 2026 to present",
      highlights: [
        "Rebuilt client websites in Next.js and delivered marketing sites in Webflow so teams could update their own content.",
        "Built APIs in Node.js and Express and worked with designers and product teams from the database through to the interface.",
      ],
    },
    {
      company: "IOTICS Middle East",
      role: "Front End Developer",
      period: "October 2023 to March 2026",
      highlights: [
        "Built React and Next.js sites, shared interface components across projects and integrated the Instagram and Facebook APIs.",
        "Shipped Flutter apps for iOS and Android and managed web releases on Vercel.",
      ],
    },
  ],
};

export function getPortfolio(): Portfolio {
  return portfolio;
}
