const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const session = require('express-session');
const MongoStore = require('connect-mongo');
const cookieParser = require('cookie-parser');
const path = require('path');
const mongoose = require('mongoose');
const { connectDB } = require('./config/db');

const chatRoutes = require('./routes/chat.routes');
const caseRoutes = require('./routes/case.routes');
const adminRoutes = require('./routes/admin.routes');
const authRoutes = require('./routes/auth.routes');
const siteRoutes = require('./routes/site.routes');
const errorHandler = require('./middleware/errorHandler');

const app = express();

// Berjalan di belakang Caddy sebagai reverse proxy, wajib agar
// express-rate-limit dan cookie secure membaca IP/protokol asli dengan benar.
app.set('trust proxy', 1);

app.use(helmet({
  contentSecurityPolicy: {
    directives: {
      defaultSrc: ["'self'"],
      scriptSrc: ["'self'"],
      styleSrc: ["'self'", "'unsafe-inline'", 'https://fonts.googleapis.com'],
      fontSrc: ["'self'", 'https://fonts.gstatic.com'],
      imgSrc: ["'self'", 'data:'],
    }
  }
}));

// CLIENT_ORIGIN may list several origins separated by commas, e.g. the main
// domain plus the Vercel backup domain.
const allowedOrigins = (process.env.CLIENT_ORIGIN || 'http://localhost:5173')
  .split(',').map((o) => o.trim()).filter(Boolean);

app.use(cors({
  origin: allowedOrigins.length === 1 ? allowedOrigins[0] : allowedOrigins,
  credentials: true,
  methods: ['GET', 'POST', 'DELETE', 'PATCH'],
}));

app.use(express.json({ limit: '10kb' }));
app.use(cookieParser());

app.use(session({
  secret: process.env.SESSION_SECRET || 'dev-secret-change-me',
  resave: false,
  saveUninitialized: false,
  // Reuse the mongoose connection instead of opening a second one, which keeps
  // the connection count low on serverless hosts such as Vercel.
  store: MongoStore.create({
    clientPromise: connectDB().then(() => mongoose.connection.getClient()),
    ttl: parseInt(process.env.SESSION_TTL || '86400', 10),
  }),
  cookie: {
    secure: process.env.NODE_ENV === 'production',
    httpOnly: true,
    sameSite: 'strict',
    maxAge: parseInt(process.env.SESSION_TTL || '86400', 10) * 1000,
  }
}));

app.use('/api/auth', authRoutes);
app.use('/api/chat', chatRoutes);
app.use('/api/cases', caseRoutes);
app.use('/api/admin', adminRoutes);
app.use('/api/site-config', siteRoutes);

if (process.env.NODE_ENV === 'production') {
  app.use(express.static(path.join(__dirname, '../client/dist')));
  app.get('*', (req, res) => {
    res.sendFile(path.join(__dirname, '../client/dist/index.html'));
  });
}

app.use(errorHandler);

module.exports = app;
