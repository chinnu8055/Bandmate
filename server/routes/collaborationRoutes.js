import { Router } from "express";
import {
  applyToOpening,
  changeAuditionStatus,
  createInvitation,
  listMyCollaborations,
  rescheduleAudition,
  respondToCollaboration,
  scheduleAudition,
} from "../controllers/collaborationController.js";
import { authenticate, requireRole } from "../middleware/authMiddleware.js";
import { body, param } from "express-validator";
import { validateRequest } from "../middleware/validateRequest.js";

const router = Router();
const validId = param("id").isMongoId().withMessage("A valid MongoDB id is required");
const auditionFields = [
  body("scheduledAt")
    .isISO8601()
    .toDate()
    .custom((date) => date.getTime() > Date.now())
    .withMessage("Audition must be scheduled for a future date"),
  body("location").optional().isString().trim().isLength({ max: 300 }),
  body("notes").optional().isString().trim().isLength({ max: 2000 }),
];

router.use(authenticate);
router.get("/me", listMyCollaborations);
router.post(
  "/invitations",
  requireRole("band"),
  body("musicianId").isMongoId(),
  body("message").optional().isString().trim().isLength({ max: 2000 }),
  validateRequest,
  createInvitation,
);
router.post(
  "/openings/:id/applications",
  requireRole("musician"),
  validId,
  body("message").optional().isString().trim().isLength({ max: 2000 }),
  validateRequest,
  applyToOpening,
);
router.patch(
  "/:id/respond",
  validId,
  body("status").isIn(["accepted", "rejected"]),
  validateRequest,
  respondToCollaboration,
);
router.post(
  "/:id/audition",
  requireRole("band"),
  validId,
  auditionFields,
  validateRequest,
  scheduleAudition,
);
router.put(
  "/:id/audition",
  requireRole("band"),
  validId,
  auditionFields,
  validateRequest,
  rescheduleAudition,
);
router.patch(
  "/:id/audition/:action",
  requireRole("band"),
  validId,
  param("action").isIn(["cancelled", "completed"]),
  validateRequest,
  changeAuditionStatus,
);

export default router;
