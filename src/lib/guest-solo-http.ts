import { verifyGuestSolo } from "./guest-solo-verifier";

type Proof = Awaited<ReturnType<typeof verifyGuestSolo>>;
export function createGuestSoloHandler(verify: (payload: unknown) => Promise<Proof> = verifyGuestSolo) {
  let active = 0;
  let windowStart = Date.now();
  let requests = 0;
  const response = (body: unknown, status = 200) => Response.json(body, { status, headers: { "Cache-Control": "no-store" } });
  return async (request: Request) => {
    if (active >= 4) return response({ ok: false, message: "Public proof checks are busy. Try again shortly." }, 429);
    if (!request.headers.get("content-type")?.startsWith("application/json")) return response({ ok: false, message: "Send JSON." }, 415);
    if (Date.now() - windowStart >= 60000) { windowStart = Date.now(); requests = 0; }
    if (++requests > 60) return response({ ok: false, message: "Too many public proof checks. Try again shortly." }, 429);
    active++;
    let verification: Promise<Proof> | undefined;
    let timer: ReturnType<typeof setTimeout> | undefined;
    try {
      const reader = request.body?.getReader();
      if (!reader) return response({ ok: false, message: "Send a public proof request." }, 400);
      let text = "";
      let size = 0;
      const decoder = new TextDecoder();
      for (;;) {
        const { done, value } = await reader.read();
        if (done) break;
        size += value.byteLength;
        if (size > 2048) { await reader.cancel(); return response({ ok: false, message: "Proof request is too large." }, 413); }
        text += decoder.decode(value, { stream: true });
      }
      text += decoder.decode();
      const payload = JSON.parse(text);
      verification = verify(payload);
      const proof = await Promise.race([verification, new Promise<never>((_, reject) => { timer = setTimeout(() => reject(new Error("Public proof timed out. Try again.")), 18000); })]);
      return response({ ok: true, scope: "device-only", proof });
    } catch {
      // No request body, handle, raw provider error or authentication data is logged.
      return response({ ok: false, message: "Public proof could not be checked. Check the quest, public username, fresh game and network, then try again." }, 400);
    } finally {
      if (timer) clearTimeout(timer);
      // A timed-out lookup still occupies its slot until it actually stops.
      if (verification) void verification.then(() => { active--; }, () => { active--; });
      else active--;
    }
  };
}
