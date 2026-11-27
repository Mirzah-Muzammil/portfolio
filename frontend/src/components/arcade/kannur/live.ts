// Live visitors. With NEXT_PUBLIC_SUPABASE_URL and NEXT_PUBLIC_SUPABASE_ANON_KEY
// set, everyone on the site shares one Supabase Realtime broadcast channel.
// Without them, tabs in the same browser still see each other, which keeps
// local testing honest. Nothing is stored: positions and chat only fly past.

import type { Proof } from "./owner";

export type Visitor = {
  id: string;
  name: string;
  shirt: string;
  x: number;
  y: number;
  riding: boolean;
  // Only Mirzah's devices send this; others check it before trusting it.
  owner?: Proof;
};
export type Message =
  | { type: "pos"; from: Visitor }
  // A message to everyone, or to one person when "to" is set.
  | { type: "chat"; from: Visitor; text: string; to?: string }
  | { type: "bye"; id: string };

export type Live = {
  online: boolean;
  send: (message: Message) => void;
  close: () => void;
};

const SUPABASE_URL = process.env.NEXT_PUBLIC_SUPABASE_URL;
const KEY = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
const TOPIC = "realtime:kannur-trip";

export function connect(onMessage: (message: Message) => void): Live {
  if (!SUPABASE_URL || !KEY) return local(onMessage);
  let socket: WebSocket | undefined;
  let ref = 0;
  let beat: ReturnType<typeof setInterval> | undefined;
  let retry: ReturnType<typeof setTimeout> | undefined;
  let closed = false;
  const live: Live = {
    online: false,
    send(message) {
      if (socket?.readyState !== WebSocket.OPEN) return;
      socket.send(
        JSON.stringify({
          topic: TOPIC,
          event: "broadcast",
          payload: { type: "broadcast", event: "trip", payload: message },
          ref: String(++ref),
        }),
      );
    },
    close() {
      closed = true;
      clearInterval(beat);
      clearTimeout(retry);
      socket?.close();
    },
  };
  // Supabase Realtime speaks the Phoenix channel protocol over a WebSocket.
  const open = () => {
    const ws = new WebSocket(
      SUPABASE_URL.replace(/^http/, "ws") +
        "/realtime/v1/websocket?apikey=" +
        encodeURIComponent(KEY) +
        "&vsn=1.0.0",
    );
    socket = ws;
    ws.onopen = () => {
      ws.send(
        JSON.stringify({
          topic: TOPIC,
          event: "phx_join",
          payload: {
            config: {
              broadcast: { self: false, ack: false },
              presence: { key: "" },
              private: false,
            },
            access_token: KEY,
          },
          ref: String(++ref),
        }),
      );
      beat = setInterval(
        () =>
          ws.send(
            JSON.stringify({
              topic: "phoenix",
              event: "heartbeat",
              payload: {},
              ref: String(++ref),
            }),
          ),
        25000,
      );
    };
    ws.onmessage = (event) => {
      const data = JSON.parse(event.data);
      if (data.event === "phx_reply" && data.topic === TOPIC)
        live.online = data.payload?.status === "ok";
      if (data.event === "broadcast" && data.payload?.event === "trip")
        onMessage(data.payload.payload as Message);
    };
    ws.onclose = () => {
      live.online = false;
      clearInterval(beat);
      if (!closed) retry = setTimeout(open, 3000);
    };
  };
  open();
  return live;
}

function local(onMessage: (message: Message) => void): Live {
  if (typeof BroadcastChannel === "undefined")
    return { online: false, send() {}, close() {} };
  const channel = new BroadcastChannel("kannur-trip");
  channel.onmessage = (event) => onMessage(event.data as Message);
  return {
    online: true,
    send: (message) => channel.postMessage(message),
    close: () => channel.close(),
  };
}

export const liveIsGlobal = Boolean(SUPABASE_URL && KEY);
