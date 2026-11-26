import { ArcadeLibrary } from "@/components/arcade/library/ArcadeLibrary";
import { getArcade } from "@/lib/api/arcade";

export const metadata = { title: "Arcade" };
export default function ArcadePage() {
  return <ArcadeLibrary games={getArcade()} />;
}
