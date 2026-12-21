import assert from "node:assert/strict";
import { test } from "node:test";
import mongoose from "mongoose";
import request from "supertest";
import app from "../server.js";
import { connectDB } from "../config/db.js";

test("connectDB shares an in-flight connection attempt", async (t) => {
  const originalMongoUri = process.env.MONGODB_URI;
  process.env.MONGODB_URI = "mongodb://localhost/test";

  let resolveConnection;
  const connect = t.mock.method(
    mongoose,
    "connect",
    () =>
      new Promise((resolve) => {
        resolveConnection = resolve;
      }),
  );

  try {
    const first = connectDB();
    const second = connectDB();

    assert.equal(connect.mock.callCount(), 1);
    resolveConnection(mongoose);
    assert.equal(await first, mongoose);
    assert.equal(await second, mongoose);
  } finally {
    if (originalMongoUri === undefined) {
      delete process.env.MONGODB_URI;
    } else {
      process.env.MONGODB_URI = originalMongoUri;
    }
  }
});

test("health stays database-independent and API requests connect before routing", async (t) => {
  const originalMongoUri = process.env.MONGODB_URI;
  process.env.MONGODB_URI = "mongodb://localhost/test";
  const connect = t.mock.method(mongoose, "connect", async () => {
    throw new Error("database unavailable");
  });

  try {
    const health = await request(app).get("/api/health");
    const login = await request(app).post("/api/auth/login").send({});

    assert.equal(health.status, 200);
    assert.equal(login.status, 500);
    assert.equal(connect.mock.callCount(), 1);
  } finally {
    if (originalMongoUri === undefined) {
      delete process.env.MONGODB_URI;
    } else {
      process.env.MONGODB_URI = originalMongoUri;
    }
  }
});
