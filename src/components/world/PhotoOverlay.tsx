"use client";

import { useI18n } from "@/i18n/client";
import type { Pose } from "@/lib/world/engine";

const POSES: Pose[] = ["none", "wave", "cheer", "peace", "sit"];

type Props = {
  pose: Pose;
  busy: boolean;
  flashing: boolean;
  previewUrl: string | null;
  onSelectPose: (p: Pose) => void;
  onShoot: () => void;
  onSavePreview: () => void;
  onRetake: () => void;
  onExit: () => void;
};

function PoseIcon({ pose }: { pose: Pose }) {
  switch (pose) {
    case "wave":
      return (
        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
          <circle cx="11" cy="5.5" r="2.2" />
          <path d="M11 8.5v6.5M8.5 21l2.5-6 2.5 6" />
          <path d="M11 10.5l-3.5 3M11 10.5l4-3.5 2-2.5" />
          <path d="M18.5 5.5c1 .8 1.2 2 .6 3" opacity="0.75" />
        </svg>
      );
    case "cheer":
      return (
        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
          <circle cx="12" cy="5.5" r="2.2" />
          <path d="M12 8.5v6.5M9.5 21l2.5-6 2.5 6" />
          <path d="M12 10.5L7 5.5M12 10.5l5-5" />
        </svg>
      );
    case "peace":
      return (
        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
          <path d="M9.5 13V5.5a1.3 1.3 0 0 1 2.6 0V11" />
          <path d="M12.1 11l1.7-5.5a1.3 1.3 0 0 1 2.5.8L14.5 13" />
          <path d="M8 13.5a2 2 0 0 1 2-2h5a2.5 2.5 0 0 1 2.5 2.5V16a5 5 0 0 1-5 5h-1a4.5 4.5 0 0 1-4.5-4.5v-1.5a1.5 1.5 0 0 1 1-1.5z" />
        </svg>
      );
    case "sit":
      return (
        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
          <circle cx="10" cy="6" r="2.2" />
          <path d="M10 9v6h5.5l2 5" />
          <path d="M10 11.5l3.5 1.5" />
          <path d="M6.5 17.5h7" opacity="0.55" />
        </svg>
      );
    case "none":
    default:
      return (
        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
          <circle cx="12" cy="5.5" r="2.2" />
          <path d="M12 8.5v6.5M9.5 21l2.5-6 2.5 6" />
          <path d="M8.5 12.5l3.5-2 3.5 2" />
        </svg>
      );
  }
}

/**
 * 사진 모드 UI: 뷰파인더 모서리, 포즈 아이콘 5종, 셔터 버튼·플래시, 촬영 후 미리보기.
 */
export default function PhotoOverlay({
  pose,
  busy,
  flashing,
  previewUrl,
  onSelectPose,
  onShoot,
  onSavePreview,
  onRetake,
  onExit,
}: Props) {
  const { t } = useI18n();

  return (
    <>
      {/* 셔터 플래시 */}
      {flashing && <div className="world-shutter-flash pointer-events-none fixed inset-0 z-50 bg-cream" aria-hidden />}

      {/* 뷰파인더 4모서리 프레임 */}
      {!previewUrl && (
        <div className="pointer-events-none fixed inset-4 z-10 sm:inset-7" aria-hidden>
          <span className="absolute left-0 top-12 h-5 w-5 rounded-tl-md border-l-2 border-t-2 border-cream/55 sm:top-10" />
          <span className="absolute right-0 top-12 h-5 w-5 rounded-tr-md border-r-2 border-t-2 border-cream/55 sm:top-10" />
          <span className="absolute bottom-40 left-0 h-5 w-5 rounded-bl-md border-b-2 border-l-2 border-cream/55" />
          <span className="absolute bottom-40 right-0 h-5 w-5 rounded-br-md border-b-2 border-r-2 border-cream/55" />
        </div>
      )}

      {/* 상단: 나가기 + 짧은 안내 */}
      {!previewUrl && (
        <div
          className="pointer-events-none absolute inset-x-0 top-0 z-20 flex items-center justify-between gap-2 px-3"
          style={{ paddingTop: "max(calc(env(safe-area-inset-top) + 10px), 12px)" }}
        >
          <button
            type="button"
            onClick={onExit}
            className="pointer-events-auto inline-flex items-center gap-1.5 rounded-full border border-glow-soft/25 bg-night-950/80 px-3.5 py-1.5 text-xs font-medium text-cream hover:bg-night-900"
            data-photo-exit
          >
            ← {t.world.photoExit}
          </button>
          <span className="rounded-full border border-cream/15 bg-night-950/75 px-3 py-1.5 text-[11px] text-cream/80">
            {t.world.photoHint}
          </span>
        </div>
      )}

      {/* 하단: 포즈 아이콘 + 셔터 */}
      {!previewUrl && (
        <div
          className="pointer-events-none absolute inset-x-0 bottom-0 z-20 flex flex-col items-center gap-3.5 px-4"
          style={{ paddingBottom: "max(calc(env(safe-area-inset-bottom) + 16px), 20px)" }}
          data-photo-controls
        >
          <div className="pointer-events-auto grid w-full max-w-[356px] grid-cols-5 gap-1.5">
            {POSES.map((p) => {
              const active = pose === p;
              return (
                <button
                  key={p}
                  type="button"
                  aria-pressed={active}
                  onClick={() => onSelectPose(p)}
                  data-pose={p}
                  className={`flex flex-col items-center justify-center gap-1 rounded-2xl border px-1 py-2 text-[11px] font-medium transition-colors ${
                    active
                      ? "border-glow bg-gradient-to-b from-[#fff5dc] to-[#ffe1a0] font-bold text-night-950"
                      : "border-glow-soft/22 bg-night-950/80 text-cream/85 hover:bg-night-900"
                  }`}
                >
                  <PoseIcon pose={p} />
                  <span className="truncate">{t.world.poses[p]}</span>
                </button>
              );
            })}
          </div>

          {/* 셔터 버튼 */}
          <button
            type="button"
            onClick={onShoot}
            disabled={busy}
            aria-label={busy ? t.v3d.shooting : t.world.shoot}
            data-photo-shoot
            className="pointer-events-auto relative flex h-[70px] w-[70px] items-center justify-center rounded-full border-[3px] border-cream/90 bg-night-950/55 transition-transform active:scale-90 disabled:opacity-60"
          >
            <span
              className={`h-[54px] w-[54px] rounded-full transition-transform ${busy ? "scale-90 opacity-75" : "scale-100"}`}
              style={{
                background: "radial-gradient(circle at 35% 30%, #ffffff 0%, #fff3d6 55%, #f2cb78 100%)",
              }}
            />
          </button>
        </div>
      )}

      {/* 촬영 후 미리보기 카드 */}
      {previewUrl && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-night-950/82 px-5 py-6"
          role="dialog"
          aria-modal="true"
          aria-label={t.world.photoPreviewTitle}
          data-photo-preview
        >
          <div className="world-celebrate-in flex w-full max-w-[330px] flex-col items-center rounded-3xl border border-glow-soft/35 bg-night-900 p-4 text-center">
            <div className="mb-3 flex w-full items-center justify-between px-1">
              <p className="font-serif text-sm font-bold text-glow-soft">✦ {t.world.photoPreviewTitle}</p>
              <button
                type="button"
                onClick={onRetake}
                aria-label={t.common.close}
                className="rounded-full px-2.5 py-1 text-xs text-cream/75 hover:bg-white/10"
              >
                {t.common.close}
              </button>
            </div>

            <div className="relative overflow-hidden rounded-2xl border border-glow-soft/30 bg-night-950 p-1.5">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={previewUrl}
                alt={t.world.photoPreviewTitle}
                className="max-h-[54dvh] w-auto rounded-xl object-contain"
              />
            </div>

            <div className="mt-4 grid w-full grid-cols-2 gap-2.5">
              <button
                type="button"
                onClick={onRetake}
                className="btn-secondary h-11 text-sm"
                data-photo-retake
              >
                {t.world.photoRetake}
              </button>
              <button
                type="button"
                onClick={onSavePreview}
                className="btn-primary h-11 text-sm"
                data-photo-save
              >
                {t.world.photoSave}
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
