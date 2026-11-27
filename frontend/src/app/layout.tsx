import type { Metadata } from "next";
import { getPortfolio } from "@/lib/api/portfolio";
import { DesktopIcons } from "@/components/shared/desktop/DesktopIcons";
import { MonitorFrame } from "@/components/shared/monitor/MonitorFrame";
import { Taskbar } from "@/components/shared/taskbar/Taskbar";
import "@/styles/desktop.css";
import "@/styles/monitor.css";
import "@/styles/windows.css";
import "@/styles/arcade.css";

export const metadata: Metadata = {
  title: {
    default: "Mirzah Muzammil | TV Portfolio",
    template: "%s | Mirzah Muzammil",
  },
  description:
    "Explore Mirzah Muzammil’s projects, experience and CV on a working retro computer.",
  icons: { icon: "/icons/work.svg" },
};
export default function RootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  const portfolio = getPortfolio();
  return (
    <html
      lang="en"
      data-camera="room"
      data-intro="start"
      data-scene=""
      data-loading=""
    >
      <head>
        <link rel="preload" as="image" href="/crt/room-5504.webp" />
        <link rel="preload" as="image" href="/crt/room-light-5504.webp" />
        <link
          rel="preload"
          as="font"
          type="font/woff2"
          crossOrigin="anonymous"
          href="/fonts/jersey-10-400.woff2"
        />
        <link
          rel="preload"
          as="font"
          type="font/woff2"
          crossOrigin="anonymous"
          href="/fonts/chivo-mono-500.woff2"
        />
        <noscript>
          <style>
            {
              ":root[data-loading] .monitor {visibility:visible} .room-art button {display:none}"
            }
          </style>
        </noscript>
      </head>
      <body>
        <MonitorFrame
          projectPaths={portfolio.projects.map(
            (project) => "/work/" + project.slug + "/",
          )}
        >
          <DesktopIcons cv={portfolio.cv} />
          {children}
          <Taskbar
            documents={Object.fromEntries([
              ...portfolio.projects.map((p) => ["/work/" + p.slug, p.title]),
            ])}
          />
        </MonitorFrame>
      </body>
    </html>
  );
}
