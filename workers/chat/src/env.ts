import type { ChatRoom } from "./room";

export interface Env {
  CHAT_ROOM: DurableObjectNamespace<ChatRoom>;
  /** 허용할 프론트 Origin 목록(쉼표 구분) */
  ALLOWED_ORIGINS?: string;
  /** 관리자 엔드포인트용 비밀값. secret으로만 넣고, 없으면 관리자 엔드포인트는 404 */
  ADMIN_TOKEN?: string;
}
