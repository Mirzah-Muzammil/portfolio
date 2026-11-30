"use client";

import { useSyncExternalStore } from "react";

type Station = { name: string; url_resolved: string; codec: string };
type Radio = {
  on: boolean;
  muted: boolean;
  channel: number;
  label: string;
  count: number;
};

// Radio Browser is a free, keyless directory of internet radio streams.
const MIRRORS = ["de1", "nl1", "at1"];
const CHANNELS = 6;

// One radio for the whole room: it keeps playing while you use the monitor,
// and its mute knob is its own, separate from the monitor's speaker.
let state: Radio = {
  on: false,
  muted: false,
  channel: 0,
  label: "",
  count: CHANNELS,
};
const listeners = new Set<() => void>();
let stations: Promise<Station[]> | undefined;
let music: HTMLAudioElement | undefined;
let sweep: HTMLAudioElement | undefined;
let attempt = 0;

function set(next: Partial<Radio>) {
  state = { ...state, ...next };
  listeners.forEach((fn) => fn());
}

function malayalamStations() {
  stations ??= (async () => {
    for (const mirror of MIRRORS) {
      try {
        const res = await fetch(
          "https://" +
            mirror +
            ".api.radio-browser.info/json/stations/bylanguage/malayalam?hidebroken=true&order=clickcount&reverse=true&limit=30",
        );
        if (!res.ok) continue;
        const list: Station[] = await res.json();
        // Plain HTTPS MP3/AAC streams play in every browser; HLS playlists do not.
        const playable = list.filter(
          (s) =>
            s.url_resolved.startsWith("https://") &&
            !s.url_resolved.includes(".m3u8") &&
            /^(MP3|AAC)$/i.test(s.codec),
        );
        set({ count: Math.min(CHANNELS, playable.length) || CHANNELS });
        return playable.slice(0, CHANNELS);
      } catch {}
    }
    stations = undefined;
    return [];
  })();
  return stations;
}

function players() {
  if (!music) {
    music = new Audio();
    music.preload = "none";
    music.volume = 0.4;
    sweep = new Audio("/audio/radio-ident.mp3");
    sweep.preload = "none";
    sweep.volume = 0.25;
    try {
      set({ muted: localStorage.getItem("radio-muted") === "on" });
    } catch {}
  }
  music.muted = state.muted;
  sweep!.muted = state.muted;
  return { music, sweep: sweep! };
}

function startsPlaying(audio: HTMLAudioElement, src: string) {
  return new Promise<boolean>((resolve) => {
    const done = (ok: boolean) => {
      clearTimeout(timer);
      audio.removeEventListener("playing", yes);
      audio.removeEventListener("error", no);
      resolve(ok);
    };
    const yes = () => done(true);
    const no = () => done(false);
    const timer = setTimeout(no, 7000);
    audio.addEventListener("playing", yes);
    audio.addEventListener("error", no);
    audio.src = src;
    audio.play().catch(no);
  });
}

function silence(audio: HTMLAudioElement) {
  audio.pause();
  audio.removeAttribute("src");
  audio.load();
}

async function tuneTo(channel: number) {
  const run = ++attempt;
  const { music, sweep } = players();
  silence(music);
  set({ on: true, channel, label: "Tuning…" });
  sweep.currentTime = 0;
  void sweep.play().catch(() => {});
  const list = await malayalamStations();
  // A dead station is skipped, the way static gives way to the next channel.
  for (let step = 0; step < list.length; step++) {
    if (run !== attempt) return;
    const index = (channel + step) % list.length;
    set({ channel: index, label: "Tuning…" });
    if (await startsPlaying(music, list[index].url_resolved)) {
      if (run !== attempt) return;
      sweep.pause();
      set({ label: list[index].name.trim() });
      return;
    }
  }
  if (run === attempt) set({ label: "No signal" });
}

function powerOff() {
  attempt++;
  const { music, sweep } = players();
  sweep.pause();
  silence(music);
  set({ on: false, label: "" });
}

// Any knob wakes the radio; only the power switch turns it off.
function switchOn() {
  if (!state.on) void tuneTo(state.channel);
}

function togglePower() {
  if (state.on) powerOff();
  else switchOn();
}

function nextChannel() {
  if (!state.on) return switchOn();
  void tuneTo((state.channel + 1) % state.count);
}

function toggleMute() {
  if (!state.on) {
    if (state.muted) setMuted(false);
    return switchOn();
  }
  setMuted(!state.muted);
}

function setMuted(muted: boolean) {
  set({ muted });
  players();
  try {
    localStorage.setItem("radio-muted", muted ? "on" : "off");
  } catch {}
}

const subscribe = (fn: () => void) => {
  listeners.add(fn);
  return () => listeners.delete(fn);
};

export function DeskRadio({ disabled }: { disabled: boolean }) {
  const radio = useSyncExternalStore(
    subscribe,
    () => state,
    () => state,
  );
  const text =
    "CH " +
    (radio.channel + 1) +
    " · " +
    radio.label +
    (radio.muted ? " · muted" : "");
  const playing =
    radio.on && radio.label !== "Tuning…" && radio.label !== "No signal";
  return (
    <div
      className="desk-radio"
      data-on={radio.on}
      data-playing={playing && !radio.muted}
    >
      <button
        type="button"
        className="radio-body"
        aria-label="Play the desk radio"
        aria-pressed={radio.on}
        title={radio.on ? text : "Play Malayalam radio"}
        disabled={disabled}
        onClick={switchOn}
      >
        <span className="radio-dial" aria-hidden="true">
          {radio.on ? (
            <span className="radio-station">
              <span className="radio-scroll" data-long={text.length > 18}>
                {text}
              </span>
            </span>
          ) : (
            <span className="radio-station radio-invitation">
              Click me to<br />turn me on
            </span>
          )}
        </span>
      </button>
      <button
        type="button"
        className="radio-knob radio-tune"
        aria-label="Next radio channel"
        title="Next channel"
        disabled={disabled}
        onClick={nextChannel}
      />
      <button
        type="button"
        className="radio-knob radio-mute"
        aria-label="Mute the radio"
        aria-pressed={radio.muted}
        title={radio.muted ? "Unmute the radio" : "Mute the radio"}
        disabled={disabled}
        onClick={toggleMute}
      />
      <button
        type="button"
        className="radio-switch"
        aria-label="Radio power switch"
        aria-pressed={radio.on}
        title={radio.on ? "Switch the radio off" : "Switch the radio on"}
        disabled={disabled}
        onClick={togglePower}
      />
    </div>
  );
}
