"use client";

import { Component, useEffect, useRef, useState, type ReactNode, type RefObject } from "react";
import { useI18n } from "@/i18n/client";
import { acquireHub, releaseHub } from "@/lib/chat/hub";
import { posIntervalMs } from "@/lib/chat/protocol";
import { chatBaseUrl, chatRoomUrl, presenceOn } from "@/lib/chat/config";
import type { WorldController } from "@/lib/world/engine";
import { moveState } from "@/lib/world/remoteInterp";

/** 터져도 마을은 그대로 */
class Boundary extends Component<{ children: ReactNode }, { broken: boolean }> {
  state = { broken: false };
  static getDerivedStateFromError() {
    return { broken: true };
  }
  render() {
    return this.state.broken ? null : this.props.children;
  }
}

/** 보낼지 살펴보는 간격. 실제로 보내는 간격은 접속자 수에 따라 posIntervalMs(125~400ms) */
const TICK_MS = 60;
/** 입장하지 않은 사람이 '어디를 보는지' 알리는 간격(가까운 사람 위치만 받기 위해) */
const VIEW_MS = 2500;

/**
 * 같은 마을에 있는 다른 사람들을 3D 마을에 띄우고, 채팅에 입장했으면 내 위치를 보냅니다.
 * 채팅 서버 주소가 없거나 연결이 안 되면 아무것도 하지 않아 지금처럼 혼자 걷는 마을이 됩니다.
 */
export default function WorldPresence(props: { ctrl: RefObject<WorldController | null>; ready: boolean; hidden: boolean }) {
  const url = chatRoomUrl(chatBaseUrl());
  if (!url || !presenceOn()) return null;
  return (
    <Boundary>
      <PresenceInner url={url} {...props} />
    </Boundary>
  );
}

function PresenceInner({ url, ctrl, ready, hidden }: { url: string; ctrl: RefObject<WorldController | null>; ready: boolean; hidden: boolean }) {
  const { t } = useI18n();
  const [count, setCount] = useState(0);
  const [live, setLive] = useState(false);
  const started = useRef(false);

  useEffect(() => {
    if (!ready || started.current) return;
    let cancelled = false;
    let cleanup: (() => void) | null = null;
    // 첫 장면(카메라가 내려오는 동안)에는 연결하지 않음
    const begin = () => {
      const c = ctrl.current;
      if (cancelled || !c) return;
      started.current = true;
      const hub = acquireHub(url);
      let me = "";
      let online = 1;
      let lastSent = 0;
      let lastView: { x: number; z: number; at: number } | null = null;
      let last: { x: number; z: number; yaw: number; m: number; in: boolean } | null = null;
      const refreshCount = () => setCount(c.remote.size());
      const off = hub.on({
        status: (s) => {
          const ok = s === "open" || s === "watching";
          setLive(ok);
          if (!ok) {
            c.remote.clear(); // 끊기면 남은 아바타를 지우고, 다시 붙으면 스냅샷으로 복구
            setCount(0);
          }
        },
        presence: (n) => {
          online = n;
        },
        welcome: (_you, _h, n) => {
          online = n;
        },
        people: (sid, list) => {
          me = sid;
          lastView = null;
          last = null; // 다시 입장·연결하면 내 위치를 처음부터 다시 보냄
          c.remote.setAll(sid, list);
          refreshCount();
        },
        pjoin: (p) => {
          if (p.sid === me) return;
          c.remote.add(p);
          refreshCount();
        },
        pleave: (sid) => {
          c.remote.remove(sid);
          refreshCount();
        },
        moves: (l) => c.remote.moves(me ? l.filter((m) => m[0] !== me) : l),
        message: (m) => {
          if (m.sid && m.sid !== me) c.remote.say(m.sid, m.text);
        },
      });
      setLive(hub.status === "open" || hub.status === "watching");
      hub.watch();
      const timer = window.setInterval(() => {
        const t = performance.now();
        if (hub.status === "watching") {
          const st = c.state();
          if (!lastView || (t - lastView.at > VIEW_MS && Math.hypot(st.x - lastView.x, st.z - lastView.z) > 3)) {
            if (hub.client.view(Math.round(st.x), Math.round(st.z))) lastView = { x: st.x, z: st.z, at: t };
          }
          return;
        }
        if (hub.status !== "open" || t - lastSent < posIntervalMs(online) - 5) return;
        const st = c.state();
        const now = { x: st.x, z: st.z, yaw: st.yaw, m: moveState(st.speed), in: st.area !== "out" };
        const changed =
          !last ||
          last.m !== now.m ||
          last.in !== now.in ||
          Math.hypot(now.x - last.x, now.z - last.z) > 0.04 ||
          Math.abs(Math.atan2(Math.sin(now.yaw - last.yaw), Math.cos(now.yaw - last.yaw))) > 0.05;
        if (!changed) return;
        if (hub.client.pos(Math.round(now.x * 100) / 100, Math.round(now.z * 100) / 100, Math.round(now.yaw * 100) / 100, now.m, now.in)) {
          last = now;
          lastSent = t;
        }
      }, TICK_MS);
      cleanup = () => {
        window.clearInterval(timer);
        off();
        c.remote.clear();
        releaseHub(hub);
      };
    };
    const wait = window.setInterval(() => {
      if (ctrl.current?.state().introDone) {
        window.clearInterval(wait);
        begin();
      }
    }, 300);
    return () => {
      cancelled = true;
      window.clearInterval(wait);
      cleanup?.();
      started.current = false;
    };
  }, [ready, url, ctrl]);

  if (hidden || !live || count === 0) return null;
  return (
    <div
      className="pointer-events-none absolute right-3 z-10 inline-flex items-center gap-1.5 rounded-full bg-night-950/70 px-2.5 py-1 text-[11px] font-medium text-cream/80"
      style={{ top: "max(calc(env(safe-area-inset-top) + 92px), 94px)" }}
      data-presence-count={count}
      aria-live="polite"
    >
      <span className="h-1.5 w-1.5 rounded-full bg-[#46c37b]" aria-hidden />
      {t.chat.inVillage(count)}
    </div>
  );
}
