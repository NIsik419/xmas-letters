import { SELF } from "cloudflare:test";
import type { ServerFrame } from "../../../src/lib/chat/protocol";

export const ORIGIN = "http://localhost:3000";

export type Conn = {
  ws: WebSocket;
  frames: ServerFrame[];
  next: (pred?: (f: ServerFrame) => boolean, ms?: number) => Promise<ServerFrame>;
  send: (o: unknown) => void;
  close: () => void;
};

let counter = 0;

export async function connect(room = "plaza", origin: string | null = ORIGIN): Promise<Conn> {
  const headers: Record<string, string> = { Upgrade: "websocket" };
  if (origin) headers.Origin = origin;
  const res = await SELF.fetch(`http://chat.test/rooms/${room}/ws`, { headers });
  if (!res.webSocket) throw new Error(`no websocket: ${res.status}`);
  const ws = res.webSocket;
  ws.accept();
  const frames: ServerFrame[] = [];
  const waiters: { pred: (f: ServerFrame) => boolean; resolve: (f: ServerFrame) => void }[] = [];
  let read = 0;
  ws.addEventListener("message", (e) => {
    const f = JSON.parse(e.data as string) as ServerFrame;
    frames.push(f);
    const i = waiters.findIndex((w) => w.pred(f));
    if (i >= 0) {
      const [w] = waiters.splice(i, 1);
      read = frames.length;
      w.resolve(f);
    }
  });
  return {
    ws,
    frames,
    send: (o) => ws.send(typeof o === "string" ? o : JSON.stringify(o)),
    close: () => ws.close(1000, "done"),
    next: (pred = () => true, ms = 2000) =>
      new Promise<ServerFrame>((resolve, reject) => {
        const found = frames.slice(read).find(pred);
        if (found) {
          read = frames.indexOf(found, read) + 1;
          return resolve(found);
        }
        const t = setTimeout(() => reject(new Error("timeout waiting for frame; got " + JSON.stringify(frames.slice(-3)))), ms);
        waiters.push({ pred, resolve: (f) => (clearTimeout(t), resolve(f)) });
      }),
  };
}

export async function join(conn: Conn, nick: string, country = "US", clientId?: string) {
  conn.send({ type: "join", nick, country, clientId: clientId ?? `client-${++counter}-${Math.random().toString(36).slice(2, 10)}` });
  return conn.next((f) => f.type === "welcome" || f.type === "error");
}

export const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));
