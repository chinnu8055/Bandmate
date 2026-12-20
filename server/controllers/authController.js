import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import User from "../models/User.js";

const DUMMY_PASSWORD_HASH = await bcrypt.hash(
  "bandmate-invalid-account-check",
  12,
);

function createToken(user) {
  const secret = process.env.JWT_SECRET;
  if (!secret) throw new Error("JWT_SECRET is not configured");
  return jwt.sign({ sub: user.id }, secret, {
    expiresIn: process.env.JWT_EXPIRES_IN || "1h",
  });
}

export async function register(req, res, next) {
  try {
    const user = await User.create(req.body);
    res.status(201).json({ token: createToken(user), user });
  } catch (error) {
    next(error);
  }
}

export async function login(req, res, next) {
  try {
    const user = await User.findOne({ email: req.body.email }).select("+password");
    const passwordMatches = await bcrypt.compare(
      req.body.password,
      user?.password ?? DUMMY_PASSWORD_HASH,
    );

    if (!user || !passwordMatches) {
      const error = new Error("Invalid email or password");
      error.status = 401;
      return next(error);
    }

    return res.json({ token: createToken(user), user });
  } catch (error) {
    return next(error);
  }
}
