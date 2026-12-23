"use client";

import Sheet from "./Sheet";
import type { Shop } from "@/config/shops";

/** 가게 패널(2.5D 마을과 3D 첫 화면에서 함께 씀) */
export default function ShopSheet({ shop, onClose }: { shop: Shop | null; onClose: () => void }) {
  return (
    <Sheet open={!!shop} title={shop?.name ?? ""} onClose={onClose}>
      {shop && (
        <div className="grid gap-3">
          <p className="text-sm text-cream/70">{shop.tagline}</p>
          {shop.products.map((p, i) => (
            <div key={i} className="flex items-center gap-3 rounded-2xl bg-white/5 p-3">
              <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-xl" style={{ background: shop.roof }} aria-hidden>
                <svg width="26" height="26" viewBox="0 0 24 24">
                  <rect x="4" y="9" width="16" height="11" rx="1.5" fill="#fff6e5" />
                  <rect x="3" y="6" width="18" height="4" rx="1" fill="#fff6e5" opacity="0.8" />
                  <rect x="11" y="6" width="2" height="14" fill={shop.roof} />
                </svg>
              </div>
              <div className="min-w-0 flex-1">
                <div className="truncate text-sm font-semibold">{p.title}</div>
                <div className="text-xs text-cream/60">{p.desc}</div>
              </div>
              {p.url ? (
                <a href={p.url} target="_blank" rel="noopener noreferrer sponsored" className="btn-secondary min-h-9 px-3 text-xs">
                  보러 가기
                </a>
              ) : (
                <span className="rounded-full bg-white/10 px-3 py-1.5 text-xs text-cream/60">준비 중</span>
              )}
            </div>
          ))}
          <p className="text-xs text-cream/45">상품과 링크는 아직 준비 중이에요.</p>
        </div>
      )}
    </Sheet>
  );
}
