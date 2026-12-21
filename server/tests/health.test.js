import assert from "node:assert/strict";
import { afterEach, test } from "node:test";
import request from "supertest";
import app from "../server.js";

const originalClientUrl = process.env.CLIENT_URL;

afterEach(() => {
  if (originalClientUrl === undefined) {
    delete process.env.CLIENT_URL;
  } else {
    process.env.CLIENT_URL = originalClientUrl;
  }
});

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

test("CORS permits the configured frontend origin", async () => {
  process.env.CLIENT_URL = "https://bandmate.example.com";

  const response = await request(app)
    .get("/api/health")
    .set("Origin", process.env.CLIENT_URL);

  assert.equal(response.status, 200);
  assert.equal(
    response.headers["access-control-allow-origin"],
    "https://bandmate.example.com",
  );
});

test("CORS does not allow other origins", async () => {
  process.env.CLIENT_URL = "https://bandmate.example.com";

  const response = await request(app)
    .get("/api/health")
    .set("Origin", "http://example.com");

  assert.equal(response.status, 200);
  assert.equal(response.headers["access-control-allow-origin"], undefined);
});
