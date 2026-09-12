function errorHandler(err, req, res, next) {
  console.error(err.stack);
  res.status(err.status || 500).json({
    error: process.env.NODE_ENV === 'production'
      ? 'Terjadi kesalahan pada server'
      : err.message
  });
}

module.exports = errorHandler;
