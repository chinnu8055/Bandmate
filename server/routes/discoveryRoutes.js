import { Router } from "express";
import {
  discoverMusicians,
  getMusicianProfile,
} from "../controllers/discoveryController.js";
import {
  discoveryValidation,
  musicianIdValidation,
} from "../middleware/domainValidation.js";
import { validateRequest } from "../middleware/validateRequest.js";

const router = Router();

router.get("/", discoveryValidation, validateRequest, discoverMusicians);
router.get("/:id", musicianIdValidation, validateRequest, getMusicianProfile);

export default router;
