// Pure local-first rules; effects and persistence stay outside this module.
import {
  correctedPoints,
  handicapEvent,
  partyEvent,
  reachablePoints,
  type Frequency,
  type Handicap,
  type Intensity,
  type PartyEvent,
  type EventKind,
  COOLDOWN,
} from "./events.ts";
export { PARTY_EVENTS, type PartyEvent, type EventKind } from "./events.ts";
export type Mode = "normal" | "party" | "handicap" | "synchro";
export type MatchType = "individual" | "team";
export const MODE_INFO: Record<Mode, { label: string; desc: string }> = {
  normal: { label: "通常モード", desc: "50点ぴったりを目指そう" },
  party: { label: "パーティー", desc: "ランダムイベントで大逆転" },
  handicap: { label: "ハンデ", desc: "一人ひとりに合わせて遊ぶ" },
  synchro: { label: "シンクロ", desc: "2投をそろえて+5点" },
};
export const WIN_SCORE = 50;
export const RESET_SCORE = 25;
export const TEAM_NAMES = ["赤", "青", "緑", "黄"] as const;
/** Palette index (CSS --team-N) for each team slot. */
export const TEAM_COLORS = [0, 1, 2, 4] as const;
export const MAX_TEAMS = 4;
export type Penalty = "half" | "zero";
export interface Rules {
  target: 30 | 50;
  burstTo: Penalty;
  missPenalty: Penalty | "none" | "eliminate" | "min25";
  throws: 1 | 2;
  frequency: Frequency;
  soccer: boolean;
  baseball: boolean;
  quick: boolean;
}
export const DEFAULT_RULES: Rules = {
  target: 50,
  burstTo: "half",
  missPenalty: "half",
  throws: 1,
  frequency: "standard",
  soccer: false,
  baseball: false,
  quick: false,
};
export const rulesOf = (g: { rules?: Rules }): Rules => ({ ...DEFAULT_RULES, ...g.rules });
export const penaltyScore = (r: Rules, p: Penalty) => (p === "half" ? r.target / 2 : 0);
export const MAX_MISSES = 3;
export const SYNCHRO_BONUS = 5;
export interface Player {
  memberId?: string;
  name: string;
  line?: number;
  handicap?: Handicap;
}
export interface Team {
  id: string;
  name: string;
  color: number;
  players: Player[];
  score: number;
  misses: number;
  out: boolean;
  playerIdx: number;
}
export interface LogEntry {
  scores?: Record<string, number>;
  turnComplete?: boolean;
  inputScore?: number;
  teamId: string;
  player: string;
  pins: number[];
  points: number;
  basePoints?: number;
  note?: string | undefined;
}
export type Outcome = "burst" | "synchro" | "reset" | "win" | null;
export interface Core {
  teams: Team[];
  turn: number;
  winnerId: string | null;
  event: PartyEvent | null;
  eventReady: boolean;
  eventSkipped: boolean;
  synchroFirst: number | null;
  /** Last party cards drawn, skipped by the next draws */
  recentCards?: EventKind[];
  throwIdx?: number;
  plannedThrows?: 1 | 2 | undefined;
  turnPoints?: number;
  turnEvents?: { kind: EventKind; points: number }[] | undefined;
  log: LogEntry[];
  lastNote: string | null;
  outcome: Outcome;
}
export interface GameState extends Core {
  version?: 2;
  matchType?: MatchType;
  id: string;
  mode: Mode;
  intensity: Intensity;
  rules?: Rules;
  createdAt: number;
  past: Core[];
}
export function pointsFor(pins: number[]): number {
  return pins.length === 1 ? (pins[0] ?? 0) : pins.length;
}
export function addScore(score: number, pts: number, r: Rules = DEFAULT_RULES): number {
  return score + pts > r.target ? penaltyScore(r, r.burstTo) : score + pts;
}
/** Throws this turn: 2 under the two-throw rule or an un-skipped double throw event. */
export function throwsThisTurn(g: GameState): number {
  if (g.mode === "synchro") return g.version === 2 ? 2 : 1;
  if ((g.throwIdx ?? 0) > 0 && g.plannedThrows) return g.plannedThrows;
  if (rulesOf(g).throws === 2) return 2;
  return g.event?.kind === "doubleThrow" && !g.eventSkipped ? 2 : 1;
}
/** Whether the current team can finish this turn: normally, or only thanks to the event/extra throw. */
export function reachInfo(g: GameState): { normal: boolean; special: boolean; remaining: number } {
  const r = rulesOf(g);
  const remaining = r.target - currentTeam(g).score;
  const normal = remaining >= 1 && remaining <= 12;
  const ev = g.eventSkipped ? null : g.event;
  const left = throwsThisTurn(g) - (g.throwIdx ?? 0);
  const one = reachablePoints(ev);
  let special = false;
  if (!normal && remaining > 0) {
    if (one.has(remaining)) special = true;
    else if (left >= 2) for (const a of one) if (one.has(remaining - a)) special = true;
  }
  return { normal, special, remaining };
}
const uid = () => Math.random().toString(36).slice(2, 10);
const clone = <T>(v: T): T => JSON.parse(JSON.stringify(v));
export function currentTeam(g: Pick<GameState, "teams" | "turn">): Team {
  const t = g.teams[g.turn];
  if (!t) throw new Error("チームがありません");
  return t;
}
export function currentPlayer(g: Pick<GameState, "teams" | "turn">): Player {
  const t = currentTeam(g);
  const p = t.players[t.playerIdx % t.players.length];
  if (!p) throw new Error("プレイヤーがいません");
  return p;
}
function nextEvent(g: GameState, rand: () => number): GameState {
  const r = rulesOf(g);
  let event = g.winnerId
    ? null
    : g.mode === "party" &&
        (g.version !== 2 ||
          g.teams
            .filter((t) => !t.out)
            .every((t) =>
              t.players.every((p) => g.log.some((l) => l.teamId === t.id && l.player === p.name)),
            ))
      ? partyEvent(
          g.intensity,
          rand,
          {
            soccer: rulesOf(g).soccer,
            baseball: rulesOf(g).baseball,
            teammate: !rulesOf(g).quick && currentTeam(g).players.length >= 2,
            doubleThrow: rulesOf(g).throws === 1 && (g.throwIdx ?? 0) === 0,
            bomb: currentTeam(g).score > penaltyScore(r, "half"),
            recent: g.recentCards ?? [],
            pinch:
              g.version !== 2 ||
              Math.max(...g.teams.filter((t) => !t.out).map((t) => t.score)) -
                currentTeam(g).score >=
                20,
          },
          rulesOf(g).frequency,
        )
      : g.mode === "handicap"
        ? handicapEvent(currentPlayer(g).handicap ?? "normal", rand)
        : null;
  let recentCards = g.recentCards ?? [];
  if (event && g.mode === "party") {
    recentCards = [...recentCards, event.kind].slice(-COOLDOWN);
    if (event.kind === "parking") {
      const others = g.teams.filter((t, i) => i !== g.turn && !t.out);
      const by = others[Math.floor(rand() * others.length) % others.length];
      if (by)
        event = {
          ...event,
          by: by.name,
          detail: `${by.name}がラインとピンの間に荷物を1つ置く！投球後すぐ撤去`,
        };
    }
  }
  return { ...g, event, recentCards, eventReady: !event, eventSkipped: false };
}
export function newGame(
  mode: Mode,
  teams: { name: string; players: Player[] }[],
  intensity: Intensity = "standard",
  rand: () => number = Math.random,
  rules: Partial<Rules> = {},
  matchType: MatchType = "team",
  version?: 2,
): GameState {
  const g: GameState = {
    id: uid() + uid(),
    ...(version ? { version } : {}),
    mode,
    matchType,
    intensity,
    rules: { ...DEFAULT_RULES, ...rules },
    createdAt: Date.now(),
    teams: teams
      .slice(0, version === 2 && matchType === "individual" ? 32 : MAX_TEAMS)
      .map((t, i) => ({
        id: uid(),
        name:
          matchType === "individual"
            ? (t.players[0]?.name ?? `${TEAM_NAMES[i]}プレイヤー1`)
            : `${TEAM_NAMES[i]}チーム`,
        color: TEAM_COLORS[i] ?? i % 6,
        players: t.players.length
          ? t.players.map((p) => ({ ...p, handicap: p.handicap ?? "normal" }))
          : [{ name: `${TEAM_NAMES[i]}プレイヤー1`, handicap: "normal" }],
        score: 0,
        misses: 0,
        out: false,
        playerIdx: 0,
      })),
    turn: 0,
    winnerId: null,
    event: null,
    eventReady: true,
    eventSkipped: false,
    synchroFirst: null,
    throwIdx: 0,
    turnPoints: 0,
    log: [],
    lastNote: null,
    outcome: null,
    past: [],
  };
  return nextEvent(g, rand);
}
export function readyEvent(g: GameState, skip = false): GameState {
  return { ...g, eventReady: true, eventSkipped: skip };
}
function snapshot(g: GameState): Core {
  const {
    teams,
    turn,
    winnerId,
    event,
    eventReady,
    eventSkipped,
    synchroFirst,
    recentCards = [],
    throwIdx = 0,
    plannedThrows,
    turnPoints = 0,
    turnEvents,
    log,
    lastNote,
    outcome,
  } = g;
  return clone({
    recentCards,
    throwIdx,
    plannedThrows,
    turnPoints,
    turnEvents,
    teams,
    turn,
    winnerId,
    event,
    eventReady,
    eventSkipped,
    synchroFirst,
    log,
    lastNote,
    outcome,
  });
}
export function throwPins(
  g0: GameState,
  pins: number[],
  rand: () => number = Math.random,
  inputScore?: number,
): GameState {
  if (g0.winnerId || (g0.event && !g0.eventReady)) return g0;
  if (g0.version === 2) return modernThrow(g0, pins, rand, inputScore);
  const g = clone(g0);
  const r = rulesOf(g);
  g.past = [...g0.past, snapshot(g0)];
  g.outcome = null;
  const team = currentTeam(g),
    player = currentPlayer(g),
    base = inputScore ?? pointsFor(pins);
  const event = g.eventSkipped ? null : g.event;
  const points = correctedPoints(
    base,
    inputScore === undefined ? pins.length : base > 0 ? 1 : 0,
    event,
  );
  const resetTo = penaltyScore(r, r.burstTo);
  const missTo =
    r.missPenalty === "none" || r.missPenalty === "eliminate"
      ? null
      : r.missPenalty === "min25"
        ? Math.min(team.score, 25)
        : penaltyScore(r, r.missPenalty);
  const missNote = `3回連続0点！${missTo}点へリセット`;
  const burstNote = `${r.target}点オーバー！${resetTo}点へリセット`;
  const note = event ? `${event.title}: ${base}→${points}点` : undefined;
  const applyMiss = (turnTotal: number) => {
    if (turnTotal === 0) team.misses += 1;
    else team.misses = 0;
    if (team.misses >= MAX_MISSES && missTo !== null) {
      team.score = missTo;
      team.misses = 0;
      g.outcome = "reset";
      g.lastNote = missNote;
      return true;
    }
    return false;
  };
  const advance = () => {
    g.throwIdx = 0;
    g.plannedThrows = undefined;
    g.turnPoints = 0;
    team.playerIdx = (team.playerIdx + 1) % team.players.length;
    if (!g.winnerId) g.turn = (g.turn + 1) % g.teams.length;
    return nextEvent(g, rand);
  };
  if (g.mode === "synchro") {
    if (g.synchroFirst === null) {
      g.synchroFirst = points;
      g.log.push({
        teamId: team.id,
        player: player.name,
        pins,
        points,
        basePoints: base,
        note: "1投目",
      });
      team.playerIdx = (team.playerIdx + 1) % team.players.length;
      const reset = applyMiss(points);
      if (!reset) g.lastNote = `1投目 ${points}点・もう1投！`;
      return g;
    }
    const first = g.synchroFirst;
    let total = first + points;
    let snote = note;
    if (first > 0 && first === points) {
      total += SYNCHRO_BONUS;
      snote = "シンクロ成功！+5ptボーナス";
      g.outcome = "synchro";
    }
    g.synchroFirst = null;
    if (applyMiss(points)) {
      g.log.push({
        teamId: team.id,
        player: player.name,
        pins,
        points: 0,
        basePoints: base,
        note: snote,
      });
      g.turn = (g.turn + 1) % g.teams.length;
      return nextEvent(g, rand);
    }
    scoreInto(total, snote);
    g.log.push({
      teamId: team.id,
      player: player.name,
      pins,
      points: total,
      basePoints: base,
      note: snote,
    });
    if (!g.winnerId) g.turn = (g.turn + 1) % g.teams.length;
    return g.winnerId ? g : nextEvent(g, rand);
  }
  function scoreInto(total: number, n: string | undefined) {
    const before = team.score;
    team.score = addScore(before, total, r);
    if (before + total > r.target) {
      g.outcome = "burst";
      g.lastNote = burstNote;
    } else if (team.score === r.target) {
      g.winnerId = team.id;
      g.outcome = "win";
      g.lastNote = `${team.name} ${r.target}点ぴったり！`;
    } else if (g.outcome !== "synchro" || total) {
      g.lastNote = `${team.name} +${total}点${n ? `（${n}）` : ""}`;
    }
  }
  const twoThrows = throwsThisTurn(g0) === 2;
  const idx = g.throwIdx ?? 0;
  scoreInto(points, note);
  g.log.push({
    teamId: team.id,
    player: player.name,
    pins,
    points,
    basePoints: base,
    note: twoThrows ? `${idx + 1}投目${note ? ` ${note}` : ""}` : note,
  });
  if (g.winnerId) return g;
  if (event?.kind === "bomb" && points === 0) {
    team.score = penaltyScore(r, "half");
    team.misses = 0;
    g.outcome = "burst";
    g.lastNote = `時限爆弾が大爆発！${team.score}点へ転落`;
  }
  if (event?.kind === "katana" && points > 0 && g.outcome !== "burst") {
    const victim = g.teams.filter((t) => t.id !== team.id).sort((a, b) => b.score - a.score)[0];
    if (victim && victim.score > 0) {
      const stolen = Math.min(victim.score, points);
      victim.score -= stolen;
      g.lastNote = `刀狩り！${victim.name}から${stolen}点奪った`;
    }
  }
  if (twoThrows && idx === 0) {
    g.throwIdx = 1;
    g.plannedThrows = 2;
    g.turnPoints = points;
    if (g.outcome !== "burst") g.lastNote = `1投目 ${points}点・2投目へ！`;
    return g.mode === "party" ? nextEvent(g, rand) : g;
  }
  const turnTotal = (g.turnPoints ?? 0) + points;
  applyMiss(turnTotal);
  return advance();
}
export function undo(g: GameState): GameState {
  const prev = g.past.at(-1);
  if (!prev) return g;
  const restored = { ...g, ...clone(prev), past: g.past.slice(0, -1) };
  if (!Object.hasOwn(prev, "plannedThrows")) delete restored.plannedThrows;
  if (!Object.hasOwn(prev, "turnEvents")) delete restored.turnEvents;
  return restored;
}
/** Versioned numeric rules leave saved legacy matches unchanged. */
function modernThrow(
  g0: GameState,
  pins: number[],
  rand: () => number,
  inputScore?: number,
): GameState {
  const g = clone(g0),
    r = rulesOf(g),
    t = currentTeam(g),
    p = currentPlayer(g);
  g.past = [...g0.past, snapshot(g0)];
  g.outcome = null;
  const base = inputScore ?? pointsFor(pins);
  const event = g.eventSkipped ? null : g.event;
  const points = correctedPoints(base, base > 0 ? 1 : 0, event);
  const two = g.mode === "synchro" || throwsThisTurn(g) === 2;
  const first = (g.throwIdx ?? 0) === 0;
  const entry: LogEntry = {
    teamId: t.id,
    player: p.name,
    pins,
    points,
    basePoints: base,
    inputScore: base,
  };
  g.log.push(entry);
  if (two && first) {
    g.throwIdx = 1;
    g.plannedThrows = 2;
    g.turnPoints = points;
    g.synchroFirst = g.mode === "synchro" ? points : null;
    g.turnEvents = event ? [{ kind: event.kind, points }] : [];
    g.lastNote = `1投目 ${points}点 → 2投目をどうぞ`;
    if (g.mode === "synchro") t.playerIdx = (t.playerIdx + 1) % t.players.length;
    return g.mode === "party" ? nextEvent(g, rand) : g;
  }
  let total = (two ? (g.turnPoints ?? 0) : 0) + points;
  if (g.mode === "synchro" && points > 0 && points === g.synchroFirst) {
    total += 5;
    g.outcome = "synchro";
  }
  const before = t.score;
  t.score = addScore(before, total, r);
  if (before + total > r.target) {
    g.outcome = "burst";
    g.lastNote = `${r.target}点を超過 → ${t.score}点`;
  } else {
    g.lastNote = `${p.name} +${total} → ${t.score}点`;
  }
  const events = [...(g.turnEvents ?? []), ...(event ? [{ kind: event.kind, points }] : [])];
  for (const card of events) {
    if (card.kind === "bomb" && card.points === 0) {
      t.score = Math.min(t.score, r.target / 2);
      g.outcome = "burst";
    }
    if (card.kind === "katana" && card.points > 0 && g.outcome !== "burst") {
      const victim = g.teams
        .filter((v) => v.id !== t.id && !v.out)
        .sort((a, b) => b.score - a.score)[0];
      if (victim) victim.score = Math.max(0, victim.score - card.points);
    }
  }
  t.misses = total === 0 ? t.misses + 1 : 0;
  if (t.misses >= 3 && r.missPenalty !== "none") {
    if (r.missPenalty === "eliminate") {
      t.out = true;
      g.lastNote = `${t.name} 3連続ミスで失格`;
    } else {
      t.score = r.missPenalty === "min25" ? Math.min(t.score, 25) : penaltyScore(r, r.missPenalty);
      t.misses = 0;
      g.lastNote = `3連続ミス → ${t.score}点`;
    }
    g.outcome = "reset";
  }
  if (!t.out && t.score === r.target) g.winnerId = t.id;
  const remaining = g.teams.filter((v) => !v.out);
  if (remaining.length === 1) g.winnerId = remaining[0]?.id ?? null;
  if (g.winnerId) {
    g.outcome = "win";
    g.lastNote = `${g.teams.find((v) => v.id === g.winnerId)?.name}の勝ち！`;
  }
  entry.turnComplete = true;
  entry.scores = Object.fromEntries(g.teams.map((v) => [v.id, v.score]));
  g.throwIdx = 0;
  g.plannedThrows = undefined;
  g.turnPoints = 0;
  g.synchroFirst = null;
  delete g.turnEvents;
  t.playerIdx = (t.playerIdx + 1) % t.players.length;
  if (!g.winnerId)
    for (let n = 1; n <= g.teams.length; n++) {
      const i = (g.turn + n) % g.teams.length;
      if (!g.teams[i]?.out) {
        g.turn = i;
        break;
      }
    }
  return nextEvent(g, rand);
}
/** Numeric entry never invents knocked pin identities; old matches keep their legacy pin entry point. */
export function throwScore(
  g: GameState,
  score: number,
  rand: () => number = Math.random,
): GameState {
  if (!Number.isInteger(score) || score < 0 || score > 12) return g;
  const next = throwPins(g, [], rand, score);
  if (next === g) return g;
  const entry = next.log.at(-1);
  if (entry) entry.inputScore = score;
  return next;
}
export function ranking(g: Pick<GameState, "teams" | "winnerId">): Team[] {
  return [...g.teams].sort((a, b) =>
    a.id === g.winnerId
      ? -1
      : b.id === g.winnerId
        ? 1
        : Number(a.out) - Number(b.out) || b.score - a.score,
  );
}
/**
 * Competition ranks ("1224"): ties share a rank, out teams rank last.
 * Returns null for every team while all scores are 0 (no ranking yet).
 */
export function competitionRanks(teams: Team[]): (number | null)[] {
  if (teams.every((t) => t.score === 0)) return teams.map(() => null);
  const alive = teams.filter((t) => !t.out);
  return teams.map((t) => {
    if (t.out) return null;
    return 1 + alive.filter((o) => o.score > t.score).length;
  });
}
export function publicState(g: GameState): Omit<GameState, "past"> {
  const { past: _past, ...rest } = g;
  return rest;
}
