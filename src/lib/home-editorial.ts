import { getChallengeById, type Challenge } from "./challenges";

export const FIRST_REWARD_QUEST_ID = "finish-any-game";
export const FIRST_REWARD_QUEST_HREF = `/challenges/${FIRST_REWARD_QUEST_ID}`;

// A fixed editorial rotation of existing, approachable official quests.
// The home page never invents rules, distributes rewards, or measures activity.
const EDITORIAL_ROTATION = [
  "bishop-field-trip",
  "back-rank-goblin",
  "no-castle-club",
  "knights-before-coffee",
] as const;

const WEEK_MS = 7 * 24 * 60 * 60 * 1000;
const MONDAY_UTC = Date.UTC(1970, 0, 5);

export type EditorialWeek = {
  quest: Challenge;
  weekStart: string;
};

/** All visitors see the same recommendation for a Monday–Sunday UTC week. */
export function getEditorialWeek(date = new Date()): EditorialWeek | null {
  const quests = EDITORIAL_ROTATION
    .map(getChallengeById)
    .filter((quest): quest is Challenge => Boolean(quest));
  if (!quests.length) return null;

  const week = Math.floor((date.getTime() - MONDAY_UTC) / WEEK_MS);
  const index = ((week % quests.length) + quests.length) % quests.length;
  return {
    quest: quests[index],
    weekStart: new Date(MONDAY_UTC + week * WEEK_MS).toISOString().slice(0, 10),
  };
}
