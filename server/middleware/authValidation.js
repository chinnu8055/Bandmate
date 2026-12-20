import { body } from "express-validator";

export const registerValidation = [
  body("name").isString().trim().notEmpty().withMessage("Name is required").isLength({ max: 100 }),
  body("email").isEmail().withMessage("A valid email is required").normalizeEmail(),
  body("password")
    .isString()
    .bail()
    .isLength({ min: 8 })
    .withMessage("Password must be at least 8 characters")
    .bail()
    .custom((password) => Buffer.byteLength(password, "utf8") <= 72)
    .withMessage("Password must not exceed 72 UTF-8 bytes"),
  body("role").optional().isIn(["musician", "band"]).withMessage("Role must be musician or band"),
  body("bio").optional().isString().isLength({ max: 2000 }),
  body("skills").optional().isArray(),
  body("skills.*").optional().isString().trim().notEmpty(),
  body("genres").optional().isArray(),
  body("genres.*").optional().isString().trim().notEmpty(),
  body("location").optional().isString().isLength({ max: 200 }),
  body("experience").optional().isInt({ min: 0 }).toInt(),
  body("availability").optional().isIn(["available", "busy", "unavailable"]),
  body("portfolioLinks").optional().isArray(),
  body("portfolioLinks.*").optional().isURL({ require_protocol: true }),
];

export const loginValidation = [
  body("email").isEmail().withMessage("A valid email is required").normalizeEmail(),
  body("password").isString().notEmpty().withMessage("Password is required"),
];

export const profileUpdateValidation = [
  body().custom((value) => {
    if (!value || typeof value !== "object" || Array.isArray(value)) {
      throw new Error("Request body must be an object");
    }
    const allowed = new Set([
      "name",
      "bio",
      "skills",
      "genres",
      "location",
      "experience",
      "availability",
      "portfolioLinks",
    ]);
    const disallowed = Object.keys(value).filter((key) => !allowed.has(key));
    if (disallowed.length) {
      throw new Error(`Fields cannot be updated: ${disallowed.join(", ")}`);
    }
    return true;
  }),
  body("name").optional().isString().trim().notEmpty().isLength({ max: 100 }),
  body("bio").optional().isString().isLength({ max: 2000 }),
  body("skills").optional().isArray(),
  body("skills.*").optional().isString().trim().notEmpty(),
  body("genres").optional().isArray(),
  body("genres.*").optional().isString().trim().notEmpty(),
  body("location").optional().isString().isLength({ max: 200 }),
  body("experience").optional().isInt({ min: 0 }).toInt(),
  body("availability").optional().isIn(["available", "busy", "unavailable"]),
  body("portfolioLinks").optional().isArray(),
  body("portfolioLinks.*").optional().isURL({ require_protocol: true }),
];
