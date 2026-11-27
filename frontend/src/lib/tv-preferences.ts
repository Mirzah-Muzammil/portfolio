import { getTvSettings, type TvSettings } from "./api/tv-settings";

const key = "tv-preferences";

export function readPreferences(): TvSettings {
  const defaults = getTvSettings();
  try {
    const saved = JSON.parse(localStorage.getItem(key) || "{}");
    return {
      time: /^([01]\d|2[0-3]):[0-5]\d$/.test(saved.time) ? saved.time : null,
      brightness:
        Number.isInteger(saved.brightness) &&
        saved.brightness >= 60 &&
        saved.brightness <= 120
          ? saved.brightness
          : defaults.brightness,
      scanlines: saved.scanlines !== false,
    };
  } catch {
    return defaults;
  }
}

export function savePreferences(settings: TvSettings) {
  localStorage.setItem(key, JSON.stringify(settings));
  window.dispatchEvent(new Event(key));
}

export function watchPreferences(update: () => void) {
  const stored = (event: StorageEvent) => {
    if (event.key === key || event.key === null) update();
  };
  window.addEventListener(key, update);
  window.addEventListener("storage", stored);
  return () => {
    window.removeEventListener(key, update);
    window.removeEventListener("storage", stored);
  };
}

export function roomTime(time: string | null) {
  return (
    time ??
    new Date().toLocaleTimeString("en-GB", {
      hour: "2-digit",
      minute: "2-digit",
    })
  );
}
