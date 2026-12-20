const WINDOW_MS = 15 * 60 * 1000;
const MAX_ATTEMPTS = 10;
const attemptsByIp = new Map();

const cleanupTimer = setInterval(() => {
  const now = Date.now();
  for (const [ip, record] of attemptsByIp) {
    if (record.resetAt <= now) attemptsByIp.delete(ip);
  }
}, 60 * 1000);
cleanupTimer.unref();

export function loginRateLimit(req, _res, next) {
  const ip = req.ip || req.socket.remoteAddress || "unknown";
  const now = Date.now();
  let record = attemptsByIp.get(ip);

  if (!record || record.resetAt <= now) {
    record = { count: 0, resetAt: now + WINDOW_MS };
    attemptsByIp.set(ip, record);
  }

  if (record.count >= MAX_ATTEMPTS) {
    const error = new Error("Too many login attempts. Try again later.");
    error.status = 429;
    error.retryAfter = Math.ceil((record.resetAt - now) / 1000);
    return next(error);
  }

  record.count += 1;
  return next();
}
