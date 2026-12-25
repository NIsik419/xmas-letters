import { DEFAULT_ROOM, ROOM_ID_RE } from "./protocol";

/**
 * 채팅 서버 주소(빌드할 때 NEXT_PUBLIC_CHAT_WS_URL로 넣음). 예: wss://chat.example.com, 로컬은 ws://localhost:8787
 * 비어 있으면 채팅 버튼 자체를 숨겨 지금 배포본이 그대로 동작합니다.
 */
export function chatBaseUrl(raw: string | undefined = process.env.NEXT_PUBLIC_CHAT_WS_URL): string {
  const v = (raw ?? "").trim().replace(/\/+$/, "");
  return /^wss?:\/\/[^\s/]+/.test(v) ? v : "";
}

export function chatRoomUrl(base: string, room: string = DEFAULT_ROOM): string {
  if (!base || !ROOM_ID_RE.test(room)) return "";
  return `${base}/rooms/${room}/ws`;
}
