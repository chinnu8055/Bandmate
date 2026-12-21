import assert from "node:assert/strict";
import { after, before, beforeEach, test } from "node:test";
import bcrypt from "bcryptjs";
import mongoose from "mongoose";
import { MongoMemoryServer } from "mongodb-memory-server";
import request from "supertest";
import app from "../server.js";
import { connectDB } from "../config/db.js";
import { requireRole } from "../middleware/authMiddleware.js";
import { loginRateLimit } from "../middleware/loginRateLimit.js";
import User from "../models/User.js";

let mongoServer;

before(async () => {
  process.env.JWT_SECRET = "test-only-signing-secret";
  process.env.JWT_EXPIRES_IN = "1h";
  mongoServer = await MongoMemoryServer.create();
  await mongoose.connect(mongoServer.getUri());
});

beforeEach(async () => {
  await User.deleteMany({});
});

after(async () => {
  await mongoose.disconnect();
  await mongoServer.stop();
});

async function registerUser(overrides = {}) {
  return request(app).post("/api/auth/register").send({
    name: "Casey Musician",
    email: "casey@example.com",
    password: "correct-horse-battery",
    ...overrides,
  });
}

test("connectDB reuses an existing isolated test database connection", async (t) => {
  const connect = t.mock.method(mongoose, "connect");

  assert.equal(await connectDB(), mongoose);
  assert.equal(mongoose.connection.readyState, 1);
  assert.equal(connect.mock.callCount(), 0);
});

test("registration creates a hashed-password user and returns a safe JWT profile", async () => {
  const response = await registerUser({
    role: "musician",
    skills: ["guitar"],
    genres: ["jazz"],
    location: "Austin",
    experience: 4,
    availability: "available",
    portfolioLinks: ["https://example.com/music"],
  });

  assert.equal(response.status, 201);
  assert.equal(response.body.user.role, "musician");
  assert.equal(response.body.user.email, "casey@example.com");
  assert.equal(response.body.user.password, undefined);
  assert.ok(response.body.token);
  const storedUser = await User.findOne({ email: "casey@example.com" }).select(
    "+password",
  );
  assert.notEqual(storedUser.password, "correct-horse-battery");
  assert.equal(
    await bcrypt.compare("correct-horse-battery", storedUser.password),
    true,
  );
});

test("registration supports band role and rejects duplicate email addresses", async () => {
  const first = await registerUser({ role: "band" });
  const duplicate = await registerUser({ role: "musician" });

  assert.equal(first.status, 201);
  assert.equal(first.body.user.role, "band");
  assert.equal(duplicate.status, 409);
  assert.equal(
    duplicate.body.message,
    "Unable to create an account with those details",
  );
});

test("registration validates role and password requirements", async () => {
  const response = await registerUser({ role: "admin", password: "short" });

  assert.equal(response.status, 400);
  assert.equal(await User.countDocuments(), 0);
});

test("registration rejects passwords longer than bcrypt's UTF-8 byte limit", async () => {
  const response = await registerUser({ password: "a".repeat(73) });

  assert.equal(response.status, 400);
  assert.equal(await User.countDocuments(), 0);
});

test("login returns a JWT and does not expose the password", async () => {
  await registerUser();

  const response = await request(app).post("/api/auth/login").send({
    email: "casey@example.com",
    password: "correct-horse-battery",
  });
  const invalid = await request(app).post("/api/auth/login").send({
    email: "casey@example.com",
    password: "wrong-password",
  });
  const unknownAccount = await request(app).post("/api/auth/login").send({
    email: "unknown@example.com",
    password: "wrong-password",
  });

  assert.equal(response.status, 200);
  assert.ok(response.body.token);
  assert.equal(response.body.user.password, undefined);
  assert.equal(invalid.status, 401);
  assert.equal(invalid.body.message, "Invalid email or password");
  assert.equal(unknownAccount.status, 401);
  assert.equal(unknownAccount.body.message, invalid.body.message);
});

test("profile routes require a valid bearer token and allow safe profile updates", async () => {
  const registration = await registerUser();

  const unauthorized = await request(app).get("/api/users/me");
  const profile = await request(app)
    .get("/api/users/me")
    .set("Authorization", `Bearer ${registration.body.token}`);
  const updated = await request(app)
    .put("/api/users/me")
    .set("Authorization", `Bearer ${registration.body.token}`)
    .send({
      bio: "Session musician",
      skills: ["piano"],
      experience: 7,
      availability: "busy",
      portfolioLinks: ["https://example.com/portfolio"],
    });

  assert.equal(unauthorized.status, 401);
  assert.equal(profile.status, 200);
  assert.equal(profile.body.user.password, undefined);
  assert.equal(updated.status, 200);
  assert.equal(updated.body.user.bio, "Session musician");
  assert.equal(updated.body.user.experience, 7);
  assert.equal(updated.body.user.password, undefined);
});

test("profile updates reject role, email, and password changes", async () => {
  const registration = await registerUser({ role: "musician" });

  for (const forbiddenField of [
    { role: "band" },
    { email: "new@example.com" },
    { password: "new-password-value" },
  ]) {
    const response = await request(app)
      .put("/api/users/me")
      .set("Authorization", `Bearer ${registration.body.token}`)
      .send(forbiddenField);
    assert.equal(response.status, 400);
  }

  const persisted = await User.findOne({ email: "casey@example.com" });
  assert.equal(persisted.role, "musician");
  assert.equal(persisted.email, "casey@example.com");
});

test("role middleware denies disallowed roles and passes allowed roles", () => {
  const authorizeBand = requireRole("band");
  let forbiddenError;
  authorizeBand(
    { user: { role: "musician" } },
    {},
    (error) => {
      forbiddenError = error;
    },
  );
  assert.equal(forbiddenError.status, 403);

  let passed = false;
  authorizeBand({ user: { role: "band" } }, {}, () => {
    passed = true;
  });
  assert.equal(passed, true);
});

test("login rate limiter returns 429 after ten attempts from one IP", () => {
  const req = { ip: "rate-limit-test-address" };
  let lastError;
  for (let attempt = 0; attempt < 11; attempt += 1) {
    loginRateLimit(req, {}, (error) => {
      lastError = error;
    });
  }

  assert.equal(lastError.status, 429);
  assert.ok(lastError.retryAfter > 0);
});
