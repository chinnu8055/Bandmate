import assert from "node:assert/strict";
import { after, before, beforeEach, test } from "node:test";
import mongoose from "mongoose";
import { MongoMemoryServer } from "mongodb-memory-server";
import request from "supertest";
import app from "../server.js";
import Collaboration from "../models/Collaboration.js";
import Opening from "../models/Opening.js";
import User from "../models/User.js";

let mongoServer;
let sequence = 0;

before(async () => {
  process.env.JWT_SECRET = "test-only-signing-secret";
  mongoServer = await MongoMemoryServer.create();
  await mongoose.connect(mongoServer.getUri());
  await Promise.all([Opening.init(), Collaboration.init()]);
});

beforeEach(async () => {
  await Promise.all([
    User.deleteMany({}),
    Opening.deleteMany({}),
    Collaboration.deleteMany({}),
  ]);
  sequence = 0;
});

after(async () => {
  await mongoose.disconnect();
  await mongoServer.stop();
});

async function createAccount(role) {
  sequence += 1;
  const response = await request(app)
    .post("/api/auth/register")
    .send({
      name: `${role} ${sequence}`,
      email: `${role}${sequence}@example.com`,
      password: "correct-horse-battery",
      role,
      location: role === "musician" ? "Austin, TX" : "Austin",
      skills: role === "musician" ? ["guitar", "vocals"] : [],
      genres: role === "musician" ? ["jazz", "rock"] : [],
      availability: role === "musician" ? "available" : undefined,
    });
  assert.equal(response.status, 201);
  return { token: response.body.token, user: response.body.user };
}

function auth(token) {
  return { Authorization: `Bearer ${token}` };
}

async function createOpening(token, overrides = {}) {
  return request(app)
    .post("/api/openings")
    .set(auth(token))
    .send({
      title: "Guitarist wanted",
      description: "Join our band for live shows.",
      skills: ["guitar"],
      genres: ["rock"],
      location: "Austin",
      ...overrides,
    });
}

test("musician discovery filters and public profiles omit private account fields", async () => {
  const musician = await createAccount("musician");
  await createAccount("band");

  const discovered = await request(app).get(
    "/api/musicians?skill=guitar&genre=rock&location=austin&availability=available",
  );
  const profile = await request(app).get(
    `/api/musicians/${musician.user._id}`,
  );
  const invalidFilter = await request(app).get(
    "/api/musicians?availability=maybe",
  );

  assert.equal(discovered.status, 200);
  assert.equal(discovered.body.musicians.length, 1);
  assert.equal(discovered.body.musicians[0]._id, musician.user._id);
  assert.equal(discovered.body.musicians[0].email, undefined);
  assert.equal(discovered.body.musicians[0].password, undefined);
  assert.equal(profile.status, 200);
  assert.equal(profile.body.musician.email, undefined);
  assert.equal(profile.body.musician.password, undefined);
  assert.equal(invalidFilter.status, 400);
});

test("bands own opening creation, editing and closing; musicians cannot manage openings", async () => {
  const band = await createAccount("band");
  const otherBand = await createAccount("band");
  const musician = await createAccount("musician");

  const forbidden = await createOpening(musician.token);
  const created = await createOpening(band.token);
  const listed = await request(app).get("/api/openings?skill=guitar&location=austin");
  const fetched = await request(app).get(`/api/openings/${created.body.opening._id}`);
  const editedByOther = await request(app)
    .put(`/api/openings/${created.body.opening._id}`)
    .set(auth(otherBand.token))
    .send({ title: "Hijacked" });
  const edited = await request(app)
    .put(`/api/openings/${created.body.opening._id}`)
    .set(auth(band.token))
    .send({ title: "Keyboardist wanted" });
  const closed = await request(app)
    .patch(`/api/openings/${created.body.opening._id}/close`)
    .set(auth(band.token));
  const closedApplication = await request(app)
    .post(`/api/collaborations/openings/${created.body.opening._id}/applications`)
    .set(auth(musician.token))
    .send({});

  assert.equal(forbidden.status, 403);
  assert.equal(created.status, 201);
  assert.equal(listed.status, 200);
  assert.equal(listed.body.openings.length, 1);
  assert.equal(fetched.status, 200);
  assert.equal(fetched.body.opening.band.email, undefined);
  assert.equal(editedByOther.status, 403);
  assert.equal(edited.status, 200);
  assert.equal(edited.body.opening.title, "Keyboardist wanted");
  assert.equal(closed.body.opening.status, "closed");
  assert.equal(closedApplication.status, 404);
});

test("opening ids and request bodies are validated", async () => {
  const band = await createAccount("band");
  const badId = await request(app).get("/api/openings/not-an-id");
  const badOpening = await createOpening(band.token, {
    title: "",
    location: "",
  });

  assert.equal(badId.status, 400);
  assert.equal(badOpening.status, 400);
});

test("musician applications prevent duplicates and only the opening band can accept", async () => {
  const band = await createAccount("band");
  const otherBand = await createAccount("band");
  const musician = await createAccount("musician");
  const opening = await createOpening(band.token);

  const application = await request(app)
    .post(`/api/collaborations/openings/${opening.body.opening._id}/applications`)
    .set(auth(musician.token))
    .send({ message: "I would love to audition." });
  const duplicate = await request(app)
    .post(`/api/collaborations/openings/${opening.body.opening._id}/applications`)
    .set(auth(musician.token))
    .send({});
  const wrongRole = await request(app)
    .post(`/api/collaborations/openings/${opening.body.opening._id}/applications`)
    .set(auth(band.token))
    .send({});
  const wrongOwner = await request(app)
    .patch(`/api/collaborations/${application.body.collaboration._id}/respond`)
    .set(auth(otherBand.token))
    .send({ status: "accepted" });
  const accepted = await request(app)
    .patch(`/api/collaborations/${application.body.collaboration._id}/respond`)
    .set(auth(band.token))
    .send({ status: "accepted" });
  const repeatedResponse = await request(app)
    .patch(`/api/collaborations/${application.body.collaboration._id}/respond`)
    .set(auth(band.token))
    .send({ status: "rejected" });

  assert.equal(application.status, 201);
  assert.equal(duplicate.status, 409);
  assert.equal(wrongRole.status, 403);
  assert.equal(wrongOwner.status, 403);
  assert.equal(accepted.body.collaboration.status, "accepted");
  assert.equal(repeatedResponse.status, 409);
});

test("bands invite musicians; only invited musicians may accept or reject", async () => {
  const band = await createAccount("band");
  const otherBand = await createAccount("band");
  const musician = await createAccount("musician");

  const invitation = await request(app)
    .post("/api/collaborations/invitations")
    .set(auth(band.token))
    .send({ musicianId: musician.user._id, message: "Join our lineup?" });
  const duplicate = await request(app)
    .post("/api/collaborations/invitations")
    .set(auth(band.token))
    .send({ musicianId: musician.user._id });
  const bandCannotRespond = await request(app)
    .patch(`/api/collaborations/${invitation.body.collaboration._id}/respond`)
    .set(auth(band.token))
    .send({ status: "accepted" });
  const rejected = await request(app)
    .patch(`/api/collaborations/${invitation.body.collaboration._id}/respond`)
    .set(auth(musician.token))
    .send({ status: "rejected" });
  const nonMusicianInvite = await request(app)
    .post("/api/collaborations/invitations")
    .set(auth(otherBand.token))
    .send({ musicianId: otherBand.user._id });

  assert.equal(invitation.status, 201);
  assert.equal(duplicate.status, 409);
  assert.equal(bandCannotRespond.status, 403);
  assert.equal(rejected.body.collaboration.status, "rejected");
  assert.equal(nonMusicianInvite.status, 404);
});

test("only bands can schedule auditions for accepted requests and manage their lifecycle", async () => {
  const band = await createAccount("band");
  const otherBand = await createAccount("band");
  const musician = await createAccount("musician");
  const invitation = await request(app)
    .post("/api/collaborations/invitations")
    .set(auth(band.token))
    .send({ musicianId: musician.user._id });
  const collaborationId = invitation.body.collaboration._id;

  const beforeAccept = await request(app)
    .post(`/api/collaborations/${collaborationId}/audition`)
    .set(auth(band.token))
    .send({ scheduledAt: "2030-01-01T10:00:00.000Z" });
  await request(app)
    .patch(`/api/collaborations/${collaborationId}/respond`)
    .set(auth(musician.token))
    .send({ status: "accepted" });

  const musicianSchedule = await request(app)
    .post(`/api/collaborations/${collaborationId}/audition`)
    .set(auth(musician.token))
    .send({ scheduledAt: "2030-01-01T10:00:00.000Z" });
  const wrongBandSchedule = await request(app)
    .post(`/api/collaborations/${collaborationId}/audition`)
    .set(auth(otherBand.token))
    .send({ scheduledAt: "2030-01-01T10:00:00.000Z" });
  const scheduled = await request(app)
    .post(`/api/collaborations/${collaborationId}/audition`)
    .set(auth(band.token))
    .send({
      scheduledAt: "2030-01-01T10:00:00.000Z",
      location: "Studio A",
    });
  const duplicateSchedule = await request(app)
    .post(`/api/collaborations/${collaborationId}/audition`)
    .set(auth(band.token))
    .send({ scheduledAt: "2030-01-01T10:00:00.000Z" });
  const rescheduled = await request(app)
    .put(`/api/collaborations/${collaborationId}/audition`)
    .set(auth(band.token))
    .send({ scheduledAt: "2030-01-02T10:00:00.000Z" });
  const cancelled = await request(app)
    .patch(`/api/collaborations/${collaborationId}/audition/cancelled`)
    .set(auth(band.token));
  const rescheduleCancelled = await request(app)
    .put(`/api/collaborations/${collaborationId}/audition`)
    .set(auth(band.token))
    .send({ scheduledAt: "2030-01-03T10:00:00.000Z" });
  const scheduledAgain = await request(app)
    .post(`/api/collaborations/${collaborationId}/audition`)
    .set(auth(band.token))
    .send({ scheduledAt: "2030-01-03T10:00:00.000Z" });
  const invalidPastSchedule = await request(app)
    .put(`/api/collaborations/${collaborationId}/audition`)
    .set(auth(band.token))
    .send({ scheduledAt: "2020-01-01T10:00:00.000Z" });
  const completed = await request(app)
    .patch(`/api/collaborations/${collaborationId}/audition/completed`)
    .set(auth(band.token));
  const completedAgain = await request(app)
    .patch(`/api/collaborations/${collaborationId}/audition/cancelled`)
    .set(auth(band.token));

  assert.equal(beforeAccept.status, 409);
  assert.equal(musicianSchedule.status, 403);
  assert.equal(wrongBandSchedule.status, 403);
  assert.equal(scheduled.status, 201);
  assert.equal(duplicateSchedule.status, 409);
  assert.equal(rescheduled.body.collaboration.audition.scheduledAt, "2030-01-02T10:00:00.000Z");
  assert.equal(cancelled.body.collaboration.audition.status, "cancelled");
  assert.equal(completed.body.collaboration.audition.status, "completed");
  assert.equal(scheduledAgain.status, 201);
  assert.equal(invalidPastSchedule.status, 400);
  assert.equal(rescheduleCancelled.status, 409);
  assert.equal(completedAgain.status, 409);
});
