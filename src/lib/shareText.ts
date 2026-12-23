import type { Card } from "./card";
import type { Letter } from "./letter";
import type { Tree } from "./tree";
import type { Wish } from "./wish";

/** 공유 문구 자동 생성. 같은 입력이면 같은 문구가 나오도록 seed로 고릅니다. */
function pick<T>(list: readonly T[], seed: string): T {
  let h = 0;
  for (const ch of seed) h = (h * 31 + ch.charCodeAt(0)) >>> 0;
  return list[h % list.length];
}

export function cardShareText(card: Pick<Card, "to" | "from">): string {
  const lines = [
    `${card.to}님, ${card.from}님이 보낸 크리스마스 카드가 도착했어요.`,
    `${card.from}님이 ${card.to}님에게 크리스마스 카드를 보냈어요. 봉투를 열어 보세요!`,
    `띵동, ${card.to}님 앞으로 크리스마스 카드 한 통이 왔어요. 보낸 사람: ${card.from}`,
  ];
  return pick(lines, card.to + card.from);
}

export function treeShareText(tree: Pick<Tree, "name">, mode: "owner" | "visitor"): string {
  if (mode === "visitor") {
    return `${tree.name}님 트리에 오너먼트를 달았어요. 이 링크를 열면 내 흔적이 보여요!`;
  }
  const lines = [
    `${tree.name}님의 크리스마스 트리예요. 오너먼트 하나 달아 주세요!`,
    `${tree.name}님 트리가 아직 허전해요. 들러서 한마디 남겨 줄래요?`,
    `크리스마스까지 ${tree.name}님 트리를 같이 꾸며 주세요.`,
  ];
  return pick(lines, tree.name);
}

export function letterShareText(letter: Pick<Letter, "to" | "from">): string {
  return `${letter.to}님에게 ${letter.from}님의 봉인 편지가 왔어요. 크리스마스 아침에 열려요.`;
}

export function wishShareText(wish: Pick<Wish, "name">): string {
  return `${wish.name}님의 크리스마스 소원 카드예요. 함께 빌어 주세요.`;
}
