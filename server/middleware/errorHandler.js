class AppError extends Error {
  constructor(statusCode, message, details = null) {
    super(message);
    this.statusCode = statusCode;
    this.details = details;
  }
}

function notFoundHandler(req, res, next) {
  next(new AppError(404, `Route not found: ${req.method} ${req.originalUrl}`));
}

function errorHandler(err, req, res, next) {
  if (err instanceof AppError) {
    return res.status(err.statusCode).json({
      error: err.message,
      ...(err.details ? { details: err.details } : {}),
    });
  }

  if (err && err.code === 'SQLITE_CONSTRAINT_UNIQUE') {
    return res.status(409).json({ error: 'A record with that unique value already exists.' });
  }

  if (err && err.code === 'SQLITE_CONSTRAINT_FOREIGNKEY') {
    return res.status(409).json({
      error: 'Cannot complete operation because this record is referenced by other records.',
    });
  }

  if (err && err.code === 'SQLITE_CONSTRAINT_CHECK') {
    return res.status(400).json({ error: 'Invalid field value violates database constraint.' });
  }

  console.error('Unhandled server error:', err);
  return res.status(500).json({ error: 'Internal server error.' });
}

module.exports = {
  AppError,
  notFoundHandler,
  errorHandler,
};
