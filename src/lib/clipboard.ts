/** 클립보드 복사. 최신 API가 막힌 인앱 브라우저용 폴백 포함. 성공 여부를 돌려줍니다. */
export async function copyText(text: string): Promise<boolean> {
  try {
    if (navigator.clipboard && window.isSecureContext) {
      await navigator.clipboard.writeText(text);
      return true;
    }
  } catch {
    // 아래 폴백으로 진행
  }
  try {
    const ta = document.createElement("textarea");
    ta.value = text;
    ta.setAttribute("readonly", "");
    ta.style.position = "fixed";
    ta.style.top = "-1000px";
    ta.style.opacity = "0";
    document.body.appendChild(ta);
    ta.select();
    ta.setSelectionRange(0, text.length);
    const ok = document.execCommand("copy");
    document.body.removeChild(ta);
    return ok;
  } catch {
    return false;
  }
}

export function canWebShare(data: ShareData): boolean {
  return typeof navigator !== "undefined" && typeof navigator.share === "function" &&
    (typeof navigator.canShare !== "function" || navigator.canShare(data));
}
