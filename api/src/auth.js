const crypto = require("node:crypto");

// The PIN lives only in the APP_PIN application setting. Clients receive a token derived from it.
function expectedToken() {
  const pin = process.env.APP_PIN;
  if (!pin) return null;
  return crypto.createHmac("sha256", pin).update("skyradar-v1").digest("hex");
}

function safeEqual(a, b) {
  const x = crypto.createHash("sha256").update(String(a)).digest();
  const y = crypto.createHash("sha256").update(String(b)).digest();
  return crypto.timingSafeEqual(x, y);
}

/** Returns an error response if the request is not authorised, otherwise null. */
function guard(request) {
  const expected = expectedToken();
  if (!expected) return { status: 503, jsonBody: { error: "APP_PIN is not configured" } };
  const given = request.headers.get("x-access-token") || "";
  if (!safeEqual(given, expected)) return { status: 401, jsonBody: { error: "unauthorized" } };
  return null;
}

module.exports = { expectedToken, safeEqual, guard };
