export type GuestRun = { challengeId: string; provider: "lichess" | "chesscom"; username: string; startedAt: string };
export type GuestReceipt = { status: "passed" | "failed" | "pending"; summary: string; gameId: string; startedGameAt?: string };
export type GuestSoloState = { version: 1; active: GuestRun | null; completed: Record<string, GuestReceipt>; receipt: GuestReceipt | null };
export type GuestStorage = { getItem(key: string): Promise<string | null>; setItem(key: string, value: string): Promise<void> };
const KEY = "sqc.guest-solo.v1";

// Two bounded slots keep each SecureStore item below its native size limit.
// Commit the head last; a partial write leaves the previous ledger readable.
export function createGuestChunkStorage(storage: GuestStorage): GuestStorage {
  const readHead = async (key: string): Promise<{ slot: number; count: number } | null> => {
    const raw = await storage.getItem(`${key}.head`);
    if (!raw) return null;
    const head = JSON.parse(raw);
    if (![0, 1].includes(head.slot) || !Number.isInteger(head.count) || head.count < 1 || head.count > 128) throw new Error("Local Solo storage is unreadable; original data preserved.");
    return head;
  };
  return {
    async getItem(key) {
      const head = await readHead(key);
      if (!head) return null;
      let value = "";
      for (let i = 0; i < head.count; i++) {
        const chunk = await storage.getItem(`${key}.${head.slot}.${i}`);
        if (chunk === null) throw new Error("Local Solo storage is incomplete; original data preserved.");
        value += chunk;
      }
      return value;
    },
    async setItem(key, value) {
      const slot = (await readHead(key))?.slot === 0 ? 1 : 0;
      // Never split a surrogate pair: native UTF-8 storage would replace it.
      const chunks: string[] = [];
      let chunk = "";
      for (const character of value) {
        if (chunk.length + character.length > 250) { chunks.push(chunk); chunk = ""; }
        chunk += character;
      }
      chunks.push(chunk);
      if (chunks.length > 128) throw new Error("Local Solo storage is full; existing progress preserved.");
      for (let i = 0; i < chunks.length; i++) await storage.setItem(`${key}.${slot}.${i}`, chunks[i]);
      await storage.setItem(`${key}.head`, JSON.stringify({ slot, count: chunks.length }));
    },
  };
}
const empty = (): GuestSoloState => ({ version: 1, active: null, completed: {}, receipt: null });
const isRecord = (value: unknown): value is Record<string, unknown> => typeof value === "object" && value !== null && !Array.isArray(value);
const validTime = (value: unknown): value is string => typeof value === "string" && Number.isFinite(Date.parse(value));
function validReceipt(value: unknown): value is GuestReceipt {
  return isRecord(value) && ["passed", "failed", "pending"].includes(String(value.status))
    && typeof value.summary === "string" && value.summary.length <= 2000
    && typeof value.gameId === "string" && value.gameId.length <= 200
    && (value.status !== "passed" || value.gameId.length > 0)
    && (value.startedGameAt === undefined || validTime(value.startedGameAt));
}
function validRun(value: unknown, allowed: Set<string>): value is GuestRun {
  return isRecord(value) && typeof value.challengeId === "string" && allowed.has(value.challengeId)
    && (value.provider === "lichess" || value.provider === "chesscom")
    && typeof value.username === "string" && /^[a-zA-Z0-9_-]{2,30}$/.test(value.username)
    && validTime(value.startedAt);
}

// This ledger is deliberately not MobileAccountState, contains no Clerk identity,
// and is never uploaded or merged into an account's trusted rewards/statistics.
export function createGuestSoloStore(storage: GuestStorage, challengeIds: readonly string[], clock = () => new Date()) {
  let state = empty();
  let loaded = false;
  const allowed = new Set(challengeIds);
  const listeners = new Set<() => void>();
  let queue = Promise.resolve();
  async function save(next: GuestSoloState) {
    await storage.setItem(KEY, JSON.stringify(next));
    state = next;
    listeners.forEach((notify) => notify());
  }
  function mutate(operation: () => Promise<void>) {
    const result = queue.then(() => { if (!loaded) throw new Error("Local Solo progress is still loading."); return operation(); });
    queue = result.catch(() => undefined);
    return result;
  }
  return {
    snapshot: () => state,
    subscribe(notify: () => void) { listeners.add(notify); return () => { listeners.delete(notify); }; },
    async load() {
      const raw = await storage.getItem(KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        const unreadable = () => new Error("Local Solo progress could not be read. It has not been overwritten.");
        if (!isRecord(parsed) || parsed.version !== 1 || !isRecord(parsed.completed)) throw unreadable();
        const active = parsed.active ?? null;
        const receipt = parsed.receipt ?? null;
        if (active !== null && !validRun(active, allowed)) throw unreadable();
        if (receipt !== null && !validReceipt(receipt)) throw unreadable();
        const completed: Record<string, GuestReceipt> = {};
        for (const [id, proof] of Object.entries(parsed.completed)) {
          if (!allowed.has(id) || !validReceipt(proof) || proof.status !== "passed" || !validTime(proof.startedGameAt)) throw unreadable();
          completed[id] = proof;
        }
        state = { version: 1, active, completed, receipt };
      }
      loaded = true;
      listeners.forEach((notify) => notify());
    },
    async check(verify: (run: GuestRun) => Promise<GuestReceipt>) {
      if (!loaded || !state.active) throw new Error("Start a Solo Side Quest first.");
      const run = state.active;
      const verdict = await verify({ ...run });
      if (!validReceipt(verdict)) throw new Error("Public proof returned an invalid receipt. Existing progress has not changed.");
      return mutate(async () => {
        if (state.active !== run) throw new Error("The active local Side Quest changed. Check the new run instead.");
        const gameTime = Date.parse(verdict.startedGameAt ?? "");
        const fresh = Number.isFinite(gameTime) && gameTime > Date.parse(run.startedAt) && gameTime <= clock().getTime() + 60000;
        const receipt: GuestReceipt = verdict.status === "passed" && !fresh
          ? { ...verdict, status: "pending", summary: "Play a fresh public game after starting this Side Quest; its provider start time must be confirmed." }
          : verdict;
        await save({ ...state, receipt, completed: receipt.status === "passed" ? { ...state.completed, [run.challengeId]: receipt } : state.completed });
      });
    },
    deactivate(challengeId: string) {
      return mutate(async () => {
        if (state.active?.challengeId !== challengeId) throw new Error("That local Side Quest is not active.");
        await save({ ...state, active: null, receipt: null });
      });
    },
    reset(challengeId: string) {
      return mutate(async () => {
        const completed = { ...state.completed };
        delete completed[challengeId];
        const resettingActive = state.active?.challengeId === challengeId;
        await save({ ...state, completed, active: resettingActive ? null : state.active, receipt: resettingActive ? null : state.receipt });
      });
    },
    start(challengeId: string, provider: GuestRun["provider"], username: string, expectedActive?: GuestRun | null) {
      return mutate(async () => {
        if (expectedActive !== undefined && state.active !== expectedActive) throw new Error("The active local Side Quest changed. Reopen this Side Quest before starting.");
        if (!allowed.has(challengeId)) throw new Error("Choose an official Solo Side Quest.");
        const clean = username.trim();
        if (!/^[a-zA-Z0-9_-]{2,30}$/.test(clean)) throw new Error("Add a valid public chess username (not your email or password).");
        if (provider !== "lichess" && provider !== "chesscom") throw new Error("Choose Lichess or Chess.com.");
        await save({ ...state, active: { challengeId, provider, username: clean, startedAt: clock().toISOString() }, receipt: null });
      });
    },
  };
}
