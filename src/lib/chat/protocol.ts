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
  /** 보낸 연결(아바타) ID. 말풍선을 그 아바타 위에 띄우는 데 씀 */
  sid?: string;
};

/** 걷기 상태: 0 서 있음, 1 걷기, 2 달리기 */
export type MoveState = 0 | 1 | 2;

/** 마을에 보이는 사람 한 명(연결 하나). 채팅에 입장하고 위치를 보낸 사람만 */
export type Person = { sid: string; uid: string; nick: string; country: string; x: number; z: number; yaw: number; m: MoveState };

/** 위치 묶음 한 칸: [sid, x, z, yaw, m] */
export type Move = [string, number, number, number, MoveState];

/** 클라이언트 → 서버 */
export type ClientFrame =
  | { type: "join"; nick: string; country: string; clientId: string }
  | { type: "say"; text: string }
  | { type: "ping" }
  /** 입장하지 않고 마을의 다른 사람만 보기(아바타 목록·위치·말풍선을 받음) */
  | { type: "watch" }
  /** 내 위치. in=true면 건물 안이라 다른 사람에게는 숨김 */
  | { type: "pos"; x: number; z: number; yaw: number; m: MoveState; in?: boolean }
  /** 마을에서 내 아바타 빼기(채팅은 그대로) */
  | { type: "leave" }
  /** 입장하지 않고 보는 사람이 지금 보는 곳(가까운 사람 위치만 받으려고, 몇 초에 한 번) */
  | { type: "view"; x: number; z: number };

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
  | { type: "welcome"; you: { uid: string; sid: string; nick: string; country: string }; history: ChatMessage[]; online: number; people: Person[] }
  | { type: "hello"; sid: string; people: Person[]; online: number }
  | { type: "pjoin"; p: Person }
  | { type: "pleave"; sid: string }
  | { type: "moves"; l: Move[] }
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

/** 마을 경계(src/lib/world/layout.ts의 BOUNDARY와 같음). 이 밖의 좌표는 서버가 버림 */
export const WORLD_BOUND = 45.5;
/** 위치는 사람마다 1초에 10번까지 */
export const POS_PER_SEC = 10;
/** 달리기(7.6m/s)에 여유를 둔 최고 속도. 이보다 빠른 이동은 순간이동으로 보고 버림 */
export const MAX_SPEED = 12;
/** 순간이동 판단에 더해 주는 여유 거리(m) */
export const MOVE_SLACK = 1.5;
/**
 * 내 위치를 보내는 간격. 사람이 많을수록 늘려 방 하나(Durable Object 하나)가 받는 양을
 * 초당 1,000건(Cloudflare가 객체 하나에 권하는 상한) 아래로 유지. 받는 쪽 보간 지연도 이에 맞춰 늘어남
 */
export function posIntervalMs(online: number): number {
  if (online <= 50) return 125;
  if (online <= 100) return 200;
  if (online <= 160) return 300;
  if (online <= 220) return 400;
  return online <= 300 ? 600 : 800;
}

/** 서버가 위치를 모아 보내는 간격 */
export const MOVE_FLUSH_MS = 100;

/** 서버로 오는 원시 프레임 크기 상한(바이트 수 대신 글자 수로 넉넉히) */
export const MAX_FRAME_CHARS = 2048;
