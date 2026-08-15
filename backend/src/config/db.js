const mongoose = require('mongoose');
const dns = require('dns');

// Fallback to Google DNS to bypass local Windows/ISP router DNS SRV lookup failures
try {
  dns.setServers(['8.8.8.8', '8.8.4.4']);
} catch (e) {
  // Ignore if custom DNS cannot be set
}

const connectDB = async () => {
  const uri = process.env.MONGODB_URI;
  if (!uri) {
    throw new Error('MONGODB_URI not defined');
  }
  await mongoose.connect(uri);
  console.log('MongoDB connected');
};

module.exports = connectDB;

