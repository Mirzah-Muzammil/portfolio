import Link from "next/link";
import { AppWindow } from "@/components/shared/window/AppWindow";
import type { ArcadeGame } from "@/lib/api/arcade";
import { BlocksGame } from "../blocks/BlocksGame";
import { DriveGame } from "../drive/DriveGame";
import { KannurGame } from "../kannur/KannurGame";
import { SnakeGame } from "../snake/SnakeGame";

const games = {
  drive: DriveGame,
  snake: SnakeGame,
  blocks: BlocksGame,
  kannur: KannurGame,
};
export function ArcadePlayer({ game }: { game: ArcadeGame }) {
  const Game = games[game.id];
  return (
    <AppWindow
      label="Arcade"
      detail={game.title}
      parent="/arcade"
      status={game.title}
    >
      <section className="arcade-player">
        <div className="player-heading">
          <h1>{game.title}</h1>
          <nav aria-label="Game navigation">
            <Link href="/arcade">All games</Link>
            <Link href="/work">View my work</Link>
          </nav>
        </div>
        <div className="game-stage">
          <Game />
        </div>
      </section>
    </AppWindow>
  );
}
