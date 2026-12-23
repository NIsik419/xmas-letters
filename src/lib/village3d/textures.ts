import * as THREE from "three";

const FONT = `"Apple SD Gothic Neo", "Noto Sans KR", "Malgun Gothic", system-ui, sans-serif`;

/** 가운데가 밝고 가장자리로 사라지는 둥근 빛 텍스처(빛 번짐·눈송이·연기 공용) */
export function radialTexture(inner = "rgba(255,255,255,1)", outer = "rgba(255,255,255,0)", size = 64) {
  const c = document.createElement("canvas");
  c.width = c.height = size;
  const g = c.getContext("2d")!;
  const grad = g.createRadialGradient(size / 2, size / 2, 0, size / 2, size / 2, size / 2);
  grad.addColorStop(0, inner);
  grad.addColorStop(0.35, inner.replace(/[\d.]+\)$/, "0.55)"));
  grad.addColorStop(1, outer);
  g.fillStyle = grad;
  g.fillRect(0, 0, size, size);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

/** 간판 글씨 텍스처 */
export function labelTexture(text: string, bg = "#0b1229", fg = "#fff6e5") {
  const c = document.createElement("canvas");
  const h = 96;
  const g0 = c.getContext("2d")!;
  g0.font = `700 52px ${FONT}`;
  const w = Math.ceil(g0.measureText(text).width) + 56;
  c.width = w;
  c.height = h;
  const g = c.getContext("2d")!;
  g.fillStyle = bg;
  const r = 22;
  g.beginPath();
  g.moveTo(r, 0);
  g.arcTo(w, 0, w, h, r);
  g.arcTo(w, h, 0, h, r);
  g.arcTo(0, h, 0, 0, r);
  g.arcTo(0, 0, w, 0, r);
  g.closePath();
  g.fill();
  g.strokeStyle = "rgba(255,207,112,0.8)";
  g.lineWidth = 5;
  g.stroke();
  g.fillStyle = fg;
  g.font = `700 52px ${FONT}`;
  g.textAlign = "center";
  g.textBaseline = "middle";
  g.fillText(text, w / 2, h / 2 + 3);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 4;
  return { texture: t, aspect: w / h };
}

export const CAPTION_FONT = FONT;
