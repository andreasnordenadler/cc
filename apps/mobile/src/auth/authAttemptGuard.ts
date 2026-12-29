// Clerk keeps a single pending sign-in and sign-up per client. In particular,
// transfer: true consumes the current attempt, not an ID supplied by the app.
export function createAuthAttemptGuard() {
  let pending = false;
  async function run<T>(operation: () => Promise<T>): Promise<T> {
    if (pending) throw new Error("Please wait for the current sign-in to finish.");
    pending = true;
    try {
      return await operation();
    } finally {
      pending = false;
    }
  }

  return {
    // Social button presses are fire-and-forget. Ignore double taps.
    social(operation: () => Promise<void>) {
      return pending ? Promise.resolve() : run(operation);
    },
    // The form awaits a concrete result. A busy form must never report success.
    form<Input, Result>(operation: (input: Input) => Promise<Result>) {
      return (input: Input) => run(() => operation(input));
    },
  };
}
