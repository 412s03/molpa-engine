import { MODE_INFO, type GameState } from "./molkky";

/** Offer resume only for a locally stored, unfinished match that the play screen can use. */
export function isResumableGame(value: unknown, id: string): value is GameState {
  if (!value || typeof value !== "object") return false;
  const g = value as Partial<GameState>;
  return (
    g.id === id &&
    typeof g.mode === "string" &&
    Object.hasOwn(MODE_INFO, g.mode) &&
    g.winnerId === null &&
    Number.isInteger(g.turn) &&
    typeof g.turn === "number" &&
    Array.isArray(g.teams) &&
    g.teams.length >= 2 &&
    g.teams.length <= (g.version === 2 && g.matchType === "individual" ? 32 : 4) &&
    g.turn >= 0 &&
    g.turn < g.teams.length &&
    g.teams.every(
      (t) =>
        t &&
        typeof t.id === "string" &&
        typeof t.name === "string" &&
        Number.isFinite(t.score) &&
        Number.isFinite(t.misses) &&
        Number.isInteger(t.playerIdx) &&
        Array.isArray(t.players) &&
        t.players.length > 0 &&
        t.players.every((p) => p && typeof p.name === "string"),
    ) &&
    Array.isArray(g.past) &&
    Array.isArray(g.log)
  );
}
