/**
 * 광장 채팅 주고받는 메시지 형식. 프론트(src/lib/chat)와 Worker(workers/chat)가 같이 씁니다.
 * 외부 라이브러리를 쓰지 않는 순수 타입·상수만 둡니다.
 */

/** 서버가 방송하는 메시지 하나 */
export type ChatMessage = {
  id: string;
  /** 보낸 사람 표시용 ID(브라우저 고유값의 해시). 내 메시지 정렬에만 씀 */
  uid: string;
  nick: string;
  /** 나라 코드(src/lib/seoul/countries의 code, 모르면 XX) */
  country: string;
  text: string;
  /** 서버가 받은 시각(ms) */
  at: number;
};

/** 클라이언트 → 서버 */
export type ClientFrame =
  | { type: "join"; nick: string; country: string; clientId: string }
  | { type: "say"; text: string }
  | { type: "ping" };

/** 거절 이유 */
export type ErrorCode =
  | "bad_frame"
  | "not_joined"
  | "nick_length"
  | "nick_chars"
  | "nick_banned"
  | "bad_country"
  | "empty"
  | "length"
  | "link"
  | "phone"
  | "banned"
  | "dup"
  | "rate"
  | "muted";

/** 서버 → 클라이언트 */
export type ServerFrame =
  | { type: "welcome"; you: { uid: string; nick: string; country: string }; history: ChatMessage[]; online: number }
  | { type: "msg"; m: ChatMessage }
  | { type: "presence"; online: number }
  | { type: "delete"; id: string }
  | { type: "clear" }
  | { type: "error"; code: ErrorCode; retryIn?: number }
  | { type: "pong" };

/** 잠든 채팅방을 깨우지 않고 런타임이 바로 답하는 핑·퐁 문자열 */
export const PING = '{"type":"ping"}';
export const PONG = '{"type":"pong"}';

/** 방 ID 규칙: 지금은 plaza 하나, 나중에 구역별 방(myeongdong 등)으로 나눌 수 있게 */
export const DEFAULT_ROOM = "plaza";
export const ROOM_ID_RE = /^[a-z0-9-]{1,32}$/;

/** 서버로 오는 원시 프레임 크기 상한(바이트 수 대신 글자 수로 넉넉히) */
export const MAX_FRAME_CHARS = 2048;
