module.exports = (err, req, res, next) => {
  // Default error structure
  const statusCode = err.statusCode || 500;
  const code = err.code || 'internal_error';
  const message = err.message || 'An unexpected error occurred';

  // In production we never expose stack traces
  const response = { code, message };
  // In development you may log the full error
  if (process.env.NODE_ENV !== 'production') {
    console.error(err);
  }
  res.status(statusCode).json(response);
};
