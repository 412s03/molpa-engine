import type { GameState, Player } from "./molkky";

export const MAX_PER_TEAM = 8;

/** Split one-name-per-line text for a single team, trimmed and capped at the member limit. */
export function parseTeamNames(text: string): string[] {
  return text
    .split(/\r?\n/)
    .map((s) => s.trim())
    .filter(Boolean)
    .slice(0, MAX_PER_TEAM);
}

/** Shuffle members across teams while keeping each team's size. */
export function shuffleTeams<T>(teams: T[][], rand: () => number = Math.random): T[][] {
  const all = teams.flat();
  for (let i = all.length - 1; i > 0; i--) {
    const j = Math.floor(rand() * (i + 1));
    const a = all[i], b = all[j];
    if (a !== undefined && b !== undefined) [all[i], all[j]] = [b, a];
  }
  let at = 0;
  return teams.map((t) => all.slice(at, (at += t.length)));
}

/** Members of a finished game, ready to prefill setup or start a rematch. */
export function membersOf(g: Pick<GameState, "teams">): Player[][] {
  return g.teams.map((t) => t.players.map((p) => ({ ...p, handicap: p.handicap ?? "normal" })));
}
export function movePlayer<T>(players: T[], from: number, to: number): T[] {
  if (from < 0 || to < 0 || from >= players.length || to >= players.length) return players;
  const next = [...players];
  const [item] = next.splice(from, 1);
  if (item === undefined) return players;
  next.splice(to, 0, item);
  return next;
}
export function addMember(teams: Player[][], side: number, member: { id: string; name: string }, individual = false): Player[][] {
  if (teams.flat().some((p) => p.memberId === member.id)) return teams;
  if (individual) return teams.length >= 4 ? teams : [...teams, [{ name: member.name, memberId: member.id }]];
  const selected = teams[side];
  if (!selected || selected.length >= MAX_PER_TEAM) return teams;
  return teams.map((t, i) => i === side ? [...t, { name: member.name, memberId: member.id }] : t);
}
