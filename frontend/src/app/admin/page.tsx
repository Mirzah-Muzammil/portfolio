import { AdminLogin } from "@/components/admin/AdminLogin";
import { AppWindow } from "@/components/shared/window/AppWindow";
import { getArcade } from "@/lib/api/arcade";

export const metadata = {
  title: "Admin",
  robots: { index: false, follow: false },
};

export default function AdminPage() {
  const game = getArcade().find((item) => item.id === "kannur");
  return (
    <AppWindow label="Admin" status="Mirzah only">
      <AdminLogin game={"/arcade/" + game?.id + "/"} />
    </AppWindow>
  );
}
