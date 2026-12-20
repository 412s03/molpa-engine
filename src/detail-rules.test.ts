import { describe, expect, it } from "vitest";
import { newGame, readyEvent, throwPins, undo, throwsThisTurn, DEFAULT_RULES, addScore } from "./molkky";
import { CARDS, partyPool, partyEvent, FREQUENCY_RATE } from "./events";
const teams = [{ name: "", players: [{ name: "赤1" }, { name: "赤2" }] }, { name: "", players: [{ name: "青1" }] }];
const poolOptions = { teammate: true, doubleThrow: true, bomb: true };
describe("detail settings applied to matches", () => {
  it.each([[false, false], [true, false], [false, true], [true, true]])("ball opt-ins soccer=%s baseball=%s persist and match actual card candidates", (soccer, baseball) => {
    const g = JSON.parse(JSON.stringify(newGame("party", teams, "standard", () => 0.99, { soccer, baseball })));
    expect(g.rules.soccer).toBe(soccer);
    expect(g.rules.baseball).toBe(baseball);
    const pool = partyPool("standard", { ...poolOptions, ...g.rules });
    const kinds = pool.map(([k]) => k);
    expect(kinds.includes("soccer")).toBe(soccer);
    expect(kinds.includes("baseball")).toBe(baseball);
    const total = pool.reduce((s, [, w]) => s + w, 0);
    let start = 0;
    for (const [kind, weight] of pool) {
      if (kind === "soccer" || kind === "baseball") {
        expect(partyEvent("standard", () => (start + weight / 2) / total, { ...poolOptions, ...g.rules }, "always")?.kind).toBe(kind);
      }
      start += weight;
    }
  });
  it("frequency is 1/5, 1/3 or every throw independently of intensity", () => {
    expect(FREQUENCY_RATE).toEqual({ low: 1 / 5, standard: 1 / 3, always: 1 });
    for (const intensity of ["mild", "standard", "chaos"] as const) {
      expect(partyEvent(intensity, () => 0.2, undefined, "low")).toBeNull();
      expect(partyEvent(intensity, () => 1 / 3, undefined, "standard")).toBeNull();
      expect(partyEvent(intensity, () => 0.199, undefined, "low")).not.toBeNull();
      expect(partyEvent(intensity, () => 0.999, undefined, "always")).not.toBeNull();
    }
  });
  it("two-throw party draws at the second throw, with a new correction and full undo", () => {
    let g = newGame("party", teams, "standard", () => 0.99, { throws: 2, frequency: "standard" });
    const before = g;
    g = throwPins(g, [4], () => 0);
    expect(g.turn).toBe(0);
    expect(g.teams[0]?.playerIdx).toBe(0);
    expect(g.throwIdx).toBe(1);
    expect(g.event?.kind).toBe("forward1");
    expect(g.eventReady).toBe(false);
    expect(throwsThisTurn(g)).toBe(2);
    expect(undo(g)).toEqual(before);
    const second = readyEvent(g);
    g = throwPins(second, [5], () => 0.99);
    expect(g.teams[0]?.score).toBe(9);
    expect(g.turn).toBe(1);
    expect(g.teams[0]?.playerIdx).toBe(1);
    expect(undo(g)).toEqual(second);
  });
  it("a bonus card affects only its throw, never both double throws", () => {
    const g = readyEvent({ ...newGame("party", teams, "standard", () => 0.99, { throws: 2, frequency: "low" }), event: CARDS.double ?? null });
    const first = throwPins(g, [4], () => 0.99);
    expect(first.teams[0]?.score).toBe(8);
    expect(first.event).toBeNull();
    expect(throwPins(first, [5], () => 0.99).teams[0]?.score).toBe(13);
  });
  it("replacement card grants exactly two throws even after a new card is drawn", () => {
    const g = readyEvent({ ...newGame("party", teams, "standard", () => 0.99, { frequency: "low" }), event: CARDS.doubleThrow ?? null });
    const first = throwPins(g, [12], () => 0.99);
    expect(first.event).toBeNull();
    expect(throwsThisTurn(first)).toBe(2);
    const second = throwPins(first, [11], () => 0.99);
    expect(second.teams[0]?.score).toBe(23);
    expect(second.turn).toBe(1);
    expect(undo(second)).toEqual(first);
  });
  it("30-point goal uses a 15-point or zero overflow reset", () => {
    expect(addScore(25, 6, { ...DEFAULT_RULES, target: 30 })).toBe(15);
    expect(addScore(25, 6, { ...DEFAULT_RULES, target: 30, burstTo: "zero" })).toBe(0);
  });
  it.each([["half", 15], ["zero", 0], ["none", 22]] as const)("three misses with a 30-point target applies %s", (missPenalty, expected) => {
    let g = newGame("normal", teams, "standard", () => 0.99, { target: 30, missPenalty });
    const team = g.teams[0];
    if (!team) throw Error("Missing team");
    team.score = 22;
    for (let i = 0; i < 3; i++) {
      g = throwPins(g, []);
      if (i < 2) g = throwPins(g, [1]);
    }
    expect(g.teams[0]?.score).toBe(expected);
    expect(g.teams[0]?.out).toBe(false);
  });
});