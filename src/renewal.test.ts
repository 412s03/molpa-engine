import { describe, it, expect } from "vitest";
import { newGame, throwScore, readyEvent, undo, type GameState } from "./molkky";
import { NEW_RULES, dealMembers } from "./selection";
import { memberNameError } from "./members";
import { partyPool, toneOf, EVENTS } from "./events";
import { resultHighlights } from "./results";
const players = [
  { name: "", players: [{ name: "たろう" }] },
  { name: "", players: [{ name: "はな" }] },
];
const game = (mode: "normal" | "party" | "synchro" = "normal", rules = {}) =>
  newGame(mode, players, "standard", () => 0.99, { ...NEW_RULES, ...rules }, "individual", 2);
function setScore(g: GameState, score: number) {
  const t = g.teams[0];
  if (t) t.score = score;
  return g;
}
describe("October renewal rules", () => {
  it("first-throw katana applies when the two-throw total commits, with exact undo", () => {
    let g = game("party", { throws: 2 });
    const victim = g.teams[1];
    if (victim) victim.score = 20;
    g = readyEvent({ ...g, event: EVENTS.katana });
    const first = throwScore(g, 4, () => 0.99);
    expect(first.teams[1]?.score).toBe(20);
    const next = throwScore(first, 5, () => 0.99);
    expect(next.teams[1]?.score).toBe(16);
    expect(next.teams[0]?.score).toBe(9);
    expect(undo(next)).toEqual(first);
    expect(undo(first)).toEqual(g);
  });
  it("filtered pinch pool does not inflate thrown-item share beyond ten percent", () => {
    const pool = partyPool("chaos", {
      soccer: true,
      baseball: true,
      teammate: false,
      doubleThrow: false,
      pinch: false,
      recent: ["forward1", "even5", "double"],
    });
    const all = pool.reduce((s, [, w]) => s + w, 0);
    const special = pool
      .filter(([k]) => ["soccer", "baseball", "anything"].includes(k))
      .reduce((s, [, w]) => s + w, 0);
    expect(special / all).toBeLessThanOrEqual(0.100001);
  });
  it("25-point miss option never raises a zero score", () => {
    let g = game("normal", { missPenalty: "min25" });
    for (let i = 0; i < 3; i++) {
      g = throwScore(g, 0);
      if (i < 2) g = throwScore(g, 1);
    }
    expect(g.teams[0]?.score).toBe(0);
  });
  it.each([12, 24, 25, 40])("min25 caps %s without raising", (score) => {
    let g = setScore(game("normal", { missPenalty: "min25" }), score);
    for (let i = 0; i < 3; i++) {
      g = throwScore(g, 0);
      if (i < 2) g = throwScore(g, 1);
    }
    expect(g.teams[0]?.score).toBe(Math.min(score, 25));
  });
  it("48 plus 5 bursts to 25 and undo restores 48", () => {
    const g = setScore(game(), 48);
    const next = throwScore(g, 5);
    expect(next.teams[0]?.score).toBe(25);
    expect(undo(next)).toEqual(g);
  });
  it("30 target bursts to 15", () => {
    expect(throwScore(setScore(game("normal", { target: 30 }), 29), 2).teams[0]?.score).toBe(15);
  });
  it("three misses eliminate and sole survivor wins, fully reversible", () => {
    let g = game();
    for (let i = 0; i < 2; i++) {
      g = throwScore(g, 0);
      g = throwScore(g, 1);
    }
    const before = g,
      next = throwScore(g, 0);
    expect(next.teams[0]?.out).toBe(true);
    expect(next.winnerId).toBe(next.teams[1]?.id);
    expect(undo(next)).toEqual(before);
  });
  it("eliminated participants are skipped with three teams", () => {
    let g = newGame(
      "normal",
      [...players, { name: "", players: [{ name: "次郎" }] }],
      "standard",
      () => 0.99,
      NEW_RULES,
      "individual",
      2,
    );
    const t = g.teams[0];
    if (t) t.misses = 2;
    g = throwScore(g, 0);
    expect(g.turn).toBe(1);
    g = throwScore(g, 1);
    g = throwScore(g, 1);
    expect(g.turn).toBe(1);
    expect(g.winnerId).toBeNull();
  });
  it("positive score resets miss streak", () => {
    const g = game();
    const t = g.teams[0];
    if (t) t.misses = 2;
    expect(throwScore(g, 1).teams[0]?.misses).toBe(0);
  });
  it.each(["normal", "party", "synchro"] as const)(
    "%s commits 4+5 only at second throw",
    (mode) => {
      let g = game(mode, { throws: 2 });
      const before = g;
      g = throwScore(g, 4, () => 0.99);
      expect(g.teams[0]?.score).toBe(0);
      expect(undo(g)).toEqual(before);
      const first = g;
      g = throwScore(readyEvent(g), 5, () => 0.99);
      expect(g.teams[0]?.score).toBe(9);
      expect(undo(g).turnPoints).toBe(first.turnPoints);
    },
  );
  it.each(["normal", "party", "synchro"] as const)(
    "%s two zero throws count one missed turn",
    (mode) => {
      let g = game(mode, { throws: 2 });
      g = throwScore(g, 0, () => 0.99);
      expect(g.teams[0]?.misses).toBe(0);
      g = throwScore(g, 0, () => 0.99);
      expect(g.teams[0]?.misses).toBe(1);
    },
  );
  it("positive synchro match adds 5 before burst and undo", () => {
    let g = setScore(game("synchro"), 40);
    g = throwScore(g, 4);
    const first = g;
    g = throwScore(g, 4);
    expect(g.teams[0]?.score).toBe(25);
    expect(undo(g)).toEqual(first);
  });
  it("0+0 synchro never gains bonus", () => {
    expect(throwScore(throwScore(game("synchro"), 0), 0).teams[0]?.score).toBe(0);
  });
  it("two throws can pass target on first but must wait for second", () => {
    let g = setScore(game("normal", { throws: 2 }), 40);
    g = throwScore(g, 10);
    expect(g.winnerId).toBeNull();
    expect(g.teams[0]?.score).toBe(40);
    g = throwScore(g, 1);
    expect(g.teams[0]?.score).toBe(25);
  });
  it("winning exact target and undo restores winner", () => {
    const g = setScore(game(), 38),
      n = throwScore(g, 12);
    expect(n.winnerId).toBe(n.teams[0]?.id);
    expect(undo(n)).toEqual(g);
  });
  it("undo is not limited to sixty throws", () => {
    let g = game("normal", { missPenalty: "none" });
    for (let i = 0; i < 75; i++) g = throwScore(g, 0);
    expect(g.past.length).toBe(75);
    for (let i = 0; i < 75; i++) g = undo(g);
    expect(g.log).toHaveLength(0);
  });
  it("party warmup until all players have thrown", () => {
    let g = newGame(
      "party",
      [
        { name: "", players: [{ name: "a" }, { name: "b" }] },
        { name: "", players: [{ name: "c" }] },
      ],
      "chaos",
      () => 0,
      { ...NEW_RULES, frequency: "always" },
      "team",
      2,
    );
    expect(g.event).toBeNull();
    g = throwScore(g, 1, () => 0);
    expect(g.event).toBeNull();
    g = throwScore(g, 1, () => 0);
    expect(g.event).toBeNull();
    g = throwScore(g, 1, () => 0);
    expect(g.event).not.toBeNull();
  });
  it("pinch cards require 20 point deficit", () => {
    const o = { soccer: false, baseball: false, teammate: true, doubleThrow: true, pinch: false };
    expect(partyPool("chaos", o).every(([k]) => toneOf(k) !== "bad")).toBe(true);
    expect(partyPool("chaos", { ...o, pinch: true }).some(([k]) => toneOf(k) === "bad")).toBe(true);
  });
  it("legacy saves retain old scoring and remain undoable", () => {
    let g = newGame("normal", players, "standard", () => 0.99, { throws: 2 });
    delete g.version;
    g = throwScore(g, 4);
    expect(g.teams[0]?.score).toBe(4);
    expect(undo(g).teams[0]?.score).toBe(0);
  });
  it("duplicate names and names over 10 characters rejected", () => {
    expect(memberNameError("たろう", [{ id: "1", name: "たろう" }])).not.toBeNull();
    expect(memberNameError("12345678901", [])).not.toBeNull();
    expect(memberNameError("1234567890", [])).toBeNull();
  });
  it("editing own name allowed but another duplicate rejected", () => {
    const ms = [
      { id: "1", name: "たろう" },
      { id: "2", name: "はな" },
    ];
    expect(memberNameError("たろう", ms, "1")).toBeNull();
    expect(memberNameError("はな", ms, "1")).not.toBeNull();
  });
  it("deals every member exactly once", () => {
    const ts = dealMembers(
      Array.from({ length: 7 }, (_, i) => ({ id: String(i), name: String(i) })),
      3,
    );
    expect(ts.map((t) => t.length)).toEqual([3, 2, 2]);
    expect(new Set(ts.flat().map((p) => p.memberId)).size).toBe(7);
  });
  it("highlights count numeric twelves and zeros", () => {
    let g = game();
    g = throwScore(g, 12);
    g = throwScore(g, 0);
    const h = resultHighlights(g);
    expect(h.twelves).toBe(1);
    expect(h.best?.points).toBe(12);
    expect(h.most).toEqual(["はな", 1]);
    expect(h.rounds[1]?.[g.teams[0]?.id ?? ""]).toBe(12);
  });
});
