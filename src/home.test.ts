import { describe, expect, it } from "vitest";
import { newGame } from "./molkky";
import { isResumableGame } from "./home";

const game = () =>
  newGame("normal", [
    { name: "", players: [{ name: "赤" }] },
    { name: "", players: [{ name: "青" }] },
  ]);
describe("local resume eligibility", () => {
  it("version two individual matches can resume with more than four participants", () => {
    const g = newGame(
      "normal",
      Array.from({ length: 8 }, (_, i) => ({ name: "", players: [{ name: `参加者${i}` }] })),
      "standard",
      () => 0.99,
      {},
      "individual",
      2,
    );
    expect(g.teams.length).toBe(8);
    expect(isResumableGame(g, g.id)).toBe(true);
  });
  it("offers a saved unfinished game", () => {
    const g = game();
    expect(isResumableGame(g, g.id)).toBe(true);
  });
  it("does not offer completed games", () => {
    const g = game();
    expect(isResumableGame({ ...g, winnerId: g.teams[0]?.id }, g.id)).toBe(false);
  });
  it("does not offer missing or malformed saved data", () => {
    expect(isResumableGame(null, "missing")).toBe(false);
    expect(isResumableGame({ id: "bad" }, "bad")).toBe(false);
    const g = game();
    expect(isResumableGame({ ...g, teams: [] }, g.id)).toBe(false);
    expect(isResumableGame({ ...g, turn: 5 }, g.id)).toBe(false);
    expect(isResumableGame(g, "wrong-id")).toBe(false);
  });
});
