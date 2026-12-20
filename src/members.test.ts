import { describe, it, expect } from "vitest";
import { validMembers } from "./members";
import { addMember, movePlayer, membersOf } from "./setup";
import { newGame, readyEvent, throwScore, undo } from "./molkky";
import { EVENTS, PARTY_EVENTS, correctedPoints } from "./events";
describe("member setup", () => {
  it("keeps registered identity and rejects invalid duplicate IDs", () => {
    expect(validMembers([{ id: "a", name: " そう " }, { id: "a", name: "other" }, { name: "no id" }])).toEqual([{ id: "a", name: "そう" }]);
  });
  it("adds members successively to the selected team only", () => {
    const first = addMember([[], []], 1, { id: "a", name: "そう" });
    const next = addMember(first, 1, { id: "b", name: "まい" });
    expect(next.map((t) => t.map((p) => p.name))).toEqual([[], ["そう", "まい"]]);
    expect(addMember(next, 0, { id: "a", name: "そう" })).toBe(next);
  });
  it("reorders throwers without losing anyone", () => {
    expect(movePlayer(["そう", "まい", "りょう"], 2, 0)).toEqual(["りょう", "そう", "まい"]);
  });
  it("individual participants each have their own score and name", () => {
    const g = newGame("normal", [{ name: "", players: [{ name: "そう", memberId: "a" }] }, { name: "", players: [{ name: "まい", memberId: "b" }] }], "standard", () => .99, {}, "individual");
    expect(g.teams.map((t) => t.name)).toEqual(["そう", "まい"]);
    expect(throwScore(g, 3).teams.map((t) => t.score)).toEqual([3, 0]);
    expect(membersOf(g)[0]?.[0]?.memberId).toBe("a");
  });
});
describe("numeric cards", () => {
  it("odd positive scores gain five, even scores and misses do not", () => {
    expect(correctedPoints(3, 1, EVENTS.odd5)).toBe(8);
    expect(correctedPoints(4, 1, EVENTS.odd5)).toBe(4);
    expect(correctedPoints(0, 0, EVENTS.odd5)).toBe(0);
  });
  it("seven alone gains five", () => {
    expect(correctedPoints(7, 1, EVENTS.seven5)).toBe(12);
    expect(correctedPoints(6, 1, EVENTS.seven5)).toBe(6);
    expect(correctedPoints(8, 1, EVENTS.seven5)).toBe(8);
  });
  it("five or below is zero, six and above unchanged", () => {
    expect(correctedPoints(5, 1, EVENTS.lowZero)).toBe(0);
    expect(correctedPoints(6, 1, EVENTS.lowZero)).toBe(6);
  });
  it("new deck excludes all four pin-count cards", () => {
    for (const kind of ["single5", "three5", "multiInvalid", "threeZero"]) expect(PARTY_EVENTS.map((e) => e.kind)).not.toContain(kind);
  });
  it("numeric input applies bonus, logs true input and completely undoes", () => {
    const g = readyEvent({ ...newGame("party", [{ name: "", players: [{ name: "a" }] }, { name: "", players: [{ name: "b" }] }]), event: EVENTS.seven5 });
    const next = throwScore(g, 7, () => .99);
    expect(next.teams[0]?.score).toBe(12);
    expect(next.log.at(-1)).toMatchObject({ inputScore: 7, pins: [], points: 12 });
    expect(undo(next)).toEqual(g);
  });
});