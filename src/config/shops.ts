import type { Lang } from "@/i18n/config";

/**
 * 마을 가게 설정. 화면 코드와 분리해 두었으니 이 파일만 고치면 됩니다.
 *
 * 주의: 실제 제휴 ID·상품 정보·가격은 넣지 않았습니다. 모두 자리표시자(placeholder)입니다.
 * TODO(출시 후): 실제 상품과 링크가 정해지면 products 의 title/desc/url 을 채우세요.
 *   - url 이 null 이면 버튼이 "준비 중"으로 비활성화됩니다.
 *   - 제휴 링크를 넣는다면 화면에 "제휴 링크" 표시가 필요할 수 있습니다(광고 표시 의무 확인).
 */

type Text = Record<Lang, string>;

export type Product = {
  title: Text;
  desc: Text;
  /** 외부 쇼핑 링크. 정해지기 전에는 null */
  url: string | null;
};

export type Shop = {
  id: string;
  name: Text;
  tagline: Text;
  /** 지붕·간판 색 */
  roof: string;
  wall: string;
  /** 2.5D 마을 그림 위 위치(viewBox 0 0 360 420 기준) */
  x: number;
  y: number;
  products: Product[];
};

const placeholder = (ko: string, en: string): Product[] =>
  [1, 2].map((n) => ({
    title: { ko: `${ko} 상품 ${n} (준비 중)`, en: `${en} item ${n} (coming soon)` },
    desc: { ko: "상품 정보가 들어갈 자리예요.", en: "Product details will go here." },
    url: null,
  }));

export const SHOPS: Shop[] = [
  { id: "toys", name: { ko: "나무 장난감 공방", en: "Wooden Toy Workshop" }, tagline: { ko: "작은 손에 쥐어 줄 선물", en: "Gifts for little hands" }, roof: "#d64545", wall: "#f3e1c4", x: 70, y: 150, products: placeholder("장난감", "Toy") },
  { id: "bakery", name: { ko: "따끈 빵집", en: "Warm Bakery" }, tagline: { ko: "슈톨렌과 진저 쿠키 냄새", en: "Smells of stollen and ginger cookies" }, roof: "#c27b40", wall: "#fff0dc", x: 180, y: 120, products: placeholder("베이커리", "Bakery") },
  { id: "flowers", name: { ko: "겨울 꽃집", en: "Winter Florist" }, tagline: { ko: "포인세티아와 리스", en: "Poinsettias and wreaths" }, roof: "#2e7d57", wall: "#f6efe6", x: 290, y: 150, products: placeholder("꽃", "Flower") },
  { id: "books", name: { ko: "눈 오는 책방", en: "Snowy Bookshop" }, tagline: { ko: "겨울밤에 읽을 이야기", en: "Stories for winter nights" }, roof: "#4d6bd8", wall: "#efe8dc", x: 70, y: 280, products: placeholder("책", "Book") },
  { id: "knit", name: { ko: "털실 가게", en: "Yarn Shop" }, tagline: { ko: "목도리와 장갑", en: "Scarves and mittens" }, roof: "#b04a7a", wall: "#f7e7ee", x: 180, y: 305, products: placeholder("니트", "Knit") },
  { id: "tea", name: { ko: "모퉁이 찻집", en: "Corner Tea House" }, tagline: { ko: "코코아 한 잔 쉬어 가기", en: "Stop for a cup of cocoa" }, roof: "#7a4f2f", wall: "#f4e6d2", x: 290, y: 280, products: placeholder("음료", "Drink") },
];
