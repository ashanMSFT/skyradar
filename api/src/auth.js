const crypto = require("node:crypto");

const TOKEN_DAYS = 30;

const sign = (exp) => crypto.createHmac("sha256", process.env.APP_PIN).update(`skyradar-v2:${exp}`).digest("hex");

// Token = "<expiry ms>.<HMAC keyed by the PIN>". Changing APP_PIN invalidates every token.
function issueToken() {
  if (!process.env.APP_PIN) return null;
  const exp = Date.now() + TOKEN_DAYS * 24 * 3600 * 1000;
  return { token: `${exp}.${sign(exp)}`, exp };
}

function validToken(token) {
  if (!process.env.APP_PIN) return false;
  const [exp, mac] = String(token).split(".");
  if (!/^\d+$/.test(exp || "") || Number(exp) < Date.now()) return false;
  return safeEqual(mac || "", sign(exp));
}

function safeEqual(a, b) {
  const x = crypto.createHash("sha256").update(String(a)).digest();
  const y = crypto.createHash("sha256").update(String(b)).digest();
  return crypto.timingSafeEqual(x, y);
}

/** Returns an error response if the request is not authorised, otherwise null. */
function guard(request) {
  if (!process.env.APP_PIN) return { status: 503, jsonBody: { error: "APP_PIN is not configured" } };
  if (!validToken(request.headers.get("x-access-token") || "")) return { status: 401, jsonBody: { error: "unauthorized" } };
  return null;
}

module.exports = { issueToken, safeEqual, guard };
