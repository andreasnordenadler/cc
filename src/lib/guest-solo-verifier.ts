import { getChallengeById } from "./challenges";
import { checkLatestChallengeForProvider, type LatestChallengeVerdict } from "./challenge-latest-verifiers";
import { evaluateQuestGameStartEligibility } from "./quest-game-start-cutoff";
import { verifySubmittedChallengeAttempt } from "../app/api/mobile/quest/route";

type GuestProofInput = { challengeId: string; provider: "lichess" | "chesscom"; username: string; startedAt: string; gameId?: string };
type GuestProofVerifier = (input: GuestProofInput) => Promise<LatestChallengeVerdict>;

// Only public chess records are read. No Clerk identity, metadata read/write,
// account rewards, trusted stats or multiplayer action is available here.
async function verifyPublicGame(input: GuestProofInput): Promise<LatestChallengeVerdict> {
  if (!input.gameId) return checkLatestChallengeForProvider(input);
  return verifySubmittedChallengeAttempt(input.challengeId, {
    provider: input.provider === "lichess" ? "lichess" : "chess.com", gameId: input.gameId,
  }, input.provider === "lichess" ? { lichessUsername: input.username } : { chessComUsername: input.username }, input.startedAt);
}

export async function verifyGuestSolo(payload: unknown, verify: GuestProofVerifier = verifyPublicGame, now = new Date()) {
  if (!payload || typeof payload !== "object" || Array.isArray(payload)) throw new Error("Send a public Solo proof request.");
  const record = payload as Record<string, unknown>;
  if (Object.keys(record).some(k => !["challengeId", "provider", "username", "startedAt", "gameId"].includes(k))) throw new Error("Unsupported guest proof field.");
  const { challengeId, provider, username, startedAt, gameId } = record;
  if (typeof challengeId !== "string" || !getChallengeById(challengeId)) throw new Error("Choose an official Solo Side Quest.");
  if (provider !== "lichess" && provider !== "chesscom") throw new Error("Choose a supported public chess provider.");
  if (typeof username !== "string" || !/^[a-zA-Z0-9_-]{2,30}$/.test(username)) throw new Error("Add a valid public chess username.");
  if (typeof startedAt !== "string" || !Number.isFinite(Date.parse(startedAt)) || Date.parse(startedAt) > now.getTime()) throw new Error("Restart the local Side Quest with a valid start time.");
  if (gameId !== undefined && (typeof gameId !== "string" || !(provider === "lichess" ? /^[a-zA-Z0-9]{8}(?:[a-zA-Z0-9]{4})?$/.test(gameId) : /^https:\/\/(?:www\.)?chess\.com\/game\/(?:live|daily)\/\d{1,20}$/.test(gameId)))) throw new Error("Use a public game ID or an exact Chess.com game URL for the selected provider.");
  const verdict = await verify({ challengeId, provider, username, startedAt, ...(gameId ? { gameId } : {}) });
  const eligibility = evaluateQuestGameStartEligibility({ gameStartedAt: verdict.startedGameAt, questStartedAt: startedAt });
  const fresh = eligibility.status === "eligible" && Date.parse(verdict.startedGameAt!) <= now.getTime();
  return {
    status: verdict.status !== "pending" && !fresh ? "pending" as const : verdict.status,
    summary: verdict.status !== "pending" && !fresh ? eligibility.status !== "eligible" ? eligibility.message : "The public game start time could not be confirmed." : verdict.summary.slice(0, 2000),
    gameId: verdict.gameId.slice(0, 200),
    ...(verdict.startedGameAt ? { startedGameAt: verdict.startedGameAt } : {}),
  };
}
