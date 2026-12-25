"use client";

import dynamic from "next/dynamic";
import Link from "next/link";
import { useEffect, useState } from "react";
import { useI18n } from "@/i18n/client";

import WorldLoading from "./WorldLoading";
import type { WishLantern } from "@/lib/lantern";

const WorldView = dynamic(() => import("./WorldView"), { ssr: false, loading: () => <WorldLoading progress={18} /> });

function hasWebgl() {
  try {
    const c = document.createElement("canvas");
    const gl = (c.getContext("webgl2") || c.getContext("webgl")) as WebGLRenderingContext | null;
    gl?.getExtension("WEBGL_lose_context")?.loseContext();
    return !!gl;
  } catch {
    return false;
  }
}

/** WebGL이 되면 걸어 다니는 마을, 안 되면 기존 화면으로 가는 안내 */
export default function WorldGate({ incoming, fallback }: { incoming?: WishLantern | null; fallback?: React.ReactNode } = {}) {
  const { t } = useI18n();
  const [mode, setMode] = useState<"pending" | "3d" | "none">("pending");
  useEffect(() => {
    // WebGL 지원 여부는 브라우저에서만 알 수 있어 마운트 후 정합니다.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setMode(hasWebgl() ? "3d" : "none");
  }, []);
  if (mode === "pending") return <WorldLoading progress={8} />;
  if (mode === "3d") return <WorldView onFail={() => setMode("none")} incoming={incoming} />;
  if (fallback) return <>{fallback}</>;
  return (
    <div className="flex min-h-dvh flex-col items-center justify-center gap-4 px-6 text-center" data-world="fallback">
      <p className="text-cream/85">{t.world.noWebgl}</p>
      <div className="grid w-full max-w-xs gap-3">
        <Link href="/village" className="btn-primary h-12">{t.village.heading}</Link>
        <Link href="/?3d=0" className="btn-secondary h-12">{t.world.home}</Link>
      </div>
    </div>
  );
}
