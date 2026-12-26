import { ChatClient, type ChatEvents, type ChatStatus } from "./client";
import type { ChatProfile } from "./profile";

/**
 * 마을 안에서 채팅 패널과 아바타 동기화가 함께 쓰는 연결 하나.
 * 처음에는 보기만(watch) 하다가, 채팅에 입장하면 같은 연결로 입장합니다.
 * 쓰는 쪽이 모두 놓으면 연결을 닫습니다.
 */
export class ChatHub {
  readonly client: ChatClient;
  private subs = new Set<ChatEvents>();
  private refs = 0;
  private joined = false;

  constructor(readonly url: string, WS?: ConstructorParameters<typeof ChatClient>[3]) {
    const fan = <K extends keyof ChatEvents>(k: K) =>
      ((...args: unknown[]) => {
        for (const s of this.subs) (s[k] as ((...a: unknown[]) => void) | undefined)?.(...args);
      }) as NonNullable<ChatEvents[K]>;
    const ev: ChatEvents = {
      status: fan("status"),
      welcome: fan("welcome"),
      people: fan("people"),
      pjoin: fan("pjoin"),
      pleave: fan("pleave"),
      moves: fan("moves"),
      message: fan("message"),
      presence: fan("presence"),
      remove: fan("remove"),
      clear: fan("clear"),
      error: fan("error"),
    };
    this.client = WS ? new ChatClient(url, null, ev, WS) : new ChatClient(url, null, ev);
  }

  get status(): ChatStatus {
    return this.client.status;
  }

  get hasJoined(): boolean {
    return this.joined;
  }

  on(ev: ChatEvents): () => void {
    this.subs.add(ev);
    return () => this.subs.delete(ev);
  }

  /** 입장 없이 다른 사람 보기 시작(이미 연결돼 있으면 그대로) */
  watch(): void {
    if (this.client.status === "stopped") this.client.start();
  }

  join(p: ChatProfile): void {
    this.joined = true;
    this.client.rejoin(p);
  }

  retain(): void {
    this.refs++;
  }

  release(): boolean {
    this.refs = Math.max(0, this.refs - 1);
    if (this.refs > 0) return false;
    this.client.stop();
    this.subs.clear();
    return true;
  }
}

let current: ChatHub | null = null;

/** 같은 주소면 같은 연결을 돌려줌. 다 쓰면 releaseHub */
export function acquireHub(url: string): ChatHub {
  if (!current || current.url !== url) current = new ChatHub(url);
  current.retain();
  return current;
}

export function releaseHub(h: ChatHub): void {
  if (h.release() && current === h) current = null;
}
