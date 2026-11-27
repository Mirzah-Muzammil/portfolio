"use client";

import { usePathname } from "next/navigation";
import type { ArcadeGame } from "@/lib/api/arcade";
import { AppWindow } from "@/components/shared/window/AppWindow";

// One Arcade window for the list and every game, so picking a game grows the
// same window to full screen instead of opening a new one.
export function ArcadeWindow({
  games,
  children,
}: {
  games: ArcadeGame[];
  children: React.ReactNode;
}) {
  const id = usePathname().split("/").filter(Boolean)[1];
  const game = games.find((item) => item.id === id);
  return (
    <AppWindow
      label="Arcade"
      detail={game?.title}
      // Closing a game goes back to the list; closing the list, to the desktop.
      parent={game ? "/arcade" : "/"}
      status={game?.title ?? games.length + " games"}
    >
      {children}
    </AppWindow>
  );
}
