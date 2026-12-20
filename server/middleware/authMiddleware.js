import jwt from "jsonwebtoken";
import User from "../models/User.js";

export async function authenticate(req, _res, next) {
  const authorization = req.get("authorization");
  const [scheme, token] = authorization?.split(" ") ?? [];

  if (scheme !== "Bearer" || !token) {
    const error = new Error("Authentication required");
    error.status = 401;
    return next(error);
  }

  try {
    const secret = process.env.JWT_SECRET;
    if (!secret) throw new Error("JWT_SECRET is not configured");
    const payload = jwt.verify(token, secret);
    const user = await User.findById(payload.sub);
    if (!user) {
      const error = new Error("Authentication required");
      error.status = 401;
      return next(error);
    }

    req.user = user;
    return next();
  } catch (error) {
    if (error.name === "JsonWebTokenError" || error.name === "TokenExpiredError") {
      const unauthorized = new Error("Invalid or expired token");
      unauthorized.status = 401;
      return next(unauthorized);
    }
    return next(error);
  }
}

export function requireRole(...allowedRoles) {
  return (req, _res, next) => {
    if (!req.user || !allowedRoles.includes(req.user.role)) {
      const error = new Error("You are not authorized to perform this action");
      error.status = 403;
      return next(error);
    }
    return next();
  };
}
