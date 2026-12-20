import assert from "node:assert/strict";
import { test } from "node:test";
import request from "supertest";
import app from "../server.js";

test("GET /api/health returns the API health status and permits the Vite origin", async () => {
  const response = await request(app)
    .get("/api/health")
    .set("Origin", "http://localhost:5173");

  assert.equal(response.status, 200);
  assert.deepEqual(response.body, { status: "ok" });
  assert.equal(
    response.headers["access-control-allow-origin"],
    "http://localhost:5173",
  );
});

test("CORS does not allow other origins", async () => {
  const response = await request(app)
    .get("/api/health")
    .set("Origin", "http://example.com");

  assert.equal(response.status, 200);
  assert.equal(response.headers["access-control-allow-origin"], undefined);
});
