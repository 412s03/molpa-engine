import { newGame, throwScore, undo } from "./src/molkky.ts";
import assert from "node:assert/strict";
const teams = ["赤", "青"].map((name) => ({ name, players: [{ name }] }));
const initial = newGame("normal", teams);
const first = throwScore(initial, 12);
const second = throwScore(first, 7);
const restored = undo(second);
for (const [action, state] of [
  ["開始", initial],
  ["赤が12点", first],
  ["青が7点", second],
  ["直前の投球を取り消す", restored],
]) {
  console.log(action, state.teams.map((t) => t.score).join(" 対 "));
}
// Compare the persisted game. JSON omits optional undefined fields.
assert.deepEqual(restored, JSON.parse(JSON.stringify(first)));
