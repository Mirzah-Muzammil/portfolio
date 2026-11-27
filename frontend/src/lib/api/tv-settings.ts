export interface TvSettings {
  time: string | null;
  brightness: number;
  scanlines: boolean;
}

export function getTvSettings(): TvSettings {
  return { time: null, brightness: 100, scanlines: true };
}
