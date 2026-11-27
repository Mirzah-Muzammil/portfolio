import { ArcadeWindow } from "@/components/arcade/window/ArcadeWindow";
import { getArcade } from "@/lib/api/arcade";

export default function ArcadeLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return <ArcadeWindow games={getArcade()}>{children}</ArcadeWindow>;
}
