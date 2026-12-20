import { Router } from "express";
import {
  closeOpening,
  createOpening,
  getOpening,
  listOpenings,
  updateOpening,
} from "../controllers/openingController.js";
import { authenticate, requireRole } from "../middleware/authMiddleware.js";
import {
  createOpeningValidation,
  openingIdValidation,
  updateOpeningValidation,
} from "../middleware/domainValidation.js";
import { validateRequest } from "../middleware/validateRequest.js";

const router = Router();

router.get("/", listOpenings);
router.get("/:id", openingIdValidation, validateRequest, getOpening);
router.post(
  "/",
  authenticate,
  requireRole("band"),
  createOpeningValidation,
  validateRequest,
  createOpening,
);
router.put(
  "/:id",
  authenticate,
  requireRole("band"),
  [...openingIdValidation, ...updateOpeningValidation],
  validateRequest,
  updateOpening,
);
router.patch(
  "/:id/close",
  authenticate,
  requireRole("band"),
  openingIdValidation,
  validateRequest,
  closeOpening,
);

export default router;
