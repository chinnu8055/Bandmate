import mongoose from "mongoose";

const auditionSchema = new mongoose.Schema(
  {
    status: {
      type: String,
      enum: ["scheduled", "cancelled", "completed"],
      default: "scheduled",
    },
    scheduledAt: { type: Date, required: true },
    location: { type: String, trim: true, maxlength: 300, default: "" },
    notes: { type: String, trim: true, maxlength: 2000, default: "" },
  },
  { _id: false },
);

const collaborationSchema = new mongoose.Schema(
  {
    type: {
      type: String,
      enum: ["application", "invitation"],
      required: true,
    },
    opening: { type: mongoose.Schema.Types.ObjectId, ref: "Opening" },
    band: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
      index: true,
    },
    musician: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
      index: true,
    },
    message: { type: String, trim: true, maxlength: 2000, default: "" },
    status: {
      type: String,
      enum: ["pending", "accepted", "rejected"],
      default: "pending",
      index: true,
    },
    audition: { type: auditionSchema, default: undefined },
  },
  { timestamps: true },
);

collaborationSchema.index(
  { opening: 1, musician: 1, type: 1 },
  {
    unique: true,
    partialFilterExpression: { type: "application" },
  },
);
collaborationSchema.index(
  { band: 1, musician: 1, type: 1 },
  {
    unique: true,
    partialFilterExpression: { type: "invitation" },
  },
);

const Collaboration = mongoose.model("Collaboration", collaborationSchema);

export default Collaboration;
