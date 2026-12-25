import type { Env } from "./env";
import { ROOM_ID_RE } from "../../../src/lib/chat/protocol";

export { ChatRoom } from "./room";

/** 허용 Origin 판단. 목록이 비어 있으면 localhost만 허용(실수로 열어 두지 않게) */
export function originAllowed(origin: string | null, list: string | undefined): boolean {
  if (!origin) return false;
  const allowed = (list ?? "")
    .split(",")
    .map((s) => s.trim().replace(/\/$/, ""))
    .filter(Boolean);
  if (allowed.length === 0) return /^https?:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/.test(origin);
  return allowed.includes(origin.replace(/\/$/, "")) || allowed.includes("*");
}

/** 길이가 달라도 시간이 같게 걸리는 비교 */
function safeEqual(a: string, b: string): boolean {
  const ea = new TextEncoder().encode(a);
  const eb = new TextEncoder().encode(b);
  let diff = ea.length ^ eb.length;
  for (let i = 0; i < Math.max(ea.length, eb.length); i++) diff |= (ea[i] ?? 0) ^ (eb[i] ?? 0);
  return diff === 0;
}

function json(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), { status, headers: { "content-type": "application/json; charset=utf-8" } });
}

/**
 * 주소:
 *   GET    /health                              살아 있는지
 *   GET    /rooms/:room/ws                      WebSocket 입장(Origin 검사)
 *   POST   /rooms/:room/admin/clear             방 비우기(관리자)
 *   DELETE /rooms/:room/admin/messages/:id      메시지 지우기(관리자)
 *   GET    /rooms/:room/admin/stats             접속자·메시지 수(관리자)
 * 관리자 주소는 ADMIN_TOKEN secret이 있을 때만 열리고, Authorization: Bearer <토큰>이 맞아야 합니다.
 */
export default {
  async fetch(request: Request, env: Env): Promise<Response> {
    const url = new URL(request.url);
    const parts = url.pathname.split("/").filter(Boolean);

    if (parts.length === 1 && parts[0] === "health") return new Response("ok");

    if (parts[0] !== "rooms" || !parts[1] || !ROOM_ID_RE.test(parts[1])) return new Response("Not found", { status: 404 });
    const room = env.CHAT_ROOM.get(env.CHAT_ROOM.idFromName(parts[1]));

    if (parts.length === 3 && parts[2] === "ws") {
      if (request.method !== "GET") return new Response("Method not allowed", { status: 405 });
      if (!originAllowed(request.headers.get("Origin"), env.ALLOWED_ORIGINS)) return new Response("Forbidden origin", { status: 403 });
      if (request.headers.get("Upgrade")?.toLowerCase() !== "websocket") return new Response("Expected WebSocket", { status: 426 });
      const headers = new Headers(request.headers);
      headers.set("x-chat-ip", request.headers.get("CF-Connecting-IP") ?? "");
      return room.fetch(new Request(request.url, { headers }));
    }

    if (parts[2] === "admin") {
      if (!env.ADMIN_TOKEN) return new Response("Not found", { status: 404 });
      const auth = request.headers.get("Authorization") ?? "";
      if (!safeEqual(auth, `Bearer ${env.ADMIN_TOKEN}`)) return new Response("Unauthorized", { status: 401 });
      if (parts.length === 4 && parts[3] === "clear" && request.method === "POST") return json({ cleared: await room.clear() });
      if (parts.length === 4 && parts[3] === "stats" && request.method === "GET") return json(await room.stats());
      if (parts.length === 5 && parts[3] === "messages" && request.method === "DELETE") {
        const ok = await room.deleteMessage(decodeURIComponent(parts[4]));
        return json({ deleted: ok }, ok ? 200 : 404);
      }
    }
    return new Response("Not found", { status: 404 });
  },
} satisfies ExportedHandler<Env>;
