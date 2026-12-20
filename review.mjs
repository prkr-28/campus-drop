import { getIronSession } from "iron-session";
import { randomUUID } from "node:crypto";

export const hosted = Boolean(process.env.VERCEL || process.env.HOSTED_REVIEW);
export async function protect(req, res, next) {
  if (!hosted) return next();
  const password = process.env.SESSION_SECRET;
  if (!password || password.length < 32)
    return res.status(503).send("Session configuration unavailable.");
  req.review = await getIronSession(req, res, {
    password,
    cookieName: "__Host-review",
    ttl: 7 * 86400,
    cookieOptions: { secure: true, httpOnly: true, sameSite: "lax", path: "/" },
  });
  if (!req.review.id) {
    req.review.id = randomUUID();
    await req.review.save();
  }
  next();
}
