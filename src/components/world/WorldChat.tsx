"use client";

import { Component, useCallback, useEffect, useMemo, useRef, useState, type FormEvent, type ReactNode } from "react";
import FlagFill from "../FlagFill";
import CountrySelect from "../seoul/CountrySelect";
import { useI18n } from "@/i18n/client";
import type { ChatStatus } from "@/lib/chat/client";
import { acquireHub, releaseHub, type ChatHub } from "@/lib/chat/hub";
import { chatBaseUrl, chatRoomUrl, presenceOn } from "@/lib/chat/config";
import { loadProfile, saveProfile, type ChatProfile } from "@/lib/chat/profile";
import type { ChatMessage, ErrorCode } from "@/lib/chat/protocol";
import { HISTORY_MAX, MESSAGE_MAX, charLength, checkMessage, checkNick, normalizeText } from "@/lib/chat/rules";
import { countryOf, getMyCountry } from "@/lib/seoul/countries";

/** 채팅이 어떤 이유로 터져도 마을은 그대로 두기 */
class ChatBoundary extends Component<{ children: ReactNode }, { broken: boolean }> {
  state = { broken: false };
  static getDerivedStateFromError() {
    return { broken: true };
  }
  render() {
    return this.state.broken ? null : this.props.children;
  }
}

/** 3D 마을 위 광장 채팅. NEXT_PUBLIC_CHAT_WS_URL이 없으면 아무것도 그리지 않음 */
export default function WorldChat({ hidden = false }: { hidden?: boolean }) {
  const url = chatRoomUrl(chatBaseUrl());
  if (!url) return null;
  return (
    <ChatBoundary>
      <ChatInner url={url} hidden={hidden} />
    </ChatBoundary>
  );
}

const TOP = "max(calc(env(safe-area-inset-top) + 54px), 56px)";

function useViewport() {
  const [vp, setVp] = useState<{ h: number; top: number; w: number } | null>(null);
  useEffect(() => {
    const vv = window.visualViewport;
    const read = () => setVp({ h: vv?.height ?? window.innerHeight, top: vv?.offsetTop ?? 0, w: window.innerWidth });
    read();
    vv?.addEventListener("resize", read);
    vv?.addEventListener("scroll", read);
    window.addEventListener("resize", read);
    return () => {
      vv?.removeEventListener("resize", read);
      vv?.removeEventListener("scroll", read);
      window.removeEventListener("resize", read);
    };
  }, []);
  return vp;
}

function Flag({ code }: { code: string }) {
  const c = countryOf(code);
  if (!c) return <span className="inline-block h-3.5 w-3.5 shrink-0 rounded-full bg-white/20" aria-hidden />;
  const id = `chat-flag-${c.code}`;
  return (
    <svg width="14" height="14" viewBox="0 0 20 20" className="shrink-0 rounded-full" aria-hidden>
      <clipPath id={id}>
        <circle cx="10" cy="10" r="10" />
      </clipPath>
      <g clipPath={`url(#${id})`}>
        <FlagFill country={c} x={0} y={0} w={20} h={20} />
      </g>
    </svg>
  );
}

function ChatInner({ url, hidden }: { url: string; hidden: boolean }) {
  const { t, lang } = useI18n();
  const vp = useViewport();
  const [open, setOpen] = useState(false);
  const [profile, setProfile] = useState<ChatProfile | null>(null);
  const [editing, setEditing] = useState(false);
  const [nick, setNick] = useState("");
  const [country, setCountry] = useState("");
  const [status, setStatus] = useState<ChatStatus>("stopped");
  const [me, setMe] = useState<string>("");
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [online, setOnline] = useState(0);
  const [unread, setUnread] = useState(0);
  const [text, setText] = useState("");
  const [err, setErr] = useState<{ code: ErrorCode; until: number } | null>(null);
  const [now, setNow] = useState(() => Date.now());
  const hubRef = useRef<ChatHub | null>(null);
  const joinedRef = useRef(false);
  const openRef = useRef(open);
  const meRef = useRef(me);
  const listRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const clientIdRef = useRef("");

  useEffect(() => {
    openRef.current = open;
  }, [open]);
  useEffect(() => {
    meRef.current = me;
  }, [me]);

  // 저장된 이름·나라 불러오기
  useEffect(() => {
    const p = loadProfile();
    // 저장소는 브라우저에서만 읽을 수 있어 마운트 뒤에 채움(서버 렌더와 맞추기 위해)
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setNick(p.nick);
    setCountry(p.country || getMyCountry() || "");
    if (p.nick && !checkNick(p.nick) && p.country) setProfile(p);
    else setProfile(null);
    // clientId는 처음 연결할 때 쓰도록 남겨 둠
    clientIdRef.current = p.clientId;
  }, []);

  // 마을과 함께 쓰는 연결(아바타 동기화가 먼저 '보기'로 열어 둘 수 있음). 채팅 이벤트는 입장한 뒤에만 반영
  useEffect(() => {
    const hub = acquireHub(url);
    hubRef.current = hub;
    const off = hub.on({
      status: (s) => {
        if (joinedRef.current) setStatus(s === "watching" ? "connecting" : s);
      },
      welcome: (you, history, n) => {
        setMe(you.uid);
        setMessages(history);
        setOnline(n);
        setErr(null);
      },
      message: (m) => {
        if (!joinedRef.current) return;
        setMessages((prev) => [...prev.slice(-(HISTORY_MAX - 1)), m]);
        if (!openRef.current && m.uid !== meRef.current) setUnread((u) => Math.min(99, u + 1));
      },
      presence: (n) => {
        if (joinedRef.current) setOnline(n);
      },
      remove: (id) => setMessages((prev) => prev.filter((m) => m.id !== id)),
      clear: () => setMessages([]),
      error: (code, retryIn) => {
        if (!joinedRef.current) return;
        setErr({ code, until: Date.now() + (retryIn ?? 2500) });
        if (code.startsWith("nick_") || code === "bad_country") {
          setEditing(true);
        }
      },
    });
    const onOnline = () => hub.client.retryNow();
    window.addEventListener("online", onOnline);
    return () => {
      window.removeEventListener("online", onOnline);
      off();
      joinedRef.current = false;
      hubRef.current = null;
      releaseHub(hub);
    };
  }, [url]);

  const connect = useCallback((p: ChatProfile) => {
    const hub = hubRef.current;
    if (!hub) return;
    if (!joinedRef.current) {
      joinedRef.current = true;
      setStatus(hub.status === "open" ? "open" : "connecting");
    }
    hub.join(p);
  }, []);

  // 저장된 이름이 있으면 처음 열 때 바로 입장
  useEffect(() => {
    if (open && profile && !joinedRef.current && !editing) connect(profile);
  }, [open, profile, editing, connect]);

  // 새 메시지가 오면 맨 아래로
  useEffect(() => {
    const el = listRef.current;
    if (el && open) el.scrollTop = el.scrollHeight;
  }, [messages, open, err]);

  // 기다리는 시간 표시용 시계(에러가 있을 때만)
  useEffect(() => {
    if (!err) return;
    const id = window.setInterval(() => {
      const n = Date.now();
      setNow(n);
      if (n > err.until + 1500) setErr(null);
    }, 250);
    return () => window.clearInterval(id);
  }, [err]);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setOpen(false);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open]);

  const nickError = nick ? checkNick(nick) : null;
  const joining = !profile || editing;

  const submitJoin = (e: FormEvent) => {
    e.preventDefault();
    const n = normalizeText(nick);
    const bad = checkNick(n) ?? (country ? null : "bad_country");
    if (bad) {
      setErr({ code: bad, until: Date.now() + 3000 });
      return;
    }
    const p: ChatProfile = { nick: n, country, clientId: clientIdRef.current || loadProfile().clientId };
    saveProfile(p);
    setProfile(p);
    setEditing(false);
    setErr(null);
    connect(p);
    window.setTimeout(() => inputRef.current?.focus(), 50);
  };

  const waiting = err && (err.code === "rate" || err.code === "muted" || err.code === "dup") && err.until > now;
  const submitSay = (e: FormEvent) => {
    e.preventDefault();
    const v = normalizeText(text);
    const bad = checkMessage(v);
    if (bad) {
      setErr({ code: bad, until: Date.now() + 2500 });
      return;
    }
    if (waiting) return;
    if (hubRef.current?.client.say(v)) {
      setText("");
      setErr(null);
    }
  };

  const panelStyle = useMemo(() => {
    if (!vp) return { top: TOP };
    const desktop = vp.w >= 640;
    const topPx = 56;
    const room = vp.h - topPx - (desktop ? 150 : 12);
    return { top: `calc(${vp.top}px + ${TOP})`, height: `${Math.max(220, Math.min(desktop ? 480 : 380, room))}px` };
  }, [vp]);

  const len = charLength(text);
  const statusLine = status === "reconnecting" ? t.chat.reconnecting : status === "connecting" ? t.chat.connecting : "";
  const fmt = (at: number) => new Date(at).toLocaleTimeString(lang === "ko" ? "ko-KR" : "en-US", { hour: "numeric", minute: "2-digit" });

  if (hidden) return null;

  return (
    <>
      {!open && (
        <button
          type="button"
          onClick={() => {
            setOpen(true);
            setUnread(0);
          }}
          className="pointer-events-auto absolute right-3 z-20 inline-flex items-center gap-1.5 rounded-full border border-glow-soft/22 bg-night-950/80 px-3 py-1.5 text-xs font-medium text-cream/90 transition-colors hover:bg-night-900/90"
          style={{ top: TOP }}
          aria-label={unread ? `${t.chat.button} · ${t.chat.unread(unread)}` : t.chat.button}
          data-chat-button
        >
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinejoin="round" aria-hidden>
            <path d="M4 5h16v11H9l-5 4z" />
          </svg>
          {t.chat.button}
          {status === "open" && online > 0 && <span className="text-cream/55">· {online}</span>}
          {unread > 0 && (
            <span className="ml-0.5 inline-flex min-w-[18px] items-center justify-center rounded-full bg-[#e5484d] px-1 text-[10px] font-bold leading-[18px] text-white" data-chat-unread>
              {unread}
            </span>
          )}
        </button>
      )}

      {open && (
        <section
          className="pointer-events-auto absolute left-2 right-2 z-30 flex flex-col overflow-hidden rounded-2xl border border-glow-soft/25 bg-night-950/[0.97] text-cream shadow-[0_12px_40px_-12px_rgba(0,0,0,0.7)] sm:left-auto sm:right-3 sm:w-[340px]"
          style={panelStyle}
          aria-label={t.chat.title}
          data-chat-panel
          onPointerDown={(e) => e.stopPropagation()}
        >
          <header className="flex items-center gap-2 border-b border-white/10 px-3 py-2">
            <h2 className="text-sm font-bold">{t.chat.title}</h2>
            {status === "open" && (
              <span className="inline-flex items-center gap-1 text-[11px] text-cream/60" data-chat-online={online}>
                <span className="h-1.5 w-1.5 rounded-full bg-[#46c37b]" aria-hidden />
                {t.chat.online(online)}
              </span>
            )}
            {statusLine && (
              <span className="text-[11px] text-glow-soft/80" data-chat-status={status}>
                {statusLine}
              </span>
            )}
            <span className="flex-1" />
            {profile && !joining && (
              <button type="button" className="text-[11px] text-cream/55 underline-offset-2 hover:underline" onClick={() => setEditing(true)}>
                {t.chat.changeName}
              </button>
            )}
            <button type="button" onClick={() => setOpen(false)} className="flex h-7 w-7 items-center justify-center rounded-full text-cream/70 hover:bg-white/10" aria-label={t.chat.close} data-chat-close>
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" aria-hidden>
                <path d="M6 6l12 12M18 6L6 18" />
              </svg>
            </button>
          </header>

          {joining ? (
            <form onSubmit={submitJoin} className="flex flex-1 flex-col gap-3 overflow-y-auto px-4 py-4" data-chat-join>
              <div>
                <p className="text-sm font-bold">{t.chat.joinTitle}</p>
                <p className="mt-1 text-xs leading-relaxed text-cream/60">{t.chat.joinDesc}</p>
                {presenceOn() && <p className="mt-1 text-xs leading-relaxed text-cream/60">{t.chat.joinAvatar}</p>}
              </div>
              <div>
                <label htmlFor="chat-nick" className="field-label">
                  {t.chat.nick}
                </label>
                <input
                  id="chat-nick"
                  className="field"
                  value={nick}
                  onChange={(e) => setNick(e.target.value)}
                  placeholder={t.chat.nickPh}
                  maxLength={24}
                  autoComplete="nickname"
                  enterKeyHint="next"
                />
                {nickError && <p className="mt-1 text-xs text-[#ff9b9b]">{t.chat.errors[nickError]}</p>}
              </div>
              <CountrySelect id="chat-country" value={country} onChange={setCountry} label={t.chat.country} />
              {err && !nickError && <p className="text-xs text-[#ff9b9b]">{t.chat.errors[err.code]}</p>}
              <button type="submit" className="btn-primary mt-auto w-full" data-chat-join-submit>
                {t.chat.join}
              </button>
              <p className="text-center text-[11px] text-cream/45">{t.chat.rules}</p>
            </form>
          ) : (
            <>
              <div ref={listRef} className="flex-1 space-y-2 overflow-y-auto overscroll-contain px-3 py-3" aria-live="polite" data-chat-list>
                {messages.length === 0 && <p className="py-6 text-center text-xs text-cream/50">{t.chat.empty}</p>}
                {messages.map((m) => {
                  const mine = m.uid === me;
                  return (
                    <div key={m.id} className={`flex flex-col ${mine ? "items-end" : "items-start"}`} data-chat-msg data-mine={mine ? "1" : "0"}>
                      <div className={`flex items-center gap-1 text-[10px] text-cream/50 ${mine ? "flex-row-reverse" : ""}`}>
                        <Flag code={m.country} />
                        <span className="max-w-[9rem] truncate font-medium text-cream/70">{mine ? t.chat.me : m.nick}</span>
                        <span>{fmt(m.at)}</span>
                      </div>
                      <p
                        className={`mt-0.5 max-w-[85%] whitespace-pre-wrap break-words rounded-2xl px-3 py-1.5 text-sm leading-snug ${
                          mine ? "rounded-tr-md bg-[#f2b644] text-night-950" : "rounded-tl-md bg-white/10 text-cream"
                        }`}
                      >
                        {m.text}
                      </p>
                    </div>
                  );
                })}
              </div>
              <form onSubmit={submitSay} className="border-t border-white/10 px-2 pb-2 pt-1.5" data-chat-form>
                {(err || len > MESSAGE_MAX - 40) && (
                  <p className="px-1 pb-1 text-[11px] text-[#ff9b9b]" data-chat-error={err?.code ?? ""}>
                    {err ? (waiting ? `${t.chat.errors[err.code]} ${t.chat.wait(Math.max(1, Math.ceil((err.until - now) / 1000)))}` : t.chat.errors[err.code]) : ""}
                    {!err && <span className="text-cream/55">{`${len}/${MESSAGE_MAX}`}</span>}
                  </p>
                )}
                <div className="flex items-center gap-1.5">
                  <input
                    ref={inputRef}
                    className="min-w-0 flex-1 rounded-full border border-white/15 bg-night-900/80 px-3.5 py-2 text-[16px] text-cream placeholder:text-cream/35 focus:border-glow focus:outline-none"
                    value={text}
                    onChange={(e) => setText(e.target.value)}
                    placeholder={t.chat.placeholder}
                    aria-label={t.chat.placeholder}
                    enterKeyHint="send"
                    autoComplete="off"
                    data-chat-input
                  />
                  <button
                    type="submit"
                    disabled={status !== "open" || !text.trim() || !!waiting || len > MESSAGE_MAX}
                    className="shrink-0 rounded-full bg-[#f2b644] px-3.5 py-2 text-xs font-bold text-night-950 disabled:opacity-40"
                    data-chat-send
                  >
                    {t.chat.send}
                  </button>
                </div>
              </form>
            </>
          )}
        </section>
      )}
    </>
  );
}
