import { describe, expect, it } from "vitest";
import { MAX_PER_TEAM, membersOf, parseTeamNames, shuffleTeams } from "./setup";

describe("parseTeamNames", () => {
  it("keeps one name per line in order for one team", () => {
    expect(parseTeamNames("たくや\nまい\nりょう")).toEqual(["たくや", "まい", "りょう"]);
  });
  it("ignores blank lines and spaces", () => {
    expect(parseTeamNames(" a \n\n b\n  \nc")).toEqual(["a", "b", "c"]);
  });
  it("caps a team at the member limit", () => {
    const text = Array.from({ length: 30 }, (_, i) => `p${i}`).join("\n");
    expect(parseTeamNames(text)).toHaveLength(MAX_PER_TEAM);
  });
});

describe("shuffleTeams", () => {
  it("keeps team sizes and every member", () => {
    const out = shuffleTeams([["a", "b", "c"], ["d", "e"]], () => 0);
    expect(out.map((t) => t.length)).toEqual([3, 2]);
    expect(out.flat().sort()).toEqual(["a", "b", "c", "d", "e"]);
  });
});

describe("membersOf", () => {
  it("carries names and handicaps into the next game", () => {
    const g = { teams: [{ players: [{ name: "a", handicap: "kids" }] }, { players: [{ name: "b" }] }] } as never;
    expect(membersOf(g)).toEqual([[{ name: "a", handicap: "kids" }], [{ name: "b", handicap: "normal" }]]);
  });
});
