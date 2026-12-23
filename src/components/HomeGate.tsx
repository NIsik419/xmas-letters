"use client";

import dynamic from "next/dynamic";
import { useEffect, useState } from "react";
import HomeShell from "./HomeShell";
import { decideMode, readFlag, type Decision } from "@/lib/village3d/policy";

const FALLBACK_KEY = "noonkkot:3d-fallback";

const Village3DHome = dynamic(() => import("./Village3DHome"), {
  ssr: false,
  loading: () => (
    <div className="fixed inset-0 z-20 bg-night-900">
      <HomeShell loading />
    </div>
  ),
});

function probe() {
  const flag = readFlag(window.location.search);
  let webgl = false;
  let gpu = "";
  try {
    const c = document.createElement("canvas");
    const gl = (c.getContext("webgl2") || c.getContext("webgl")) as WebGLRenderingContext | null;
    if (gl) {
      webgl = true;
      const ext = gl.getExtension("WEBGL_debug_renderer_info");
      gpu = String(ext ? gl.getParameter(ext.UNMASKED_RENDERER_WEBGL) : gl.getParameter(gl.RENDERER));
      gl.getExtension("WEBGL_lose_context")?.loseContext();
    }
  } catch {
    webgl = false;
  }
  let fellBack = false;
  try {
    fellBack = window.sessionStorage.getItem(FALLBACK_KEY) === "1";
  } catch {
    // 무시
  }
  const nav = navigator as Navigator & { deviceMemory?: number };
  return decideMode(flag, { webgl, gpu, cores: nav.hardwareConcurrency, memoryGb: nav.deviceMemory, fellBackThisSession: fellBack });
}

/** 첫 화면: 가능하면 3D 마을, 아니면 기존 메뉴형 랜딩(children) */
export default function HomeGate({ children }: { children: React.ReactNode }) {
  const [decision, setDecision] = useState<Decision | null>(null);

  useEffect(() => {
    // 기기 능력(WebGL, GPU, 메모리)은 브라우저에서만 알 수 있어 마운트 후 결정합니다.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setDecision(probe());
  }, []);

  if (decision === null) {
    return (
      <div className="fixed inset-0 z-20 bg-night-900" data-home-mode="pending">
        <HomeShell loading />
      </div>
    );
  }
  if (decision.mode === "classic") {
    return <div data-home-mode="classic" data-home-reason={decision.reason} className="contents">{children}</div>;
  }
  return (
    <Village3DHome
      forced={decision.forced}
      onFallback={() => {
        try {
          window.sessionStorage.setItem(FALLBACK_KEY, "1");
        } catch {
          // 무시
        }
        setDecision({ mode: "classic", reason: "slow-runtime", forced: false });
      }}
    />
  );
}
