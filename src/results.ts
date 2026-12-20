import { ranking, type GameState } from "./molkky";
export function resultHighlights(g: GameState) {
  const best = g.log.reduce<(typeof g.log)[number] | null>(
    (a, l) => (!a || l.points > a.points ? l : a),
    null,
  );
  const misses = new Map<string, number>();
  g.log.forEach((l) => {
    if ((l.inputScore ?? l.basePoints ?? l.points) === 0)
      misses.set(l.player, (misses.get(l.player) ?? 0) + 1);
  });
  const most = [...misses.entries()].sort((a, b) => b[1] - a[1])[0];
  const rounds: Record<string, number>[] = [Object.fromEntries(g.teams.map((t) => [t.id, 0]))];
  g.log.forEach((l) => {
    if (l.turnComplete && l.scores) rounds.push(l.scores);
  });
  const final = [...g.log].reverse().find((l) => l.scores)?.scores;
  if (final && JSON.stringify(final) !== JSON.stringify(rounds.at(-1))) rounds.push(final);
  let comeback: number | null = null;
  let behind = false;
  const winner = g.winnerId;
  if (winner)
    rounds.forEach((r, i) => {
      const score = r[winner] ?? 0;
      const max = Math.max(...Object.values(r));
      if (score < max) behind = true;
      else if (behind && score === max) {
        comeback = i;
        behind = false;
      }
    });
  return {
    best,
    twelves: g.log.filter((l) => (l.inputScore ?? l.basePoints ?? l.points) === 12).length,
    most,
    rounds,
    comeback,
  };
}
