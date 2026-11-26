import { Wallpaper } from "@/components/home/wallpaper/Wallpaper";
import { getPortfolio } from "@/lib/api/portfolio";

export default function Home() {
  const { name, intro } = getPortfolio();
  return <Wallpaper name={name} intro={intro} />;
}
