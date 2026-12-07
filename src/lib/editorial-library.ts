import type { CustomSideQuestRuleBlock } from "./custom-side-quests";

/** Curated, AI-assisted editorial content; never an official quest or event record. */
export const EDITORIAL_EDITION = "December 2026 · Issue 01";

export const EDITORIAL_SECTIONS = [
  { id: "guides", title: "Field guides", subtitle: "Play, check, learn" },
  { id: "competitions", title: "Competition recipes", subtitle: "Host your own table" },
  { id: "quest-recipes", title: "Quest workshop", subtitle: "Make something unusual" },
  { id: "heraldry", title: "Heraldic tales", subtitle: "Meet the shields" },
] as const;

export const EDITORIAL_GUIDES = [
  {
    id: "first-shield-field-guide",
    title: "Your first shield, one game at a time",
    label: "Getting started",
    paragraphs: [
      "Start with Any Game Counts. Add your public chess username to your Side Quest Chess account, pick the quest, and only then start a public game on Lichess or Chess.com. You can play your ordinary chess: a win, draw, or loss can satisfy this starter quest.",
      "When the game ends, return to check proof. An accepted game earns the First Game Shield; a pending check is not an award. If proof is missing, check the selected username and whether the game has finished before trying another check.",
    ],
    link: { href: "/challenges/finish-any-game", label: "See Any Game Counts" },
  },
  {
    id: "restriction-field-guide",
    title: "The art of a strange opening",
    label: "Quest craft",
    paragraphs: [
      "Knights Before Coffee asks for your first four moves to be knight moves, followed by a win. Bishop Field Trip lets other pieces move but requires both bishops to move before your queen. Read the actual restriction before you queue for a game.",
      "After the game, revisit the opening and ask what the restriction cost you: development, the centre, or king safety? Keep decisions your own. A missed condition is a perfectly good reason to learn from the game, not a reason to arrange a replacement result.",
    ],
    link: { href: "/side-quests", label: "Compare Solo Side Quests" },
  },
  {
    id: "hosting-field-guide",
    title: "A tiny tournament, honestly hosted",
    label: "Multiplayer",
    paragraphs: [
      "Give your table a memorable title, choose up to four quests, set the opening and closing times, and agree on the allowed chess time control and provider. Share a private invite with friends if you want a small table instead of a public listing.",
      "Participants should join before playing and finish fresh, eligible public games inside the window. Let the verified leaderboard record what happened. Never arrange wins, use another player's game, or get outside assistance during play. Respect the chess site's fair-play rules.",
    ],
    link: { href: "/multiplayer", label: "Explore Multiplayer" },
  },
] as const;

type CompetitionRecipe = {
  id: string;
  title: string;
  description: string;
  questIds: string[];
  duration: "3 days" | "1 week" | "2 weeks";
  access: "Invite code" | "Unlisted link";
  timeControl: "Rapid";
  rated: "Casual only";
  note: string;
};

export const COMPETITION_RECIPES: CompetitionRecipe[] = [
  {
    id: "coffee-break-cup",
    title: "Coffee Break Cup",
    description: "A friendly first table. One game gets you started; a stubborn horse-first opening is the next adventure.",
    questIds: ["finish-any-game", "knights-before-coffee"],
    duration: "3 days",
    access: "Invite code",
    timeControl: "Rapid",
    rated: "Casual only",
    note: "Beginner-friendly: allow both providers and either colour. Talk about the games once they have finished.",
  },
  {
    id: "diagonal-detour",
    title: "The Diagonal Detour",
    description: "A week of bishop adventures and kings that turn down the castle invitation.",
    questIds: ["bishop-field-trip", "no-castle-club"],
    duration: "1 week",
    access: "Unlisted link",
    timeControl: "Rapid",
    rated: "Casual only",
    note: "Different requirements, same table: check each quest's own rules. A no-castling game needs at least ten moves.",
  },
  {
    id: "throne-in-trouble",
    title: "Throne in Trouble",
    description: "A difficult comeback festival for friends who often find themselves defending a rather exposed monarch.",
    questIds: ["early-king-walk", "queen-never-heard-of-her"],
    duration: "2 weeks",
    access: "Invite code",
    timeControl: "Rapid",
    rated: "Casual only",
    note: "Take genuine chances in normal play; do not manufacture a queen loss or a friendly resignation to claim proof.",
  },
];

type CustomQuestRecipe = {
  id: string;
  title: string;
  description: string;
  blocks: CustomSideQuestRuleBlock[];
  instructions: string[];
  note: string;
};

const originalQueen = { quantifier: "any one", count: 1, maxAvailable: 1, identity: "original" } as const;

export const CUSTOM_QUEST_RECIPES: CustomQuestRecipe[] = [
  {
    id: "double-diagonal-dispatch",
    title: "Double Diagonal Dispatch",
    description: "Give both bishops their marching orders by move twelve, then earn the win.",
    blocks: [
      { type: "pieceState", piece: "bishop", owner: "my", selector: { quantifier: "all", count: 2, maxAvailable: 2, identity: "any" }, condition: "moved", timing: { byMove: 12 }, targetSquare: null },
      { type: "gameResult", result: "win" },
    ],
    instructions: ["Piece state → Bishop → Both bishops → Mine → Moved → By move 12", "Win the game"],
    note: "Both starting bishops must have moved and be present together at a checked position by move 12. The queen has no special restriction in this recipe.",
  },
  {
    id: "queens-day-off",
    title: "The Queen's Day Off",
    description: "Win with your original queen still unmoved at the end of the game. Even monarchs need a quiet day.",
    blocks: [
      { type: "pieceState", piece: "queen", owner: "my", selector: originalQueen, condition: "not moved", timing: { atGameEnd: true }, targetSquare: null },
      { type: "gameResult", result: "win" },
    ],
    instructions: ["Piece state → Queen → Mine → Not moved → At game end", "Win the game"],
    note: "Your original queen must still be there and must never have moved; returning her to the home square does not count.",
  },
  {
    id: "double-crown-draw",
    title: "Double-Crown Draw",
    description: "Both original queens survive a drawn game: a surprisingly diplomatic ending.",
    blocks: [
      { type: "pieceState", piece: "queen", owner: "my", selector: originalQueen, condition: "still on board", timing: { atGameEnd: true }, targetSquare: null },
      { type: "pieceState", piece: "queen", owner: "opponent", selector: originalQueen, condition: "still on board", timing: { atGameEnd: true }, targetSquare: null },
      { type: "gameResult", result: "draw" },
    ],
    instructions: ["Piece state → Queen → Mine → Still on board → At game end", "Piece state → Queen → Opponent's → Still on board → At game end", "Draw the game"],
    note: "Go for normal chess and let any draw arise naturally. There is no need to agree a result with an opponent to satisfy a side quest.",
  },
];

export const HERALDIC_STORIES = [
  {
    id: "house-of-first-game",
    questId: "finish-any-game",
    title: "The humble House of the First Game",
    story: "The founders of this imaginary house refused to appoint a grandmaster. Their herald merely asked whether the game had actually finished. A check mark became the family's proudest device: it stands for showing up, playing a real game, and letting proof do the talking.",
  },
  {
    id: "coffee-horse-stable",
    questId: "knights-before-coffee",
    title: "The great stable before breakfast",
    story: "Legend says the stablemaster banned every piece except the horses from the morning meeting. Four knight moves later, the knights were still in charge. The Coffee Horse's little plume of steam reminds the house to win the game before celebrating its terrible opening policy.",
  },
  {
    id: "queenless-house",
    questId: "queen-never-heard-of-her",
    title: "The court of the broken crown",
    story: "This deliberately fictional court lost its crown and discovered that the rest of the board still had work to do. The cracked crown on the Queenless Gremlin honours an extraordinary comeback. Not every lost queen is a tragedy worth a trophy: the proof must also record the genuine winning game.",
  },
] as const;
