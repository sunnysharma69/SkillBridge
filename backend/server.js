import express from 'express';
import cors from 'cors';
import mongoose from 'mongoose';
import dotenv from 'dotenv';
import router from './routes.js';

dotenv.config();

const app = express();
const PORT = process.env.PORT || 5000;
const MONGO_URI = process.env.MONGO_URI || 'mongodb://127.0.0.1:27017/skillbridge';

app.use(cors());
app.use(express.json());

// Routes
app.use('/api', router);

// Health check endpoint
app.get('/health', (req, res) => {
  res.json({ status: 'OK', database: mongoose.connection.readyState === 1 ? 'Connected' : 'Disconnected' });
});

// Start server
const startServer = async () => {
  try {
    console.log('Connecting to MongoDB...');
    await mongoose.connect(MONGO_URI, {
      serverSelectionTimeoutMS: 3000 // Timeout fast so we can warn the user or run fallback
    });
    console.log('MongoDB connection established successfully.');
  } catch (error) {
    console.warn('\n=========================================');
    console.warn('WARNING: Could not connect to MongoDB database.');
    console.warn(`Attempted URL: ${MONGO_URI}`);
    console.warn('Make sure MongoDB is installed and running locally.');
    console.warn('The backend server will still start, but database operations may fail.');
    console.warn('=========================================\n');
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Express server running on http://localhost:${PORT}`);
  });
};

startServer();
