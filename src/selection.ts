import type { Member } from "./members";
import { DEFAULT_RULES, type Player, type Rules } from "./molkky";
export const NEW_RULES: Rules = { ...DEFAULT_RULES, missPenalty: "eliminate" };
export function dealMembers(members: Member[], count: number): Player[][] {
  const teams: Player[][] = Array.from({ length: count }, () => []);
  members.forEach((m, i) => teams[i % count]?.push({ name: m.name, memberId: m.id }));
  return teams;
}
