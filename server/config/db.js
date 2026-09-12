const mongoose = require('mongoose');

async function connectDB() {
  const uri = process.env.MONGODB_URI || 'mongodb://localhost:27017/kbgo_chatbot';
  await mongoose.connect(uri);
  console.log('MongoDB connected');

  const Conversation = require('../models/Conversation');
  await Conversation.collection.createIndex(
    { expiresAt: 1 },
    { expireAfterSeconds: 0 }
  );
}

module.exports = { connectDB };
