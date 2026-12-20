import User from "../models/User.js";

function splitFilter(value) {
  return value
    .split(",")
    .map((entry) => entry.trim())
    .filter(Boolean);
}

function escapeRegex(value) {
  return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

export async function discoverMusicians(req, res, next) {
  try {
    const filter = { role: "musician" };

    if (req.query.skill) filter.skills = { $in: splitFilter(req.query.skill) };
    if (req.query.genre) filter.genres = { $in: splitFilter(req.query.genre) };
    if (req.query.availability) filter.availability = req.query.availability;
    if (req.query.location) {
      filter.location = { $regex: escapeRegex(req.query.location), $options: "i" };
    }

    const musicians = await User.find(filter)
      .select("name bio skills genres location experience availability portfolioLinks createdAt")
      .sort({ name: 1 })
      .limit(100);

    return res.json({ musicians });
  } catch (error) {
    return next(error);
  }
}

export async function getMusicianProfile(req, res, next) {
  try {
    const musician = await User.findOne({
      _id: req.params.id,
      role: "musician",
    }).select(
      "name bio skills genres location experience availability portfolioLinks createdAt",
    );

    if (!musician) {
      const error = new Error("Musician not found");
      error.status = 404;
      return next(error);
    }

    return res.json({ musician });
  } catch (error) {
    return next(error);
  }
}
