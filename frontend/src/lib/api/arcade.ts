export type ArcadeGame = {
  id: "drive" | "snake" | "blocks";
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
];

export function getArcade(): ArcadeGame[] {
  return games;
}
