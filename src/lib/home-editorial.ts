import { getChallengeById, type Challenge } from "./challenges";

export const FIRST_REWARD_QUEST_ID = "finish-any-game";
export const FIRST_REWARD_QUEST_HREF = `/challenges/${FIRST_REWARD_QUEST_ID}`;

// A fixed editorial rotation of existing, approachable official quests.
// The home page never invents rules, distributes rewards, or measures activity.
const EDITORIAL_ROTATION = [
  {
    id: "bishop-field-trip",
    note: "The diagonal department deserves an outing. Give both bishops a little fresh air before the queen clocks in, then try to turn the field trip into a victory.",
  },
  {
    id: "back-rank-goblin",
    note: "Even kings need an emergency exit. Keep an eye on cramped back ranks; the goblin is here for a real checkmate, not a certificate of attendance.",
  },
  {
    id: "no-castle-club",
    note: "Your king has cancelled the castle reservation. Look for safe squares without castling, but play for a genuine win. The opponent is free to castle.",
  },
  {
    id: "knights-before-coffee",
    note: "Attendance at the opening meeting is strictly horse-shaped. Once your fourth knight move is in the books, play for a proper victory. Coffee is optional.",
  },
] as const;

const WEEK_MS = 7 * 24 * 60 * 60 * 1000;
const MONDAY_UTC = Date.UTC(1970, 0, 5);

export type EditorialWeek = {
  quest: Challenge;
  weekStart: string;
  note: string;
};

/** All visitors see the same recommendation for a Monday–Sunday UTC week. */
export function getEditorialWeek(date = new Date()): EditorialWeek | null {
  const entries = EDITORIAL_ROTATION.flatMap(({ id, note }) => {
    const quest = getChallengeById(id);
    return quest ? [{ quest, note }] : [];
  });
  if (!entries.length) return null;

  const week = Math.floor((date.getTime() - MONDAY_UTC) / WEEK_MS);
  const index = ((week % entries.length) + entries.length) % entries.length;
  return {
    ...entries[index],
    weekStart: new Date(MONDAY_UTC + week * WEEK_MS).toISOString().slice(0, 10),
  };
}
