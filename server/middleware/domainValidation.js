import { body, param, query } from "express-validator";

const idParam = (name = "id") =>
  param(name).isMongoId().withMessage("A valid MongoDB id is required");

const stringArray = (field) => [
  body(field).optional().isArray(),
  body(`${field}.*`).optional().isString().trim().notEmpty(),
];

export const musicianIdValidation = [idParam()];

export const discoveryValidation = [
  query("skill").optional().isString().isLength({ max: 200 }),
  query("genre").optional().isString().isLength({ max: 200 }),
  query("location").optional().isString().isLength({ max: 200 }),
  query("availability").optional().isIn(["available", "busy", "unavailable"]),
];

export const openingIdValidation = [idParam()];

export const createOpeningValidation = [
  body().custom((value) => {
    const allowed = new Set(["title", "description", "skills", "genres", "location"]);
    if (!value || typeof value !== "object" || Array.isArray(value)) {
      throw new Error("Request body must be an object");
    }
    const disallowed = Object.keys(value).filter((key) => !allowed.has(key));
    if (disallowed.length) throw new Error(`Fields cannot be set: ${disallowed.join(", ")}`);
    return true;
  }),
  body("title").isString().trim().notEmpty().isLength({ max: 120 }),
  body("description").isString().trim().notEmpty().isLength({ max: 3000 }),
  ...stringArray("skills"),
  ...stringArray("genres"),
  body("location").isString().trim().notEmpty().isLength({ max: 200 }),
];

export const updateOpeningValidation = [
  body().custom((value) => {
    const allowed = new Set(["title", "description", "skills", "genres", "location"]);
    if (!value || typeof value !== "object" || Array.isArray(value)) {
      throw new Error("Request body must be an object");
    }
    const disallowed = Object.keys(value).filter((key) => !allowed.has(key));
    if (disallowed.length) throw new Error(`Fields cannot be updated: ${disallowed.join(", ")}`);
    return true;
  }),
  body("title").optional().isString().trim().notEmpty().isLength({ max: 120 }),
  body("description").optional().isString().trim().notEmpty().isLength({ max: 3000 }),
  ...stringArray("skills"),
  ...stringArray("genres"),
  body("location").optional().isString().trim().notEmpty().isLength({ max: 200 }),
];

export const applicationValidation = [
  idParam("id"),
  body("message").optional().isString().trim().isLength({ max: 2000 }),
];
