import { AppWindow } from "@/components/shared/window/AppWindow";
import { TvControls } from "@/components/settings/controls/TvControls";
import { getTvSettings } from "@/lib/api/tv-settings";

export const metadata = { title: "TV Settings" };

export default function SettingsPage() {
  return (
    <AppWindow label="Settings" status="Saved on this device">
      <TvControls defaults={getTvSettings()} />
    </AppWindow>
  );
}
