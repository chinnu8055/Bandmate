import bcrypt from "bcryptjs";
import mongoose from "mongoose";

const userSchema = new mongoose.Schema(
  {
    role: {
      type: String,
      enum: ["musician", "band"],
      required: true,
      default: "musician",
    },
    name: { type: String, required: true, trim: true, maxlength: 100 },
    email: {
      type: String,
      required: true,
      unique: true,
      lowercase: true,
      trim: true,
      maxlength: 254,
    },
    password: { type: String, required: true, minlength: 8, select: false },
    bio: { type: String, trim: true, maxlength: 2000, default: "" },
    skills: { type: [String], default: [] },
    genres: { type: [String], default: [] },
    location: { type: String, trim: true, maxlength: 200, default: "" },
    experience: { type: Number, min: 0, default: 0 },
    availability: {
      type: String,
      enum: ["available", "busy", "unavailable"],
      default: "available",
    },
    portfolioLinks: {
      type: [{ type: String, trim: true }],
      default: [],
    },
  },
  { timestamps: true },
);

userSchema.pre("save", async function hashPassword() {
  if (!this.isModified("password")) return;
  this.password = await bcrypt.hash(this.password, 12);
});

userSchema.methods.comparePassword = function comparePassword(candidate) {
  return bcrypt.compare(candidate, this.password);
};

userSchema.set("toJSON", {
  transform(_document, result) {
    delete result.password;
    delete result.__v;
    return result;
  },
});

const User = mongoose.model("User", userSchema);

export default User;
