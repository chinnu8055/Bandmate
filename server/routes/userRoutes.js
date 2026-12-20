import { Router } from "express";
import {
  getCurrentUser,
  updateCurrentUser,
} from "../controllers/userController.js";
import { authenticate } from "../middleware/authMiddleware.js";
import { validateRequest } from "../middleware/validateRequest.js";
import { profileUpdateValidation } from "../middleware/authValidation.js";

const router = Router();

router.use(authenticate);
router.get("/me", getCurrentUser);
router.put("/me", profileUpdateValidation, validateRequest, updateCurrentUser);

export default router;
