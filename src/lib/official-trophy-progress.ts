import type { Challenge } from "./challenges";

const DIFFICULTIES: Challenge["difficulty"][] = ["Easy", "Medium", "Hard", "Brutal", "Absurd"];

export function summarizeOfficialTrophyProgress(
  challenges: ReadonlyArray<Pick<Challenge, "id" | "difficulty">>,
  earnedIds: ReadonlySet<string>,
) {
  const distinctChallenges = [...new Map(challenges.map((challenge) => [challenge.id, challenge])).values()];
  const total = distinctChallenges.length;
  const earned = distinctChallenges.filter((challenge) => earnedIds.has(challenge.id)).length;
  const markers = total > 0 ? [
    { label: "First Coat of Arms", threshold: 1 },
    ...(Math.ceil(total / 2) > 1 && Math.ceil(total / 2) < total
      ? [{ label: "Half the collection", threshold: Math.ceil(total / 2) }]
      : []),
    { label: "Full collection", threshold: total },
  ] : [];

  return {
    earned,
    total,
    remaining: total - earned,
    milestones: markers.map((marker) => ({
      ...marker,
      reached: earned >= marker.threshold,
      remaining: Math.max(0, marker.threshold - earned),
    })),
    difficulties: DIFFICULTIES.map((difficulty) => {
      const group = distinctChallenges.filter((challenge) => challenge.difficulty === difficulty);
      return {
        difficulty,
        total: group.length,
        earned: group.filter((challenge) => earnedIds.has(challenge.id)).length,
      };
    }).filter((group) => group.total > 0),
  };
}
