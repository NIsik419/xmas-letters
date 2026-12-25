/** 채팅 닉네임·나라·브라우저 고유값을 이 기기에 기억 */
const KEY = "noonkkot:chat:v1";

export type ChatProfile = { nick: string; country: string; clientId: string };

function randomId(): string {
  const a = new Uint8Array(12);
  crypto.getRandomValues(a);
  return [...a].map((b) => b.toString(36).padStart(2, "0")).join("").slice(0, 20);
}

export function loadProfile(): { nick: string; country: string; clientId: string } {
  let p: Partial<ChatProfile> = {};
  try {
    p = JSON.parse(localStorage.getItem(KEY) ?? "{}") as Partial<ChatProfile>;
  } catch {
    p = {};
  }
  const clientId = typeof p.clientId === "string" && /^[A-Za-z0-9_-]{8,64}$/.test(p.clientId) ? p.clientId : randomId();
  return { nick: typeof p.nick === "string" ? p.nick : "", country: typeof p.country === "string" ? p.country : "", clientId };
}

export function saveProfile(p: ChatProfile): void {
  try {
    localStorage.setItem(KEY, JSON.stringify(p));
  } catch {
    /* 저장 못 해도 채팅은 됨 */
  }
}
