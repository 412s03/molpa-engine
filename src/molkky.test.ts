import { describe, expect, it } from "vitest";
import { addScore, newGame, pointsFor, reachInfo, readyEvent, throwPins, undo } from "./molkky";
import {
  correctedPoints,
  EVENTS,
  HANDICAP_WEIGHTS,
  handicapEvent,
  PARTY_EVENTS,
  PARTY_WEIGHTS,
  partyEvent,
  partyPool,
  type Handicap,
} from "./events";
const teams = [
  { name: "", players: [{ name: "赤1" }] },
  { name: "", players: [{ name: "青1" }] },
];
const two = () => newGame("normal", teams);
const r = () => 0.99;
describe("confirmed rules", () => {
  it("one pin uses its number and multiple pins use count", () => {
    expect(pointsFor([12])).toBe(12);
    expect(pointsFor([1, 2, 3])).toBe(3);
    expect(pointsFor([])).toBe(0);
  });
  it("50 overflow resets to 25", () => {
    expect(addScore(45, 6)).toBe(25);
  });
  it("exact 50 wins", () => {
    const g = two();
    const t = g.teams[0];
    if (!t) throw Error();
    t.score = 38;
    expect(throwPins(g, [12]).winnerId).toBe(t.id);
  });
  it("third zero resets score to 25 by default without elimination", () => {
    let g = two();
    const t = g.teams[0];
    if (!t) throw Error();
    t.score = 24;
    for (let i = 0; i < 3; i++) {
      g = throwPins(g, []);
      if (i < 2) g = throwPins(g, [1]);
    }
    expect(g.teams[0]?.score).toBe(25);
    expect(g.teams[0]?.misses).toBe(0);
    expect(g.teams[0]?.out).toBe(false);
    expect(g.winnerId).toBeNull();
    expect(undo(g).teams[0]?.score).toBe(24);
    expect(undo(g).teams[0]?.misses).toBe(2);
  });
  it("positive score clears zero streak", () => {
    let g = two();
    g = throwPins(g, []);
    g = throwPins(g, [1]);
    g = throwPins(g, [1]);
    expect(g.teams[0]?.misses).toBe(0);
  });
  it("red and blue names are fixed", () => {
    expect(two().teams.map((t) => t.name)).toEqual(["赤チーム", "青チーム"]);
  });
  it("default player handicap is normal with no event", () => {
    const g = newGame("handicap", teams);
    expect(g.teams[0]?.players[0]?.handicap).toBe("normal");
    expect(g.event).toBeNull();
  });
  it("synchro matching 4+4 gives 13", () => {
    let g = newGame("synchro", teams);
    g = throwPins(g, [4]);
    expect(g.teams[0]?.score).toBe(0);
    g = throwPins(g, [4]);
    expect(g.teams[0]?.score).toBe(13);
    expect(undo(g).synchroFirst).toBe(4);
  });
  it("zero synchro never awards bonus", () => {
    let g = newGame("synchro", teams);
    g = throwPins(g, []);
    g = throwPins(g, []);
    expect(g.teams[0]?.score).toBe(0);
  });
  it("different synchro scores only sum", () => {
    let g = newGame("synchro", teams);
    g = throwPins(g, [4]);
    g = throwPins(g, [5]);
    expect(g.teams[0]?.score).toBe(9);
  });
  const corrections = [
    ["bonus3", 4, 1, 7],
    ["even5", 4, 1, 9],
    ["even5", 3, 1, 3],
    ["double", 12, 1, 24],
    ["single5", 8, 1, 13],
    ["single5", 2, 2, 2],
    ["three5", 3, 3, 8],
    ["three5", 2, 2, 2],
    ["multiInvalid", 2, 2, 0],
    ["multiInvalid", 12, 1, 12],
    ["half", 7, 1, 3],
    ["cap5", 12, 1, 5],
    ["cap5", 3, 3, 3],
    ["threeZero", 3, 3, 0],
    ["threeZero", 2, 2, 2],
  ] as const;
  for (const [kind, base, count, expected] of corrections)
    it(`${kind} corrects ${base}/${count} to ${expected}`, () =>
      expect(correctedPoints(base, count, EVENTS[kind])).toBe(expected));
  for (const kind of [
    "forward1",
    "forward2",
    "back1",
    "back2",
    "opposite",
    "pinmove",
    "normal",
  ] as const)
    it(`${kind} changes the physical throw only`, () =>
      expect(correctedPoints(7, 1, EVENTS[kind])).toBe(7));
  it("intensity increases difficult event frequency", () => {
    const negative = ["back1", "back2", "opposite", "matanoma"];
    const counts = (["mild", "standard", "chaos"] as const).map(
      (intensity) =>
        Array.from({ length: 1200 }, (_, i) => partyEvent(intensity, () => i / 1200)).filter(
          (e) => !!e && negative.includes(e.kind),
        ).length,
    );
    expect(counts[0]).toBeLessThan(counts[1] ?? 0);
    expect(counts[1]).toBeLessThan(counts[2] ?? 0);
  });
  it("no bonus on a miss", () => {
    for (const e of PARTY_EVENTS) expect(correctedPoints(0, 0, e)).toBe(0);
  });
  const expected: Record<Exclude<Handicap, "normal">, [string, number][]> = {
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
  for (const group of Object.keys(expected) as Exclude<Handicap, "normal">[])
    it(`${group} uses the exact independent 100% distribution`, () => {
      expect(HANDICAP_WEIGHTS[group]).toEqual(expected[group]);
      let start = 0;
      for (const [kind, weight] of expected[group]) {
        expect(handicapEvent(group, () => (start + 0.5) / 100)?.kind).toBe(kind);
        expect(handicapEvent(group, () => (start + weight - 0.5) / 100)?.kind).toBe(kind);
        start += weight;
      }
      expect(start).toBe(100);
    });
  it("20 cards; each intensity plus the item cap sums to 100", () => {
    expect(PARTY_EVENTS).toHaveLength(20);
    const caps = { mild: 5, standard: 7, chaos: 10 } as const;
    for (const intensity of ["mild", "standard", "chaos"] as const) {
      const pool = partyPool(intensity, {
        soccer: true,
        baseball: true,
        teammate: true,
        doubleThrow: true,
      });
      expect(pool.reduce((a, [, w]) => a + w, 0)).toBeCloseTo(100);
      expect(PARTY_WEIGHTS[intensity].reduce((a, [, w]) => a + w, 0) + caps[intensity]).toBe(100);
    }
  });
  for (const [intensity, cap] of [
    ["mild", 5],
    ["standard", 7],
    ["chaos", 10],
  ] as const)
    for (const items of [
      [false, false],
      [true, false],
      [true, true],
    ] as const)
      it(`${intensity}: thrown-item cards total ${cap}% with soccer=${items[0]} baseball=${items[1]}`, () => {
        const pool = partyPool(intensity, {
          soccer: items[0],
          baseball: items[1],
          teammate: true,
          doubleThrow: true,
        });
        const total = pool.reduce((a, [, w]) => a + w, 0);
        const special = pool
          .filter(([k]) => ["anything", "soccer", "baseball"].includes(k))
          .reduce((a, [, w]) => a + w, 0);
        expect((special / total) * 100).toBeLessThanOrEqual(cap + 0.0001);
        expect(special).toBeCloseTo(cap);
      });
  it("mild never draws harsh cards; bomb/parking only in chaos", () => {
    const kinds = (i: "mild" | "standard" | "chaos") => PARTY_WEIGHTS[i].map(([k]) => k);
    for (const k of ["back2", "blind", "parking", "bomb", "katana"])
      expect(kinds("mild")).not.toContain(k);
    for (const k of ["parking", "bomb"]) expect(kinds("standard")).not.toContain(k);
    for (const k of ["parking", "bomb", "katana", "blind"]) expect(kinds("chaos")).toContain(k);
  });
  it("recent cards are skipped by the next draw", () => {
    const pool = partyPool("chaos", {
      soccer: true,
      baseball: true,
      teammate: true,
      doubleThrow: true,
      recent: ["opposite", "back2", "forward1"],
    }).map(([k]) => k);
    for (const k of ["opposite", "back2", "forward1"]) expect(pool).not.toContain(k);
  });
  it("bomb card is excluded at 25 points or less", () => {
    const pool = partyPool("chaos", {
      soccer: false,
      baseball: false,
      teammate: true,
      doubleThrow: true,
      bomb: false,
    }).map(([k]) => k);
    expect(pool).not.toContain("bomb");
  });
  it("removed events never appear in party pool", () => {
    const kinds = PARTY_EVENTS.map((e) => e.kind);
    for (const k of ["forward2", "bonus3", "single5", "multiInvalid", "three5", "threeZero"])
      expect(kinds).not.toContain(k);
  });
  it("optional events are excluded when unavailable", () => {
    const pool = partyPool("chaos", {
      soccer: false,
      baseball: false,
      teammate: false,
      doubleThrow: false,
    }).map(([k]) => k);
    for (const k of ["soccer", "baseball", "ninin", "doubleThrow"]) expect(pool).not.toContain(k);
    expect(pool).toContain("anything");
  });
  it("quick start and solo teams never draw ninin; items off by default", () => {
    const g = newGame("party", teams, "standard", Math.random, {
      quick: true,
      frequency: "always",
    });
    for (let i = 0; i < 300; i++) {
      const e = partyEvent("standard", () => i / 300, {
        soccer: false,
        baseball: false,
        teammate: false,
        doubleThrow: true,
      });
      expect(e?.kind).not.toBe("ninin");
    }
    expect(g.rules?.soccer).toBe(false);
  });
  it("standard frequency fires about one in three", () => {
    expect(partyEvent("standard", () => 0.3, undefined, "standard")).not.toBeNull();
    expect(partyEvent("standard", () => 0.34, undefined, "standard")).toBeNull();
    expect(partyEvent("standard", () => 0.19, undefined, "low")).not.toBeNull();
    expect(partyEvent("standard", () => 0.21, undefined, "low")).toBeNull();
  });
  it("two-throw rule removes the double throw event", () => {
    const pool = partyPool("standard", {
      soccer: true,
      baseball: true,
      teammate: true,
      doubleThrow: false,
    });
    expect(pool.map(([k]) => k)).not.toContain("doubleThrow");
  });
  it("double throw takes two separate inputs: 12 then 11 = 23", () => {
    let g = readyEvent({
      ...newGame("party", teams, "standard", r, { frequency: "low" }),
      event: EVENTS.doubleThrow,
    });
    g = throwPins(g, [12], r);
    expect(g.turn).toBe(0);
    expect(g.throwIdx).toBe(1);
    g = throwPins(g, [11], r);
    expect(g.teams[0]?.score).toBe(23);
    expect(g.turn).toBe(1);
  });
  it("two-throw rule: win on first throw ends immediately", () => {
    const g = newGame("normal", teams, "standard", r, { throws: 2 });
    const t = g.teams[0];
    if (!t) throw Error();
    t.score = 40;
    expect(throwPins(g, [10]).winnerId).toBe(t.id);
  });
  it("two-throw rule: zero streak counts per turn", () => {
    let g = newGame("normal", teams, "standard", r, { throws: 2 });
    g = throwPins(g, []);
    g = throwPins(g, [3]);
    expect(g.teams[0]?.misses).toBe(0);
    g = throwPins(g, []);
    g = throwPins(g, []);
    g = throwPins(g, []);
    g = throwPins(g, []);
    expect(g.teams[0]?.misses).toBe(1);
  });
  it("burst to zero and short game target 30", () => {
    let g = newGame("normal", teams, "standard", r, { target: 30, burstTo: "zero" });
    const t = g.teams[0];
    if (!t) throw Error();
    t.score = 25;
    g = throwPins(g, [6]);
    expect(g.teams[0]?.score).toBe(0);
    let h = newGame("normal", teams, "standard", r, { target: 30 });
    const u = h.teams[0];
    if (!u) throw Error();
    u.score = 25;
    expect(throwPins(h, [6]).teams[0]?.score).toBe(15);
    h = newGame("normal", teams, "standard", r, { target: 30 });
    if (h.teams[0]) h.teams[0].score = 20;
    expect(throwPins(h, [10]).winnerId).toBe(h.teams[0]?.id);
  });
  it("miss penalty none keeps score; zero drops to 0", () => {
    for (const [penalty, expected] of [
      ["none", 24],
      ["zero", 0],
    ] as const) {
      let g = newGame("normal", teams, "standard", r, { missPenalty: penalty });
      if (g.teams[0]) g.teams[0].score = 24;
      for (let i = 0; i < 3; i++) {
        g = throwPins(g, []);
        if (i < 2) g = throwPins(g, [1]);
      }
      expect(g.teams[0]?.score).toBe(expected);
    }
  });
  it("supports up to 4 teams red blue green yellow", () => {
    const four = newGame("normal", [...teams, ...teams, ...teams]);
    expect(four.teams.map((t) => t.name)).toEqual(["赤チーム", "青チーム", "緑チーム", "黄チーム"]);
  });
  it("reach: 38 is normal reach, even5 at 33 is special reach", () => {
    const g = newGame("normal", teams);
    if (g.teams[0]) g.teams[0].score = 38;
    expect(reachInfo(g).normal).toBe(true);
    if (g.teams[0]) g.teams[0].score = 37;
    expect(reachInfo(g).normal).toBe(false);
    const p = readyEvent({ ...newGame("party", teams, "standard", r), event: EVENTS.even5 });
    if (p.teams[0]) p.teams[0].score = 33;
    expect(reachInfo(p)).toMatchObject({ normal: false, special: true });
  });
  it("pre-throw card prevents premature score and skip removes correction", () => {
    const g = newGame("party", teams, "standard", () => 0.65, { frequency: "always" });
    expect(throwPins(g, [4])).toBe(g);
    const skipped = readyEvent({ ...g, event: EVENTS.double }, true);
    const next = throwPins(skipped, [4], r);
    expect(next.teams[0]?.score).toBe(4);
    expect(undo(next)).toEqual(skipped);
  });
  it("handicap corrected score bursts and undo restores complete event state", () => {
    let g = newGame(
      "handicap",
      [
        { name: "", players: [{ name: "a", handicap: "plus_weak" }] },
        { name: "", players: [{ name: "b" }] },
      ],
      "standard",
      r,
    );
    const t = g.teams[0];
    if (!t) throw Error();
    t.score = 40;
    g = readyEvent(g);
    expect(g.event?.kind).toBe("double");
    const next = throwPins(g, [6], r);
    expect(next.teams[0]?.score).toBe(25);
    expect(next.outcome).toBe("burst");
    expect(undo(next)).toEqual(g);
  });
  it("each next player draws their own handicap", () => {
    let g = newGame(
      "handicap",
      [
        { name: "", players: [{ name: "a", handicap: "plus_weak" }] },
        { name: "", players: [{ name: "b", handicap: "minus_strong" }] },
      ],
      "standard",
      () => 0,
    );
    expect(g.event?.kind).toBe("forward1");
    g = throwPins(readyEvent(g), [1], () => 0);
    expect(g.event?.kind).toBe("back2");
  });
});

describe("card effects in a match", () => {
  const two = [
    { name: "A", players: [{ name: "a" }] },
    { name: "B", players: [{ name: "b" }] },
  ];
  it("時限爆弾: a miss drops the team to 25", () => {
    let g = newGame("party", two, "chaos", () => 0.99, { frequency: "low" });
    g.teams[0]!.score = 40;
    g = { ...g, event: EVENTS.bomb, eventReady: true };
    g = throwPins(g, [], () => 0.99);
    expect(g.teams[0]!.score).toBe(25);
  });
  it("刀狩り: steals the points from the other top team", () => {
    let g = newGame("party", two, "chaos", () => 0.99, { frequency: "low" });
    g.teams[1]!.score = 30;
    g = { ...g, event: EVENTS.katana, eventReady: true };
    g = throwPins(g, [8], () => 0.99);
    expect(g.teams[0]!.score).toBe(8);
    expect(g.teams[1]!.score).toBe(22);
  });
});
