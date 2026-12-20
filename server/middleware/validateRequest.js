import { validationResult } from "express-validator";

export function validateRequest(req, _res, next) {
  const errors = validationResult(req);
  if (errors.isEmpty()) return next();

  const error = new Error("Request validation failed");
  error.status = 400;
  error.details = errors.array().map(({ path, msg }) => ({ field: path, message: msg }));
  next(error);
}
