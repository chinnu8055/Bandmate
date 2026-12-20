import Opening from "../models/Opening.js";

export async function listOpenings(req, res, next) {
  try {
    const filter = { status: "open" };
    if (req.query.skill) filter.skills = { $in: req.query.skill.split(",").map((value) => value.trim()) };
    if (req.query.genre) filter.genres = { $in: req.query.genre.split(",").map((value) => value.trim()) };
    if (req.query.location) {
      const location = req.query.location.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
      filter.location = { $regex: location, $options: "i" };
    }
    const openings = await Opening.find(filter)
      .populate("band", "name bio location")
      .sort({ createdAt: -1 })
      .limit(100);
    return res.json({ openings });
  } catch (error) {
    return next(error);
  }
}

export async function getOpening(req, res, next) {
  try {
    const opening = await Opening.findById(req.params.id).populate(
      "band",
      "name bio location",
    );
    if (!opening) {
      const error = new Error("Opening not found");
      error.status = 404;
      return next(error);
    }
    return res.json({ opening });
  } catch (error) {
    return next(error);
  }
}

export async function createOpening(req, res, next) {
  try {
    const opening = await Opening.create({ ...req.body, band: req.user.id });
    return res.status(201).json({ opening });
  } catch (error) {
    return next(error);
  }
}

export async function updateOpening(req, res, next) {
  try {
    const opening = await Opening.findById(req.params.id);
    if (!opening) {
      const error = new Error("Opening not found");
      error.status = 404;
      return next(error);
    }
    if (!opening.band.equals(req.user._id)) {
      const error = new Error("You do not own this opening");
      error.status = 403;
      return next(error);
    }
    if (opening.status !== "open") {
      const error = new Error("Closed openings cannot be edited");
      error.status = 409;
      return next(error);
    }
    Object.assign(opening, req.body);
    await opening.save();
    return res.json({ opening });
  } catch (error) {
    return next(error);
  }
}

export async function closeOpening(req, res, next) {
  try {
    const opening = await Opening.findById(req.params.id);
    if (!opening) {
      const error = new Error("Opening not found");
      error.status = 404;
      return next(error);
    }
    if (!opening.band.equals(req.user._id)) {
      const error = new Error("You do not own this opening");
      error.status = 403;
      return next(error);
    }
    if (opening.status !== "open") {
      const error = new Error("Opening is already closed");
      error.status = 409;
      return next(error);
    }
    opening.status = "closed";
    await opening.save();
    return res.json({ opening });
  } catch (error) {
    return next(error);
  }
}

