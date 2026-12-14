// Vercel serverless entry: every /api/* request is rewritten here (see vercel.json)
// and handled by the same Express app that runs on the main server.
const { connectDB } = require('../server/config/db');

let app = null;

module.exports = async (req, res) => {
  try {
    await connectDB();
  } catch (err) {
    console.error('MongoDB connection failed:', err.message);
    res.statusCode = 503;
    res.setHeader('Content-Type', 'application/json');
    res.end(JSON.stringify({ error: 'Database tidak dapat dihubungi' }));
    return;
  }
  // Loaded after the database is up so the session store reuses that connection.
  if (!app) app = require('../server/app');
  return app(req, res);
};
