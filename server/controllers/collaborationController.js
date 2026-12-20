import Collaboration from "../models/Collaboration.js";
import Opening from "../models/Opening.js";
import User from "../models/User.js";

function httpError(status, message) {
  const error = new Error(message);
  error.status = status;
  return error;
}

export async function createInvitation(req, res, next) {
  try {
    const musician = await User.findOne({
      _id: req.body.musicianId,
      role: "musician",
    });
    if (!musician) throw httpError(404, "Musician not found");

    const existing = await Collaboration.findOne({
      type: "invitation",
      band: req.user.id,
      musician: musician.id,
    });
    if (existing) throw httpError(409, "An invitation already exists for this musician");

    const collaboration = await Collaboration.create({
      type: "invitation",
      band: req.user.id,
      musician: musician.id,
      message: req.body.message,
    });
    return res.status(201).json({ collaboration });
  } catch (error) {
    return next(error);
  }
}

export async function respondToCollaboration(req, res, next) {
  try {
    const collaboration = await Collaboration.findById(req.params.id);
    if (!collaboration) throw httpError(404, "Collaboration request not found");
    if (collaboration.status !== "pending") {
      throw httpError(409, "Only pending requests can be accepted or rejected");
    }

    const isRecipient =
      (collaboration.type === "application" &&
        collaboration.band.equals(req.user._id)) ||
      (collaboration.type === "invitation" &&
        collaboration.musician.equals(req.user._id));
    if (!isRecipient) {
      throw httpError(403, "Only the recipient can respond to this request");
    }

    collaboration.status = req.body.status;
    await collaboration.save();
    return res.json({ collaboration });
  } catch (error) {
    return next(error);
  }
}

export async function listMyCollaborations(req, res, next) {
  try {
    const filter =
      req.user.role === "band"
        ? { band: req.user.id }
        : { musician: req.user.id };
    const collaborations = await Collaboration.find(filter)
      .populate("band", "name location")
      .populate("musician", "name skills genres location")
      .populate("opening", "title location status")
      .sort({ createdAt: -1 });
    return res.json({ collaborations });
  } catch (error) {
    return next(error);
  }
}

async function getOwnedBandCollaboration(id, bandId) {
  const collaboration = await Collaboration.findById(id);
  if (!collaboration) throw httpError(404, "Collaboration not found");
  if (!collaboration.band.equals(bandId)) {
    throw httpError(403, "You do not own this collaboration");
  }
  if (collaboration.status !== "accepted") {
    throw httpError(409, "Auditions require an accepted collaboration");
  }
  return collaboration;
}

export async function scheduleAudition(req, res, next) {
  try {
    const collaboration = await getOwnedBandCollaboration(req.params.id, req.user.id);
    if (collaboration.audition?.status === "scheduled") {
      throw httpError(409, "An audition is already scheduled");
    }
    collaboration.audition = {
      ...req.body,
      status: "scheduled",
    };
    await collaboration.save();
    return res.status(201).json({ collaboration });
  } catch (error) {
    return next(error);
  }
}

export async function rescheduleAudition(req, res, next) {
  try {
    const collaboration = await getOwnedBandCollaboration(req.params.id, req.user.id);
    if (collaboration.audition?.status !== "scheduled") {
      throw httpError(409, "Only scheduled auditions can be rescheduled");
    }
    Object.assign(collaboration.audition, req.body);
    await collaboration.save();
    return res.json({ collaboration });
  } catch (error) {
    return next(error);
  }
}

export async function changeAuditionStatus(req, res, next) {
  try {
    const collaboration = await getOwnedBandCollaboration(req.params.id, req.user.id);
    if (collaboration.audition?.status !== "scheduled") {
      throw httpError(409, "Only scheduled auditions can be changed");
    }
    collaboration.audition.status = req.params.action;
    await collaboration.save();
    return res.json({ collaboration });
  } catch (error) {
    return next(error);
  }
}

export async function applyToOpening(req, res, next) {
  try {
    const opening = await Opening.findById(req.params.id);
    if (!opening || opening.status !== "open") {
      throw httpError(404, "Open position not found");
    }
    const existing = await Collaboration.findOne({
      type: "application",
      opening: opening.id,
      musician: req.user.id,
    });
    if (existing) throw httpError(409, "You have already applied to this opening");

    const collaboration = await Collaboration.create({
      type: "application",
      opening: opening.id,
      band: opening.band,
      musician: req.user.id,
      message: req.body.message,
    });
    return res.status(201).json({ collaboration });
  } catch (error) {
    return next(error);
  }
}
