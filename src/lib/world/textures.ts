import * as THREE from "three";

const SIGN_FONT = `"Nanum Myeongjo", "AppleMyungjo", "Noto Serif KR", Georgia, serif`;
const BUBBLE_FONT = `"Pretendard", "Apple SD Gothic Neo", "Noto Sans KR", "Malgun Gothic", system-ui, sans-serif`;

function roundedRect(g: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number) {
  g.beginPath();
  g.moveTo(x + r, y);
  g.arcTo(x + w, y, x + w, y + h, r);
  g.arcTo(x + w, y + h, x, y + h, r);
  g.arcTo(x, y + h, x, y, r);
  g.arcTo(x, y, x + w, y, r);
  g.closePath();
}

/**
 * 마을 건물 간판 텍스처.
 * 명조 계열 글꼴과 이중 금테·모서리 못 장식으로 동화 마을 간판 분위기를 살립니다.
 */
export function signTexture(text: string, isPost = false) {
  const c = document.createElement("canvas");
  const h = 128;
  const g0 = c.getContext("2d")!;
  const label = isPost ? `✦ ${text} ✦` : text;
  const fontSize = isPost ? 56 : 54;
  g0.font = `700 ${fontSize}px ${SIGN_FONT}`;
  const textW = Math.ceil(g0.measureText(label).width);
  const w = Math.max(220, textW + 88);
  c.width = w;
  c.height = h;

  const g = c.getContext("2d")!;
  // 바탕: 우체국은 따뜻한 붉은 목재, 가게는 짙은 밤하늘 목재 판
  const grad = g.createLinearGradient(0, 0, 0, h);
  if (isPost) {
    grad.addColorStop(0, "#3a1e24");
    grad.addColorStop(1, "#221018");
  } else {
    grad.addColorStop(0, "#1c2340");
    grad.addColorStop(1, "#11162b");
  }
  roundedRect(g, 3, 3, w - 6, h - 6, 20);
  g.fillStyle = grad;
  g.fill();

  // 바깥 금테
  g.strokeStyle = isPost ? "rgba(255, 214, 128, 0.92)" : "rgba(242, 198, 114, 0.85)";
  g.lineWidth = 5;
  g.stroke();

  // 안쪽 얇은 장식선
  roundedRect(g, 12, 12, w - 24, h - 24, 13);
  g.strokeStyle = "rgba(255, 231, 176, 0.35)";
  g.lineWidth = 2;
  g.stroke();

  // 네 모서리 황동 못
  g.fillStyle = "#ffcf70";
  for (const [cx, cy] of [
    [22, 22],
    [w - 22, 22],
    [22, h - 22],
    [w - 22, h - 22],
  ]) {
    g.beginPath();
    g.arc(cx, cy, 3.2, 0, Math.PI * 2);
    g.fill();
  }

  // 글자
  g.font = `700 ${fontSize}px ${SIGN_FONT}`;
  g.textAlign = "center";
  g.textBaseline = "middle";
  g.shadowColor = "rgba(5, 8, 22, 0.85)";
  g.shadowBlur = 4;
  g.shadowOffsetY = 2;
  g.fillStyle = "#fff4d9";
  g.fillText(label, w / 2, h / 2 + 2);

  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 4;
  return { texture: t, aspect: w / h };
}

/**
 * NPC 말풍선 텍스처.
 * 블룸 번짐을 피하는 짙은 밤색 바탕에 둥근 꼬리와 따뜻한 크림 글씨를 그립니다.
 */
export function bubbleTexture(text: string) {
  const c = document.createElement("canvas");
  const bodyH = 98;
  const tailH = 26;
  const padY = 6;
  const h = padY + bodyH + tailH + padY;
  const g0 = c.getContext("2d")!;
  g0.font = `600 44px ${BUBBLE_FONT}`;
  const textW = Math.ceil(g0.measureText(text).width);
  const padX = 8;
  const bodyW = Math.max(150, textW + 64);
  const w = bodyW + padX * 2;
  c.width = w;
  c.height = h;

  const g = c.getContext("2d")!;
  const x0 = padX;
  const y0 = padY;
  const x1 = x0 + bodyW;
  const y1 = y0 + bodyH;
  const r = 34;
  const mid = w / 2;
  const tailHalf = 18;

  // 말풍선 본체 + 아래 중앙 꼬리 일체형 경로
  g.beginPath();
  g.moveTo(x0 + r, y0);
  g.lineTo(x1 - r, y0);
  g.quadraticCurveTo(x1, y0, x1, y0 + r);
  g.lineTo(x1, y1 - r);
  g.quadraticCurveTo(x1, y1, x1 - r, y1);
  g.lineTo(mid + tailHalf, y1);
  g.quadraticCurveTo(mid + 6, y1 + tailH * 0.65, mid, y1 + tailH);
  g.quadraticCurveTo(mid - 6, y1 + tailH * 0.65, mid - tailHalf, y1);
  g.lineTo(x0 + r, y1);
  g.quadraticCurveTo(x0, y1, x0, y1 - r);
  g.lineTo(x0, y0 + r);
  g.quadraticCurveTo(x0, y0, x0 + r, y0);
  g.closePath();

  const grad = g.createLinearGradient(0, y0, 0, y1 + tailH);
  grad.addColorStop(0, "rgba(18, 28, 61, 0.95)");
  grad.addColorStop(1, "rgba(9, 15, 36, 0.95)");
  g.fillStyle = grad;
  g.fill();

  g.strokeStyle = "rgba(255, 224, 158, 0.88)";
  g.lineWidth = 4.5;
  g.lineJoin = "round";
  g.stroke();

  // 글자
  g.font = `600 44px ${BUBBLE_FONT}`;
  g.textAlign = "center";
  g.textBaseline = "middle";
  g.fillStyle = "#fff6e5";
  g.fillText(text, w / 2, y0 + bodyH / 2 + 2);

  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 4;
  return { texture: t, aspect: w / h };
}
