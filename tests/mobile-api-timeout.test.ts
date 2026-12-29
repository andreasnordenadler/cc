import assert from "node:assert/strict";
import test from "node:test";

import * as mobileApi from "../apps/mobile/src/api/sqc";

test("mobile request deadline settles an unabortable native body read", async (t) => {
  // Keep the immediate headers inside the 5 ms deadline even on a busy CI host.
  // Leave the actual timeout and watchdog running for the stalled body.
  const now = Date.now();
  t.mock.method(Date, "now", () => now);
  let readingBody = false;
  const fetchWithTimeout = (mobileApi as Record<string, unknown>).fetchMobileResponseWithTimeout;
  const readMobileJson = (mobileApi as Record<string, unknown>).readMobileJson;
  assert.equal(typeof fetchWithTimeout, "function");
  assert.equal(typeof readMobileJson, "function");

  const request: { signal: AbortSignal | null } = { signal: null };
  const nativeResponse = {
    body: null,
    headers: new Headers({ "content-type": "application/json" }),
    json: () => {
      readingBody = true;
      return new Promise<never>(() => undefined);
    },
    ok: true,
    status: 200,
    text: () => new Promise<never>(() => undefined),
  } as unknown as Response;
  const fetcher = async (_url: string, init: RequestInit = {}) => {
    request.signal = init.signal ?? null;
    return nativeResponse;
  };

  const response = await (fetchWithTimeout as (
    url: string,
    init: RequestInit,
    timeoutMs: number,
    fetcher: typeof fetch,
  ) => Promise<Response>)("https://sidequestchess.test/api/mobile/bootstrap", {}, 5, fetcher as typeof fetch);

  let watchdog: ReturnType<typeof setTimeout> | undefined;
  try {
    await assert.rejects(
      () => Promise.race([
        (readMobileJson as <T>(response: Response, label: string) => Promise<T>)(response, "bootstrap"),
        new Promise<never>((_resolve, reject) => {
          watchdog = setTimeout(() => reject(new Error("response body deadline missing")), 100);
        }),
      ]),
      /mobile request timed out/i,
    );
  } finally {
    if (watchdog) clearTimeout(watchdog);
  }
  assert.equal(readingBody, true);
  assert.equal(request.signal?.aborted, true);
});

test("mobile request deadline rejects a body read that settles after the absolute deadline", async (t) => {
  let now = Date.now();
  t.mock.method(Date, "now", () => now);
  const started = now;
  const fetchWithTimeout = (mobileApi as Record<string, unknown>).fetchMobileResponseWithTimeout as (
    url: string,
    init: RequestInit,
    timeoutMs: number,
    fetcher: typeof fetch,
  ) => Promise<Response>;
  const readMobileJson = (mobileApi as Record<string, unknown>).readMobileJson as <T>(
    response: Response,
    label: string,
  ) => Promise<T>;
  const request: { signal: AbortSignal | null } = { signal: null };
  const nativeResponse = {
    body: null,
    headers: new Headers({ "content-type": "application/json" }),
    json: () => {
      // Model synchronous conversion passing the deadline before the timer can fire.
      now += 30;
      return Promise.resolve({ ok: true });
    },
    ok: true,
    status: 200,
    text: () => Promise.resolve(""),
  } as unknown as Response;
  const fetcher = async (_url: string, init: RequestInit = {}) => {
    request.signal = init.signal ?? null;
    return nativeResponse;
  };

  const response = await fetchWithTimeout(
    "https://sidequestchess.test/api/mobile/bootstrap",
    {},
    5,
    fetcher as typeof fetch,
  );

  await assert.rejects(() => readMobileJson(response, "bootstrap"), /mobile request timed out/i);
  assert.equal(now - started, 30);
  assert.equal(request.signal?.aborted, true);
});

test("mobile request deadline settles when a native fetch ignores abort", async () => {
  const fetchWithTimeout = (mobileApi as Record<string, unknown>).fetchMobileResponseWithTimeout as (
    url: string,
    init: RequestInit,
    timeoutMs: number,
    fetcher: typeof fetch,
  ) => Promise<Response>;
  const request: { signal: AbortSignal | null } = { signal: null };
  const fetcher = async (_url: string, init: RequestInit = {}) => {
    request.signal = init.signal ?? null;
    return new Promise<Response>(() => undefined);
  };
  let watchdog: ReturnType<typeof setTimeout> | undefined;

  try {
    await assert.rejects(
      () => Promise.race([
        fetchWithTimeout("https://sidequestchess.test/api/mobile/bootstrap", {}, 5, fetcher as typeof fetch),
        new Promise<never>((_resolve, reject) => {
          watchdog = setTimeout(() => reject(new Error("fetch deadline missing")), 100);
        }),
      ]),
      /mobile request timed out/i,
    );
  } finally {
    if (watchdog) clearTimeout(watchdog);
  }
  assert.equal(request.signal?.aborted, true);
});

test("mobile status-only bootstrap and account failures discard unread streaming bodies", async (t) => {
  for (const [request, expected] of [
    [mobileApi.fetchMobileBootstrap, /mobile bootstrap failed: 503/],
    [mobileApi.fetchMobileAccountState, /mobile account failed: 503/],
  ] as const) {
    let cancellations = 0;
    let signal: AbortSignal | undefined;
    const body = new ReadableStream<Uint8Array>({
      cancel() { cancellations += 1; },
    });
    const response = new Response(body, { status: 503 });
    const fetchMock = t.mock.method(globalThis, "fetch", async (_url: unknown, init?: RequestInit) => {
      signal = init?.signal ?? undefined;
      return response;
    });
    try {
      await assert.rejects(() => request(), expected);
      assert.equal(signal?.aborted, true);
      assert.equal(cancellations, 1);
    } finally {
      fetchMock.mock.restore();
    }
  }
});

test("mobile account still reads the structured signed-out 401 response", async (t) => {
  const signedOut = { signedIn: false };
  const response = Response.json(signedOut, { status: 401 });
  const fetchMock = t.mock.method(globalThis, "fetch", async () => response);
  try {
    assert.deepEqual(await mobileApi.fetchMobileAccountState(), signedOut);
    assert.equal(response.bodyUsed, true);
  } finally {
    fetchMock.mock.restore();
  }
});

test("mobile deadline discards an unread streaming response returned after abort", async () => {
  let resolveFetch!: (response: Response) => void;
  let cancelled!: () => void;
  const cancellation = new Promise<void>((resolve) => { cancelled = resolve; });
  const response = new Response(new ReadableStream<Uint8Array>({ cancel: cancelled }));
  const fetcher: typeof fetch = () => new Promise<Response>((resolve) => { resolveFetch = resolve; });

  await assert.rejects(
    () => mobileApi.fetchMobileResponseWithTimeout("https://sidequestchess.test/api/mobile/bootstrap", {}, 5, fetcher),
    /mobile request timed out/i,
  );
  resolveFetch(response);
  await cancellation;
  assert.equal(response.bodyUsed, true);
});
