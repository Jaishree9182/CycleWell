const express = require('express');
const cors = require('cors');

const app = express();

// Standard middlewares
app.use(cors({
  origin: process.env.CLIENT_URL || 'http://localhost:3000',
  credentials: true,
}));
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Health check endpoint
app.get('/api/health', (req, res) => {
  res.status(200).json({
    status: 'ok',
    service: 'cyclewell-backend',
    timestamp: new Date().toISOString(),
  });
});

module.exports = app;
