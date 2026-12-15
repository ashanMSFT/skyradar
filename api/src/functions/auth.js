const { app } = require("@azure/functions");
const { expectedToken, safeEqual } = require("../auth");

const MAX_FAILS = 5;
const LOCK_MS = 60 * 1000;
let fails = 0;
let lockedUntil = 0;

app.http("auth", {
  methods: ["POST"],
  authLevel: "anonymous",
  route: "auth",
  handler: async (request) => {
    const expected = expectedToken();
    if (!expected) return { status: 503, jsonBody: { error: "APP_PIN is not configured" } };
    if (Date.now() < lockedUntil) return { status: 429, jsonBody: { error: "Too many attempts. Wait a minute." } };

    let pin = "";
    try {
      pin = String((await request.json()).pin ?? "");
    } catch {
      return { status: 400, jsonBody: { error: "bad request" } };
    }
    if (!safeEqual(pin, process.env.APP_PIN)) {
      if (++fails >= MAX_FAILS) {
        fails = 0;
        lockedUntil = Date.now() + LOCK_MS;
      }
      return { status: 401, jsonBody: { error: "Wrong PIN" } };
    }
    fails = 0;
    return { status: 200, jsonBody: { token: expected } };
  },
});
