export type ArcadeGame = {
  id: "drive" | "snake" | "blocks" | "kannur";
  title: string;
  description: string;
};

const games: ArcadeGame[] = [
  {
    id: "drive",
    title: "Night Drive",
    description: "Switch lanes and dodge traffic.",
  },
  {
    id: "snake",
    title: "Snake",
    description: "Eat the fruit. Watch your tail.",
  },
  {
    id: "blocks",
    title: "Falling Blocks",
    description: "Rotate the pieces and clear full rows.",
  },
  {
    id: "kannur",
    title: "Kannur Trip",
    description: "Ride the buses around real Kannur and meet other visitors.",
  },
];

export function getArcade(): ArcadeGame[] {
  return games;
}
