export type Handicap = "normal" | "plus_weak" | "plus_strong" | "minus_weak" | "minus_strong";
export type Intensity = "mild" | "standard" | "chaos";
export type EventKind =
  | "forward1"
  | "forward2"
  | "back1"
  | "back2"
  | "opposite"
  | "matanoma"
  | "ninin"
  | "bonus3"
  | "even5"
  | "odd5"
  | "seven5"
  | "lowZero"
  | "double"
  | "single5"
  | "three5"
  | "multiInvalid"
  | "pinmove"
  | "doubleThrow"
  | "anything"
  | "soccer"
  | "baseball"
  | "blind"
  | "parking"
  | "bomb"
  | "katana"
  | "half"
  | "cap5"
  | "threeZero"
  | "normal";
export type EventBadge = "rare" | "chance" | "team" | "challenge" | "position" | null;
export interface PartyEvent {
  kind: EventKind;
  title: string;
  detail: string;
  /** Team that must place the obstacle (路上駐車カード) */
  by?: string;
}
export const EVENTS: Record<EventKind, PartyEvent> = {
  forward1: { kind: "forward1", title: "1歩前へ", detail: "投球ラインから1歩前に出て投げる" },
  forward2: { kind: "forward2", title: "2歩前へ", detail: "投球ラインから2歩前に出て投げる" },
  back1: { kind: "back1", title: "1歩後ろへ", detail: "投球ラインから1歩後ろに下がって投げる" },
  back2: { kind: "back2", title: "2歩後退", detail: "投球ラインから2歩後ろに下がって投げる" },
  opposite: { kind: "opposite", title: "逆手スロー", detail: "利き手と逆の手で投げる" },
  matanoma: {
    kind: "matanoma",
    title: "股の間スロー",
    detail: "ピンに背を向けて、股の間から投げる",
  },
  ninin: {
    kind: "ninin",
    title: "二人羽織スロー",
    detail: "チームの仲間1人と一緒に棒を握って投げる",
  },
  bonus3: { kind: "bonus3", title: "ラッキー+3点", detail: "1本以上倒すと得点に+3点" },
  even5: { kind: "even5", title: "偶数なら+5点", detail: "基本得点が偶数なら+5点" },
  odd5: {
    kind: "odd5",
    title: "一匹狼カード",
    detail: "「群れるな、割り切れるな！」奇数の得点なら+5点",
  },
  seven5: {
    kind: "seven5",
    title: "フィーバーカード",
    detail: "「7で大当たり！」ちょうど7点なら+5点",
  },
  lowZero: {
    kind: "lowZero",
    title: "足切りカード",
    detail: "「小さな点では通れません！」5点以下なら0点、6点以上はそのまま",
  },
  double: { kind: "double", title: "得点2倍チャンス", detail: "この投球の基本得点が2倍に" },
  single5: { kind: "single5", title: "一本狙いボーナス", detail: "ちょうど1本倒すと+5点" },
  three5: { kind: "three5", title: "3本以上で+5点", detail: "3本以上倒すと+5点" },
  multiInvalid: {
    kind: "multiInvalid",
    title: "複数倒し無効",
    detail: "2本以上倒すと0点。1本だけを狙う",
  },
  pinmove: {
    kind: "pinmove",
    title: "ピン移動チャンス",
    detail: "好きなピンを1本、好きな場所へ移動できる",
  },
  doubleThrow: {
    kind: "doubleThrow",
    title: "ダブルスロー",
    detail: "このターンは2回投げられる。1投ずつ入力",
  },
  anything: {
    kind: "anything",
    title: "なんでもスロー",
    detail: "モルック棒以外なら何を投げてもOK。靴でも木の枝でも",
  },
  soccer: {
    kind: "soccer",
    title: "サッカーボール",
    detail: "サッカーボールで倒す。蹴っても投げてもOK",
  },
  baseball: {
    kind: "baseball",
    title: "野球ボール",
    detail: "野球ボールを投げてピンを倒す",
  },
  half: { kind: "half", title: "得点半減", detail: "基本得点を半分に（小数点以下切り捨て）" },
  cap5: { kind: "cap5", title: "上限5点", detail: "この投球は最大5点" },
  threeZero: { kind: "threeZero", title: "3本以上0点", detail: "3本以上倒すと0点" },
  normal: { kind: "normal", title: "通常投球", detail: "補正なしで投げる" },
  blind: { kind: "blind", title: "冬眠", detail: "目を閉じて投げる" },
  parking: { kind: "parking", title: "路上駐車", detail: "相手チームが障害物を置く" },
  bomb: { kind: "bomb", title: "時限爆弾", detail: "0点なら25点へ転落" },
  katana: { kind: "katana", title: "刀狩り", detail: "得点ぶん他チームのトップから奪う" },
};
/** Party cards: catchy name + flavour line + concrete rule. */
export const CARDS: Partial<Record<EventKind, PartyEvent>> = {
  forward1: {
    kind: "forward1",
    title: "お代官様カード",
    detail: "「越後屋、お主も悪よのう…」投球ラインから1歩前に出て投げる",
  },
  double: {
    kind: "double",
    title: "一獲千金カード",
    detail: "「一気に成り上がれ！」この投球の得点が2倍。オーバーにはご用心",
  },
  even5: {
    kind: "even5",
    title: "割り勘カード",
    detail: "「きれいに2で割れて幹事も大助かり！」偶数の得点なら+5点",
  },
  odd5: EVENTS.odd5,
  seven5: EVENTS.seven5,
  lowZero: EVENTS.lowZero,
  pinmove: {
    kind: "pinmove",
    title: "地上げ屋カード",
    detail: "「立ち退き命令発動！」好きなピンを1本、好きな場所へ移動できる",
  },
  doubleThrow: {
    kind: "doubleThrow",
    title: "替え玉カード",
    detail: "「大将、もう1杯！」このターンは2回投げる。1投ずつ入力",
  },
  back1: {
    kind: "back1",
    title: "ソーシャルディスタンスカード",
    detail: "「ちょっと近すぎます！」投球ラインから1歩下がって投げる",
  },
  back2: {
    kind: "back2",
    title: "バック・トゥ・ザ・フューチャーカード",
    detail: "「時空の歪みで巻き戻された！」2歩下がって投げる",
  },
  opposite: {
    kind: "opposite",
    title: "利き腕封印カード",
    detail: "「利き腕の邪気が暴れ出した！」利き手と逆の手で投げる",
  },
  matanoma: {
    kind: "matanoma",
    title: "天橋立カード",
    detail: "「日本三景を眺めながら…」ピンに背を向けて股の間から投げる",
  },
  ninin: {
    kind: "ninin",
    title: "二人羽織カード",
    detail: "「ふたりの絆が試される！」チームの仲間と2人で1本の棒を持って一緒に投げる",
  },
  blind: {
    kind: "blind",
    title: "冬眠カード",
    detail: "「投球者はぐっすり夢の中…」目を閉じたまま、仲間の声だけを頼りに投げる",
  },
  parking: {
    kind: "parking",
    title: "路上駐車カード",
    detail:
      "「誰だこんなとこに停めたの！」相手チームがラインとピンの間に荷物を1つ置く。投球後すぐ撤去",
  },
  bomb: {
    kind: "bomb",
    title: "時限爆弾カード",
    detail: "「チクタク…」この投球で0点だと大爆発、25点へ転落",
  },
  katana: {
    kind: "katana",
    title: "刀狩りカード",
    detail: "「刀狩り発動！」取った点数ぶん、他チームのトップから点数を奪う",
  },
  anything: {
    kind: "anything",
    title: "断捨離カード",
    detail: "「棒を手放す時が来た！」モルック棒以外なら何を投げてもOK。靴でも木の枝でも",
  },
  soccer: {
    kind: "soccer",
    title: "キャプテン翼カード",
    detail: "「ボールはともだち！」サッカーボールで倒す。蹴っても投げてもOK",
  },
  baseball: {
    kind: "baseball",
    title: "甲子園カード",
    detail: "「目指せ全国制覇！」野球ボールを投げてピンを倒す",
  },
};
export const cardOf = (kind: EventKind): PartyEvent => CARDS[kind] ?? EVENTS[kind];
/** Individual matches read "人" instead of "チーム" in card text. */
export function localCard(e: PartyEvent, individual: boolean): PartyEvent {
  if (!individual) return e;
  const fix = (s: string) =>
    s
      .replace(/他チーム/g, "他の人")
      .replace(/相手チーム/g, "相手の人")
      .replace(/チームの仲間/g, "仲間")
      .replace(/チーム/g, "人");
  return { ...e, title: fix(e.title), detail: fix(e.detail) };
}
export type CardTone = "good" | "bad" | "surprise";
export const CARD_TONE: Partial<Record<EventKind, CardTone>> = {
  forward1: "good",
  double: "good",
  even5: "good",
  odd5: "good",
  seven5: "good",
  lowZero: "bad",
  pinmove: "good",
  doubleThrow: "good",
  back1: "bad",
  back2: "bad",
  opposite: "bad",
  matanoma: "bad",
  ninin: "bad",
  blind: "bad",
  parking: "bad",
  bomb: "bad",
  katana: "surprise",
  anything: "surprise",
  soccer: "surprise",
  baseball: "surprise",
};
export const toneOf = (kind: EventKind): CardTone => CARD_TONE[kind] ?? "good";
export const TONE_LABEL: Record<CardTone, string> = {
  good: "チャンスカード",
  bad: "ピンチカード",
  surprise: "サプライズカード",
};
export const RARE_CARDS: EventKind[] = [
  "blind",
  "parking",
  "bomb",
  "katana",
  "anything",
  "soccer",
  "baseball",
  "double",
];
export const SPECIAL_ITEMS = ["anything", "soccer", "baseball"] as const;
/** Combined share of the three non-mölkky throw cards, whatever is enabled. */
export const SPECIAL_CAP: Record<Intensity, number> = { mild: 5, standard: 7, chaos: 10 };
/** Card weights (percent) excluding the special-item slot. Each intensity + cap = 100. */
export const PARTY_WEIGHTS: Record<Intensity, [EventKind, number][]> = {
  mild: [
    ["forward1", 20],
    ["even5", 16],
    ["odd5", 8],
    ["seven5", 4],
    ["lowZero", 2],
    ["pinmove", 10],
    ["doubleThrow", 5],
    ["double", 3],
    ["back1", 12],
    ["opposite", 7],
    ["matanoma", 4],
    ["ninin", 4],
  ],
  standard: [
    ["forward1", 11],
    ["even5", 10],
    ["odd5", 4],
    ["seven5", 3],
    ["lowZero", 3],
    ["pinmove", 5],
    ["doubleThrow", 5],
    ["double", 5],
    ["back1", 11],
    ["back2", 6],
    ["opposite", 10],
    ["matanoma", 7],
    ["ninin", 6],
    ["blind", 4],
    ["katana", 3],
  ],
  chaos: [
    ["forward1", 6],
    ["even5", 6],
    ["odd5", 2],
    ["seven5", 2],
    ["lowZero", 2],
    ["pinmove", 3],
    ["doubleThrow", 4],
    ["double", 4],
    ["back1", 8],
    ["back2", 9],
    ["opposite", 10],
    ["matanoma", 8],
    ["ninin", 5],
    ["blind", 5],
    ["parking", 5],
    ["bomb", 5],
    ["katana", 6],
  ],
};
export const PARTY_EVENTS: PartyEvent[] = [
  ...new Set([...PARTY_WEIGHTS.chaos.map(([k]) => k), ...SPECIAL_ITEMS]),
].map(cardOf);
export type Frequency = "low" | "standard" | "always";
export const FREQUENCY_RATE: Record<Frequency, number> = { low: 0.2, standard: 1 / 3, always: 1 };
export const FREQUENCY_LABEL: Record<Frequency, string> = {
  low: "控えめ",
  standard: "標準",
  always: "毎回",
};
export interface PoolOptions {
  soccer: boolean;
  baseball: boolean;
  /** Teammate available for 二人羽織 */
  teammate: boolean;
  /** Double throw card only when the base rule is one throw */
  doubleThrow: boolean;
  /** 時限爆弾 only when the team is above the reset score */
  bomb?: boolean;
  pinch?: boolean;
  /** Recently drawn cards are skipped to avoid repeats */
  recent?: EventKind[];
}
export const COOLDOWN = 3;
export function partyPool(intensity: Intensity, o: PoolOptions): [EventKind, number][] {
  const items = SPECIAL_ITEMS.filter((k) => k === "anything" || o[k]);
  const share = SPECIAL_CAP[intensity] / items.length;
  const all: [EventKind, number][] = [
    ...PARTY_WEIGHTS[intensity].filter(
      ([k]) =>
        (k !== "ninin" || o.teammate) &&
        (o.pinch !== false || toneOf(k) !== "bad") &&
        (k !== "doubleThrow" || o.doubleThrow) &&
        (k !== "bomb" || o.bomb !== false),
    ),
    ...items.map((k): [EventKind, number] => [k, share]),
  ];
  const recent = new Set(o.recent ?? []);
  const fresh = all.filter(([k]) => !recent.has(k));
  const pool = fresh.length ? fresh : all;
  const normalWeight = pool
    .filter(([k]) => !SPECIAL_ITEMS.includes(k as (typeof SPECIAL_ITEMS)[number]))
    .reduce((sum, [, w]) => sum + w, 0);
  const itemWeight = pool
    .filter(([k]) => SPECIAL_ITEMS.includes(k as (typeof SPECIAL_ITEMS)[number]))
    .reduce((sum, [, w]) => sum + w, 0);
  if (!normalWeight || !itemWeight) return pool;
  const maxItems = (normalWeight * SPECIAL_CAP[intensity]) / (100 - SPECIAL_CAP[intensity]);
  return pool.map(([k, w]) => [
    k,
    SPECIAL_ITEMS.includes(k as (typeof SPECIAL_ITEMS)[number])
      ? w * Math.min(1, maxItems / itemWeight)
      : w,
  ]);
}
export const HANDICAP_LABEL: Record<Handicap, string> = {
  normal: "通常",
  plus_weak: "プラス・弱",
  plus_strong: "プラス・強",
  minus_weak: "マイナス・弱",
  minus_strong: "マイナス・強",
};
export const INTENSITY_LABEL: Record<Intensity, string> = {
  mild: "マイルド",
  standard: "スタンダード",
  chaos: "カオス",
};
export const HANDICAP_WEIGHTS: Record<Exclude<Handicap, "normal">, [EventKind, number][]> = {
  plus_weak: [
    ["forward1", 30],
    ["even5", 20],
    ["single5", 20],
    ["three5", 15],
    ["double", 15],
  ],
  plus_strong: [
    ["forward2", 25],
    ["forward1", 20],
    ["even5", 15],
    ["single5", 10],
    ["three5", 10],
    ["double", 20],
  ],
  minus_weak: [
    ["back1", 25],
    ["opposite", 20],
    ["multiInvalid", 20],
    ["half", 15],
    ["cap5", 10],
    ["normal", 10],
  ],
  minus_strong: [
    ["back2", 20],
    ["opposite", 20],
    ["multiInvalid", 20],
    ["half", 15],
    ["cap5", 10],
    ["threeZero", 10],
    ["normal", 5],
  ],
};
export function weightedEvent(weights: [EventKind, number][], rand: () => number): PartyEvent {
  let value =
    Math.max(0, Math.min(0.999999999, rand())) * weights.reduce((sum, [, w]) => sum + w, 0);
  for (const [kind, weight] of weights) {
    value -= weight;
    if (value < 0) return cardOf(kind);
  }
  return EVENTS.normal;
}
export function handicapEvent(group: Handicap, rand: () => number): PartyEvent | null {
  return group === "normal" ? null : weightedEvent(HANDICAP_WEIGHTS[group], rand);
}
const ALL_POOL: PoolOptions = {
  soccer: true,
  baseball: true,
  teammate: true,
  doubleThrow: true,
  bomb: true,
};
/** Draws an event, or null when this throw has no event (frequency roll). */
export function partyEvent(
  intensity: Intensity,
  rand: () => number,
  o: PoolOptions = ALL_POOL,
  frequency: Frequency = "always",
): PartyEvent | null {
  if (frequency !== "always" && rand() >= FREQUENCY_RATE[frequency]) return null;
  return weightedEvent(partyPool(intensity, o), rand);
}
export function correctedPoints(base: number, count: number, event: PartyEvent | null): number {
  if (base <= 0 || count === 0) return 0;
  switch (event?.kind) {
    case "bonus3":
      return base + 3;
    case "even5":
      return base + (base % 2 === 0 ? 5 : 0);
    case "odd5":
      return base + (base % 2 === 1 ? 5 : 0);
    case "seven5":
      return base + (base === 7 ? 5 : 0);
    case "lowZero":
      return base <= 5 ? 0 : base;
    case "double":
      return base * 2;
    case "single5":
      return base + (count === 1 ? 5 : 0);
    case "three5":
      return base + (count >= 3 ? 5 : 0);
    case "multiInvalid":
      return count >= 2 ? 0 : base;
    case "half":
      return Math.floor(base / 2);
    case "cap5":
      return Math.min(base, 5);
    case "threeZero":
      return count >= 3 ? 0 : base;
    default:
      return base;
  }
}
/** All point values a single throw can score under an event. */
export function reachablePoints(event: PartyEvent | null): Set<number> {
  const s = new Set<number>();
  for (let n = 1; n <= 12; n++) {
    s.add(correctedPoints(n, 1, event));
    if (n >= 2) s.add(correctedPoints(n, n, event));
  }
  s.delete(0);
  return s;
}
