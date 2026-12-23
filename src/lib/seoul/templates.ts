/**
 * 다국어 카드 문구 템플릿. 영어가 기본(첫 번째)이고, 서울에 사는 외국인이 고향의 가족·친구에게
 * 보내거나 서울 친구에게 보낼 만한 짧은 문구입니다. 문구는 직접 작성했습니다.
 */
export type TemplateLang = { code: string; label: string; lines: string[] };

export const CARD_TEMPLATES: readonly TemplateLang[] = [
  {
    code: "en",
    label: "English",
    lines: [
      "Merry Christmas from Seoul! The city is covered in lights and I wish you were here to see it with me.",
      "My first Christmas in Seoul. Cold streets, warm hotteok and you on my mind. Love you!",
      "Thank you for making Seoul feel like home this year. Merry Christmas, my friend!",
    ],
  },
  {
    code: "ko",
    label: "한국어",
    lines: [
      "메리 크리스마스! 서울은 지금 반짝이는 불빛으로 가득해요. 함께 보면 좋겠어요.",
      "서울에서 맞는 첫 크리스마스예요. 올해 곁에 있어 줘서 정말 고마워요.",
      "따뜻한 연말 보내고, 새해에도 자주 만나요. 메리 크리스마스!",
    ],
  },
  {
    code: "ja",
    label: "日本語",
    lines: [
      "ソウルからメリークリスマス！街はイルミネーションでいっぱいです。一緒に見られたらいいのに。",
      "ソウルで迎える初めてのクリスマス。今年もありがとう。よいお年を！",
    ],
  },
  {
    code: "zh",
    label: "中文",
    lines: [
      "来自首尔的圣诞祝福！整座城市都亮起了灯，真希望你也在这里。",
      "这是我在首尔的第一个圣诞节。谢谢你今年的陪伴，新年快乐！",
    ],
  },
  {
    code: "es",
    label: "Español",
    lines: [
      "¡Feliz Navidad desde Seúl! La ciudad está llena de luces y me encantaría que estuvieras aquí.",
      "Mi primera Navidad en Seúl. Gracias por estar cerca aunque estemos lejos. ¡Un abrazo!",
    ],
  },
  {
    code: "fr",
    label: "Français",
    lines: [
      "Joyeux Noël depuis Séoul ! La ville brille de mille lumières et j'aimerais que tu sois là.",
      "Mon premier Noël à Séoul. Merci d'avoir rendu cette année si douce. Bonnes fêtes !",
    ],
  },
  {
    code: "de",
    label: "Deutsch",
    lines: [
      "Frohe Weihnachten aus Seoul! Die Stadt leuchtet überall, ich wünschte, du wärst hier.",
      "Mein erstes Weihnachten in Seoul. Danke, dass du dieses Jahr für mich da warst!",
    ],
  },
  {
    code: "vi",
    label: "Tiếng Việt",
    lines: [
      "Giáng sinh vui vẻ từ Seoul! Thành phố rực rỡ ánh đèn, ước gì bạn ở đây cùng mình.",
      "Giáng sinh đầu tiên của mình ở Seoul. Cảm ơn bạn vì một năm thật ấm áp!",
    ],
  },
  {
    code: "th",
    label: "ภาษาไทย",
    lines: [
      "สุขสันต์วันคริสต์มาสจากโซล! เมืองเต็มไปด้วยแสงไฟ อยากให้เธออยู่ตรงนี้ด้วยจัง",
      "คริสต์มาสแรกของฉันที่โซล ขอบคุณที่อยู่ข้างกันตลอดปีนี้นะ",
    ],
  },
  {
    code: "id",
    label: "Bahasa Indonesia",
    lines: [
      "Selamat Natal dari Seoul! Kota ini penuh lampu, andai kamu ada di sini bersamaku.",
      "Natal pertamaku di Seoul. Terima kasih sudah menemani tahun ini!",
    ],
  },
  {
    code: "pt",
    label: "Português",
    lines: [
      "Feliz Natal de Seul! A cidade está cheia de luzes e eu queria que você estivesse aqui.",
      "Meu primeiro Natal em Seul. Obrigado por este ano tão especial!",
    ],
  },
  {
    code: "ru",
    label: "Русский",
    lines: [
      "С Рождеством из Сеула! Город весь в огнях, жаль, что тебя нет рядом.",
      "Моё первое Рождество в Сеуле. Спасибо, что был рядом в этом году!",
    ],
  },
];

export function templatesFor(code: string): TemplateLang {
  return CARD_TEMPLATES.find((t) => t.code === code) ?? CARD_TEMPLATES[0];
}
