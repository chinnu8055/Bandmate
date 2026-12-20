export function notFoundHandler(req, _res, next) {
  const error = new Error(`Not found: ${req.method} ${req.originalUrl}`);
  error.status = 404;
  next(error);
}

export function errorHandler(error, _req, res, _next) {
  console.error(error.stack);
  const status =
    error.code === 11000 ? 409 : error.status || error.statusCode || 500;
  
  if (error.retryAfter) res.set("Retry-After", String(error.retryAfter));

  res.status(status).json({
    status: "error",
    message: status === 500
      ? "Internal server error"
      : error.code === 11000 && error.keyPattern?.email
        ? "Unable to create an account with those details"
        : error.code === 11000
          ? "A duplicate request already exists"
        : error.message,
    ...(error.details ? { details: error.details } : {}),
  });
}
