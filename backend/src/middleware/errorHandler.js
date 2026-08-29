module.exports = (err, req, res, next) => {
  const statusCode = err.statusCode || 500;
  const code = err.code || 'internal_error';
  const message = err.message || 'An unexpected error occurred';

  const response = { code, message };
  if (process.env.NODE_ENV !== 'production') {
    console.error(err);
  }
  res.status(statusCode).json(response);
};
