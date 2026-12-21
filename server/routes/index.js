import { Router } from "express";
import authRoutes from "./authRoutes.js";
import collaborationRoutes from "./collaborationRoutes.js";
import discoveryRoutes from "./discoveryRoutes.js";
import healthRoutes from "./healthRoutes.js";
import openingRoutes from "./openingRoutes.js";
import userRoutes from "./userRoutes.js";
import { connectDB } from "../config/db.js";
const router = Router();

router.use("/health", healthRoutes);
router.use(async (_req, _res, next) => {
  await connectDB();
  next();
});
router.use("/auth", authRoutes);
router.use("/users", userRoutes);
router.use("/musicians", discoveryRoutes);
router.use("/openings", openingRoutes);
router.use("/collaborations", collaborationRoutes);

export default router;
