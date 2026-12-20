import mongoose from "mongoose";

const openingSchema = new mongoose.Schema(
  {
    band: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
      index: true,
    },
    title: { type: String, required: true, trim: true, maxlength: 120 },
    description: { type: String, required: true, trim: true, maxlength: 3000 },
    skills: { type: [String], default: [] },
    genres: { type: [String], default: [] },
    location: { type: String, required: true, trim: true, maxlength: 200 },
    status: {
      type: String,
      enum: ["open", "closed"],
      default: "open",
      index: true,
    },
  },
  { timestamps: true },
);

const Opening = mongoose.model("Opening", openingSchema);

export default Opening;
