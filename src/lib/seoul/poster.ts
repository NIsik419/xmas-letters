import { brandBaseline, STORY } from "@/lib/village3d/policy";
import { SLOTS } from "@/lib/tree";
import { countryOf, type Country } from "./countries";

/**
 * 9:16 스토리 포스터(1080x1920)를 캔버스로 그립니다. 외부 이미지·폰트 없이 도형만 사용.
 * 인스타 스토리 위쪽(프로필·진행바)·아래쪽(답장 줄) 가림 영역에는 중요한 글자를 두지 않습니다.
 */
export const FONT = `"Apple SD Gothic Neo", "Noto Sans KR", "Malgun Gothic", system-ui, sans-serif`;

export type PosterOrnament = { slot: number; color?: string; country?: string };
export type PosterArt =
  | { kind: "tree"; ornaments: PosterOrnament[] }
  | { kind: "stamps"; zones: Array<{ label: string; done: boolean; color?: string }> }
  | { kind: "lantern" }
  | { kind: "type"; emoji: string; colors: [string, string] };

export type PosterInput = {
  kicker: string;
  title: string;
  lines: string[];
  art: PosterArt;
  flags?: Array<{ code: string; count: number }>;
  cta: string;
  brand: string;
};

export function paintFlag(g: CanvasRenderingContext2D, c: Country, x: number, y: number, w: number, h: number) {
  const col = c.colors;
  const rect = (rx: number, ry: number, rw: number, rh: number, f: string) => {
    g.fillStyle = f;
    g.fillRect(rx, ry, rw, rh);
  };
  switch (c.pattern) {
    case "h":
      col.forEach((f, i) => rect(x, y + (h / col.length) * i, w, h / col.length + 1, f));
      break;
    case "v":
      col.forEach((f, i) => rect(x + (w / col.length) * i, y, w / col.length + 1, h, f));
      break;
    case "disc":
    case "taegeuk":
      rect(x, y, w, h, col[0]);
      if (c.pattern === "disc") {
        g.fillStyle = col[1];
        g.beginPath();
        g.arc(x + w / 2, y + h / 2, h * 0.22, 0, Math.PI * 2);
        g.fill();
      } else {
        g.fillStyle = col[1];
        g.beginPath();
        g.arc(x + w / 2, y + h / 2, h * 0.22, Math.PI, 0);
        g.fill();
        g.fillStyle = col[2];
        g.beginPath();
        g.arc(x + w / 2, y + h / 2, h * 0.22, 0, Math.PI);
        g.fill();
      }
      break;
    case "nordic":
      rect(x, y, w, h, col[0]);
      rect(x, y + h * 0.42, w, h * 0.16, col[1]);
      rect(x + w * 0.32, y, w * 0.14, h, col[1]);
      break;
    case "cross":
      rect(x, y, w, h, col[0]);
      rect(x, y + h * 0.4, w, h * 0.2, "#ffffff");
      rect(x + w * 0.4, y, w * 0.2, h, "#ffffff");
      rect(x, y + h * 0.44, w, h * 0.12, col[1]);
      rect(x + w * 0.44, y, w * 0.12, h, col[1]);
      break;
    case "canton":
      for (let i = 0; i < 6; i++) rect(x, y + (h / 6) * i, w, h / 6 + 1, i % 2 ? col[1] : col[0]);
      rect(x, y, w * 0.5, h * 0.5, col[2]);
      break;
    case "star":
      rect(x, y, w, h, col[0]);
      star(g, x + w / 2, y + h / 2, h * 0.25, h * 0.1, col[1]);
      break;
  }
}

function star(g: CanvasRenderingContext2D, cx: number, cy: number, r1: number, r2: number, fill: string) {
  g.fillStyle = fill;
  g.beginPath();
  for (let i = 0; i < 10; i++) {
    const r = i % 2 ? r2 : r1;
    const a = (i / 10) * Math.PI * 2 - Math.PI / 2;
    g.lineTo(cx + Math.cos(a) * r, cy + Math.sin(a) * r);
  }
  g.closePath();
  g.fill();
}

export function flagBall(g: CanvasRenderingContext2D, code: string | undefined, cx: number, cy: number, r: number) {
  const c = countryOf(code) ?? countryOf("XX")!;
  g.save();
  g.fillStyle = "#c9a24a";
  g.fillRect(cx - r * 0.3, cy - r * 1.25, r * 0.6, r * 0.4);
  g.beginPath();
  g.arc(cx, cy, r, 0, Math.PI * 2);
  g.clip();
  paintFlag(g, c, cx - r, cy - r, r * 2, r * 2);
  g.restore();
  g.save();
  g.strokeStyle = "rgba(0,0,0,0.25)";
  g.lineWidth = Math.max(1, r * 0.06);
  g.beginPath();
  g.arc(cx, cy, r, 0, Math.PI * 2);
  g.stroke();
  g.fillStyle = "rgba(255,255,255,0.4)";
  g.beginPath();
  g.ellipse(cx - r * 0.35, cy - r * 0.4, r * 0.28, r * 0.17, -0.5, 0, Math.PI * 2);
  g.fill();
  g.restore();
}

function wrap(g: CanvasRenderingContext2D, text: string, maxW: number): string[] {
  const words = text.includes(" ") ? text.split(" ") : [...text];
  const sep = text.includes(" ") ? " " : "";
  const out: string[] = [];
  let line = "";
  for (const w of words) {
    const test = line ? line + sep + w : w;
    if (g.measureText(test).width > maxW && line) {
      out.push(line);
      line = w;
    } else line = test;
  }
  if (line) out.push(line);
  return out;
}

/** 아래쪽 서울 실루엣: 산, 남산타워, 빌딩, 다리 불빛 */
function skyline(g: CanvasRenderingContext2D, W: number, base: number) {
  g.fillStyle = "#1a2350";
  g.beginPath();
  g.moveTo(0, base);
  g.bezierCurveTo(W * 0.15, base - 260, W * 0.3, base - 210, W * 0.45, base - 330);
  g.bezierCurveTo(W * 0.6, base - 220, W * 0.8, base - 300, W, base - 200);
  g.lineTo(W, base);
  g.fill();
  // 남산타워
  const tx = W * 0.45;
  const ty = base - 330;
  g.fillStyle = "#e9ecfb";
  g.fillRect(tx - 6, ty - 190, 12, 190);
  g.fillRect(tx - 30, ty - 150, 60, 26);
  g.fillRect(tx - 18, ty - 124, 36, 14);
  g.fillRect(tx - 2, ty - 260, 4, 70);
  g.fillStyle = "#ffcf70";
  g.fillRect(tx - 26, ty - 142, 52, 8);
  // 빌딩
  for (let i = 0; i < 26; i++) {
    const bw = 34 + ((i * 37) % 40);
    const bh = 90 + ((i * 53) % 170);
    const bx = (i * 47) % W;
    g.fillStyle = i % 2 ? "#141b3f" : "#18204a";
    g.fillRect(bx, base - bh, bw, bh);
    g.fillStyle = "rgba(255,207,112,0.75)";
    for (let wy = base - bh + 14; wy < base - 10; wy += 22) for (let wx = bx + 7; wx < bx + bw - 8; wx += 14) if ((wx * 7 + wy * 3) % 5 < 2) g.fillRect(wx, wy, 6, 9);
  }
  // 한강과 다리
  g.fillStyle = "#0d1330";
  g.fillRect(0, base, W, STORY.height - base);
  g.strokeStyle = "rgba(143,182,255,0.8)";
  g.lineWidth = 4;
  g.beginPath();
  for (let x = 0; x <= W; x += 6) g.lineTo(x, base + 30 - Math.sin((x / W) * Math.PI) * 26);
  g.stroke();
  for (let x = 30; x < W; x += 60) {
    g.fillStyle = ["#ffcf70", "#ff8fb1", "#8fb6ff", "#7fe0a8"][(x / 60) % 4 | 0];
    g.beginPath();
    g.arc(x, base + 30 - Math.sin((x / W) * Math.PI) * 26, 5, 0, Math.PI * 2);
    g.fill();
  }
}

function drawTree(g: CanvasRenderingContext2D, ornaments: PosterOrnament[], cx: number, top: number, h: number) {
  const s = h / 360;
  const ox = cx - 150 * s;
  g.save();
  g.translate(ox, top);
  g.scale(s, s);
  g.fillStyle = "#2e7d57";
  g.beginPath();
  g.moveTo(150, 30);
  [[230, 140], [195, 140], [255, 230], [215, 230], [280, 320], [20, 320], [85, 230], [45, 230], [105, 140], [70, 140]].forEach(([x, y]) => g.lineTo(x, y));
  g.closePath();
  g.fill();
  g.fillStyle = "#24664a";
  g.beginPath();
  g.moveTo(150, 30);
  g.lineTo(230, 140);
  g.lineTo(195, 140);
  g.lineTo(255, 230);
  g.lineTo(215, 230);
  g.lineTo(280, 320);
  g.lineTo(150, 320);
  g.closePath();
  g.fill();
  g.fillStyle = "#6b4329";
  g.fillRect(132, 320, 36, 34);
  star(g, 150, 22, 20, 8, "#ffcf70");
  g.restore();
  for (const o of ornaments) {
    const p = SLOTS[o.slot];
    if (!p) continue;
    const x = ox + p.x * s;
    const y = top + p.y * s;
    if (o.country) flagBall(g, o.country, x, y, 17 * s * 1.2);
    else {
      g.fillStyle = o.color ?? "#e8605c";
      g.beginPath();
      g.arc(x, y, 14 * s, 0, Math.PI * 2);
      g.fill();
    }
  }
}

export async function drawPoster(input: PosterInput): Promise<Blob> {
  const W = STORY.width;
  const H = STORY.height;
  const c = document.createElement("canvas");
  c.width = W;
  c.height = H;
  const g = c.getContext("2d")!;
  const bg = g.createLinearGradient(0, 0, 0, H);
  bg.addColorStop(0, "#0b1229");
  bg.addColorStop(0.55, "#1d2a55");
  bg.addColorStop(1, "#2b3570");
  g.fillStyle = bg;
  g.fillRect(0, 0, W, H);
  for (let i = 0; i < 140; i++) {
    g.fillStyle = `rgba(255,246,216,${0.25 + (i % 4) * 0.15})`;
    g.beginPath();
    g.arc((i * 137) % W, (i * 271) % (H * 0.7), 1.5 + (i % 3), 0, Math.PI * 2);
    g.fill();
  }
  // 달
  const moon = g.createRadialGradient(900, 170, 10, 900, 170, 170);
  moon.addColorStop(0, "rgba(255,240,200,0.9)");
  moon.addColorStop(0.35, "rgba(255,240,200,0.35)");
  moon.addColorStop(1, "rgba(255,240,200,0)");
  g.fillStyle = moon;
  g.fillRect(720, 0, 360, 360);
  g.fillStyle = "#fff3c8";
  g.beginPath();
  g.arc(900, 170, 50, 0, Math.PI * 2);
  g.fill();

  skyline(g, W, 1440);

  // 글자(위쪽 가림 250px 아래부터)
  g.textAlign = "center";
  g.fillStyle = "#ffcf70";
  g.font = `700 30px ${FONT}`;
  if ("letterSpacing" in g) (g as CanvasRenderingContext2D & { letterSpacing: string }).letterSpacing = "6px";
  g.fillText(input.kicker, W / 2, 320);
  if ("letterSpacing" in g) (g as CanvasRenderingContext2D & { letterSpacing: string }).letterSpacing = "0px";
  g.fillStyle = "#fff6e5";
  g.font = `800 78px ${FONT}`;
  let y = 420;
  for (const line of wrap(g, input.title, W - 160).slice(0, 3)) {
    g.fillText(line, W / 2, y);
    y += 92;
  }
  g.font = `500 40px ${FONT}`;
  g.fillStyle = "rgba(255,246,229,0.85)";
  for (const l of input.lines) {
    for (const line of wrap(g, l, W - 200).slice(0, 2)) {
      g.fillText(line, W / 2, y + 10);
      y += 54;
    }
  }

  // 그림 영역
  const artTop = Math.max(y + 40, 700);
  const artBottom = input.flags?.length ? 1150 : 1260;
  const art = input.art;
  if (art.kind === "tree") drawTree(g, art.ornaments, W / 2, artTop, artBottom - artTop);
  else if (art.kind === "stamps") {
    const cols = 3;
    const size = 160;
    const gap = 70;
    const startX = W / 2 - (cols * size + (cols - 1) * gap) / 2;
    art.zones.forEach((z, i) => {
      const x = startX + (i % cols) * (size + gap);
      const yy = artTop + Math.floor(i / cols) * (size + 120);
      g.save();
      g.translate(x + size / 2, yy + size / 2);
      g.fillStyle = z.done ? z.color ?? "#c33f3f" : "rgba(11,18,41,0.6)";
      g.beginPath();
      g.arc(0, 0, size / 2, 0, Math.PI * 2);
      g.fill();
      g.strokeStyle = z.done ? "#ffcf70" : "rgba(255,255,255,0.35)";
      g.lineWidth = 6;
      g.setLineDash(z.done ? [] : [12, 10]);
      g.stroke();
      g.setLineDash([]);
      if (z.done) star(g, 0, 0, 44, 18, "#ffcf70");
      g.fillStyle = z.done ? "#fff6e5" : "rgba(255,246,229,0.55)";
      g.font = `700 30px ${FONT}`;
      g.fillText(z.label, 0, size / 2 + 48);
      g.restore();
    });
  } else if (art.kind === "lantern") {
    for (let i = 0; i < 9; i++) {
      const lx = 160 + ((i * 197) % 760);
      const ly = artTop + ((i * 131) % (artBottom - artTop - 120));
      const s = 0.6 + (i % 3) * 0.3;
      const glow = g.createRadialGradient(lx, ly, 4, lx, ly, 110 * s);
      glow.addColorStop(0, "rgba(255,180,92,0.55)");
      glow.addColorStop(1, "rgba(255,180,92,0)");
      g.fillStyle = glow;
      g.fillRect(lx - 120 * s, ly - 120 * s, 240 * s, 240 * s);
      g.fillStyle = "#ffb45c";
      g.beginPath();
      g.moveTo(lx - 36 * s, ly - 50 * s);
      g.lineTo(lx + 36 * s, ly - 50 * s);
      g.lineTo(lx + 26 * s, ly + 50 * s);
      g.lineTo(lx - 26 * s, ly + 50 * s);
      g.closePath();
      g.fill();
      g.fillStyle = "#ffe39a";
      g.fillRect(lx - 14 * s, ly + 20 * s, 28 * s, 24 * s);
    }
  } else if (art.kind === "type") {
    const cy = (artTop + artBottom) / 2;
    const grad = g.createRadialGradient(W / 2, cy, 20, W / 2, cy, 300);
    grad.addColorStop(0, art.colors[0]);
    grad.addColorStop(1, art.colors[1]);
    g.fillStyle = grad;
    g.beginPath();
    g.arc(W / 2, cy, 260, 0, Math.PI * 2);
    g.fill();
    g.font = `200px ${FONT}`;
    g.textBaseline = "middle";
    g.fillText(art.emoji, W / 2, cy + 10);
    g.textBaseline = "alphabetic";
  }

  // 나라 국기 줄
  if (input.flags?.length) {
    const list = input.flags.slice(0, 5);
    const step = 150;
    const x0 = W / 2 - ((list.length - 1) * step) / 2;
    list.forEach((f, i) => {
      flagBall(g, f.code, x0 + i * step, 1250, 44);
      g.fillStyle = "#fff6e5";
      g.font = `700 30px ${FONT}`;
      g.fillText(`×${f.count}`, x0 + i * step, 1335);
    });
  }

  // 아래: 권하는 말 + 서비스명(아래 가림 300px 위)
  const by = brandBaseline(H);
  g.fillStyle = "rgba(255,246,229,0.92)";
  g.font = `600 36px ${FONT}`;
  g.fillText(input.cta, W / 2, by - 60);
  g.fillStyle = "#ffe7b0";
  g.font = `700 40px ${FONT}`;
  g.fillText(`✦ ${input.brand}`, W / 2, by);
  return await new Promise<Blob>((res, rej) => c.toBlob((b) => (b ? res(b) : rej(new Error("toBlob failed"))), "image/png"));
}

/** 공유 시트가 되면 공유, 아니면 내려받기 */
export async function shareOrDownload(blob: Blob, filename: string, title: string): Promise<"shared" | "saved" | "cancel"> {
  const file = new File([blob], filename, { type: "image/png" });
  const nav = navigator as Navigator & { canShare?: (d: ShareData) => boolean };
  if (nav.canShare?.({ files: [file] }) && typeof nav.share === "function") {
    try {
      await nav.share({ files: [file], title });
      return "shared";
    } catch (e) {
      if ((e as DOMException)?.name === "AbortError") return "cancel";
    }
  }
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  window.setTimeout(() => URL.revokeObjectURL(url), 4000);
  return "saved";
}

/** 사진을 비율을 지키며 꽉 채울 때 잘라 쓸 원본 영역(가운데 기준) */
export function coverRect(srcW: number, srcH: number, dstW: number, dstH: number): { sx: number; sy: number; sw: number; sh: number } {
  const s = Math.max(dstW / srcW, dstH / srcH);
  const sw = dstW / s;
  const sh = dstH / s;
  return { sx: (srcW - sw) / 2, sy: (srcH - sh) / 2, sw, sh };
}

export type WishPosterInput = {
  /** 3D 마을 화면(캡처). 없으면 밤하늘 배경 */
  image?: CanvasImageSource & { width: number; height: number };
  kicker: string;
  title: string;
  wish: string;
  country?: string;
  countryLabel?: string;
  cta: string;
  brand: string;
};

/**
 * 연말 모드 소원등 포스터(1080x1920): 마을 화면을 꽉 채우고, 위에는 제목, 아래에는 소원 카드와 서비스 이름.
 * 배포 주소는 넣지 않습니다(링크는 공유할 때 함께 보냄).
 */
export async function drawWishPoster(input: WishPosterInput): Promise<Blob> {
  const W = STORY.width;
  const H = STORY.height;
  const c = document.createElement("canvas");
  c.width = W;
  c.height = H;
  const g = c.getContext("2d")!;
  if (input.image && input.image.width > 0 && input.image.height > 0) {
    const r = coverRect(input.image.width, input.image.height, W, H);
    g.drawImage(input.image, r.sx, r.sy, r.sw, r.sh, 0, 0, W, H);
  } else {
    const bg = g.createLinearGradient(0, 0, 0, H);
    bg.addColorStop(0, "#0b1229");
    bg.addColorStop(1, "#2b3570");
    g.fillStyle = bg;
    g.fillRect(0, 0, W, H);
    skyline(g, W, 1440);
  }
  // 글자가 잘 읽히도록 위·아래 어둡게
  const top = g.createLinearGradient(0, 0, 0, 720);
  top.addColorStop(0, "rgba(8,12,30,0.92)");
  top.addColorStop(0.62, "rgba(8,12,30,0.7)");
  top.addColorStop(1, "rgba(8,12,30,0)");
  g.fillStyle = top;
  g.fillRect(0, 0, W, 720);
  const bot = g.createLinearGradient(0, 1050, 0, H);
  bot.addColorStop(0, "rgba(8,12,30,0)");
  bot.addColorStop(0.35, "rgba(8,12,30,0.78)");
  bot.addColorStop(1, "rgba(8,12,30,0.95)");
  g.fillStyle = bot;
  g.fillRect(0, 1050, W, H - 1050);

  g.textAlign = "center";
  g.fillStyle = "#ffcf70";
  g.font = `700 30px ${FONT}`;
  if ("letterSpacing" in g) (g as CanvasRenderingContext2D & { letterSpacing: string }).letterSpacing = "6px";
  g.fillText(input.kicker, W / 2, 320);
  if ("letterSpacing" in g) (g as CanvasRenderingContext2D & { letterSpacing: string }).letterSpacing = "0px";
  g.fillStyle = "#fff6e5";
  g.font = `800 76px ${FONT}`;
  let y = 420;
  for (const line of wrap(g, input.title, W - 160).slice(0, 2)) {
    g.fillText(line, W / 2, y);
    y += 90;
  }

  // 소원 카드
  g.font = `600 46px ${FONT}`;
  const lines = wrap(g, `“${input.wish}”`, W - 260).slice(0, 3);
  const cardH = 150 + lines.length * 62;
  const cardY = 1250 - cardH / 2;
  g.fillStyle = "rgba(11,18,41,0.82)";
  roundRect(g, 90, cardY, W - 180, cardH, 36);
  g.fill();
  g.strokeStyle = "rgba(255,207,112,0.7)";
  g.lineWidth = 4;
  g.stroke();
  if (input.country) flagBall(g, input.country, W / 2, cardY, 40);
  g.fillStyle = "#fff6e5";
  let ly = cardY + 92;
  for (const line of lines) {
    g.fillText(line, W / 2, ly + 20);
    ly += 62;
  }
  if (input.countryLabel) {
    g.font = `500 30px ${FONT}`;
    g.fillStyle = "rgba(255,246,229,0.7)";
    g.fillText(input.countryLabel, W / 2, cardY + cardH - 30);
  }

  const by = brandBaseline(H);
  g.fillStyle = "rgba(255,246,229,0.92)";
  g.font = `600 36px ${FONT}`;
  g.fillText(input.cta, W / 2, by - 60);
  g.fillStyle = "#ffe7b0";
  g.font = `700 40px ${FONT}`;
  g.fillText(`✦ ${input.brand}`, W / 2, by);
  return await new Promise<Blob>((res, rej) => c.toBlob((b) => (b ? res(b) : rej(new Error("toBlob failed"))), "image/png"));
}

function roundRect(g: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number) {
  g.beginPath();
  g.moveTo(x + r, y);
  g.arcTo(x + w, y, x + w, y + h, r);
  g.arcTo(x + w, y + h, x, y + h, r);
  g.arcTo(x, y + h, x, y, r);
  g.arcTo(x, y, x + w, y, r);
  g.closePath();
}
