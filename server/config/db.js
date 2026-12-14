const mongoose = require('mongoose');

// The connection promise is cached so serverless functions (Vercel) that are
// reused between requests share one connection instead of opening a new one
// on every invocation.
let connecting = null;

async function connectDB() {
  if (mongoose.connection.readyState === 1) return mongoose.connection;
  if (!connecting) {
    const uri = process.env.MONGODB_URI || 'mongodb://localhost:27017/kbgo_chatbot';
    connecting = (async () => {
      await mongoose.connect(uri, { serverSelectionTimeoutMS: 10000 });
      console.log('MongoDB connected');

      const Conversation = require('../models/Conversation');
      await Conversation.collection.createIndex(
        { expiresAt: 1 },
        { expireAfterSeconds: 0 }
      );
      return mongoose.connection;
    })().catch((err) => {
      connecting = null;
      throw err;
    });
  }
  return connecting;
}

module.exports = { connectDB };
