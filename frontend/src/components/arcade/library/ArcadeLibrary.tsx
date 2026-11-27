import Link from "next/link";
import Image from "next/image";
import type { ArcadeGame } from "@/lib/api/arcade";

export function ArcadeLibrary({ games }: { games: ArcadeGame[] }) {
  return (
    <section className="arcade-library">
      <h1>Arcade</h1>
      <nav aria-label="Choose a game" className="game-shelf">
        {games.map((game) => (
          <Link className="game-tile" key={game.id} href={"/arcade/" + game.id}>
            <Image
              src={"/arcade/" + game.id + ".png"}
              width={320}
              height={180}
              alt=""
            />
            <h2>{game.title}</h2>
            <p>{game.description}</p>
          </Link>
        ))}
      </nav>
      <Link className="action" href="/work">
        View my work
      </Link>
    </section>
  );
}
