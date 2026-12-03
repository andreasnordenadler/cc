const RETRY_DELAYS_MS = [400, 1100, 2500, 4500] as const;

type Schedule = (callback: () => void, delayMs: number) => () => void;

const scheduleTimer: Schedule = (callback, delayMs) => {
  const timer = setTimeout(callback, delayMs);
  return () => clearTimeout(timer);
};

// Only the initial account recovery sequence is coordinated. Explicit account
// refreshes (including after a mutation) remain independent fresh reads.
export function createMobileAccountStartupCoordinator<Account>() {
  let stopActive: (() => void) | null = null;

  function stop() {
    stopActive?.();
  }

  function start({ loadAccount, isAuthenticated, shouldRetry, isSessionCurrent = () => true, schedule = scheduleTimer }: {
    loadAccount: (isCurrent: () => boolean) => Promise<Account>;
    isAuthenticated: (account: Account) => boolean;
    shouldRetry: boolean;
    isSessionCurrent?: () => boolean;
    schedule?: Schedule;
  }) {
    stop();
    let active = true;
    let retryIndex = 0;
    let cancelTimer: (() => void) | null = null;
    const isCurrent = () => active && isSessionCurrent();

    function close() {
      active = false;
      cancelTimer?.();
      cancelTimer = null;
      if (stopActive === close) stopActive = null;
    }

    function queue(delayMs: number) {
      cancelTimer = schedule(() => {
        cancelTimer = null;
        void attempt();
      }, delayMs);
    }

    async function attempt() {
      if (!isCurrent()) return close();
      let authenticated = false;
      try {
        authenticated = isAuthenticated(await loadAccount(isCurrent));
      } catch {
        // A genuine failed attempt may use the next bounded recovery delay.
      }
      if (!isCurrent() || authenticated || !shouldRetry || retryIndex >= RETRY_DELAYS_MS.length) return close();
      queue(RETRY_DELAYS_MS[retryIndex++]);
    }

    stopActive = close;
    queue(0);
    return close;
  }

  return { start, stop };
}
