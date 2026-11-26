import { notFound } from "next/navigation";
import { ArcadePlayer } from "@/components/arcade/player/ArcadePlayer";
import { getArcade } from "@/lib/api/arcade";

type Props = { params: Promise<{ game: string }> };
export function generateStaticParams() {
  return getArcade().map(({ id }) => ({ game: id }));
}
export async function generateMetadata({ params }: Props) {
  const { game } = await params;
  return { title: getArcade().find((item) => item.id === game)?.title };
}
export default async function GamePage({ params }: Props) {
  const { game } = await params;
  const entry = getArcade().find((item) => item.id === game);
  if (!entry) notFound();
  return <ArcadePlayer game={entry} />;
}
