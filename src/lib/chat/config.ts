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

/**
 * 마을 아바타 동기화 스위치. 채팅 서버 주소가 있을 때만 켜지고, 문제가 생기면 이 값을 false로 바꾸면
 * 채팅은 그대로 두고 아바타만 끕니다. 주소 끝에 ?presence=0을 붙여도 그 화면에서만 꺼짐(점검용).
 */
export const PRESENCE_ENABLED = true;

export function presenceOn(search: string = (globalThis as { location?: { search: string } }).location?.search ?? ""): boolean {
  if (!PRESENCE_ENABLED) return false;
  return new URLSearchParams(search).get("presence") !== "0";
}
