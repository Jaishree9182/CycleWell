const express = require('express');
const cors = require('cors');
const authRoutes = require('./routes/auth.routes');
const cycleRoutes = require('./routes/cycle.routes');
const logRoutes = require('./routes/log.routes');
const scoreRoutes = require('./routes/score.routes');
const conditionRoutes = require('./routes/conditions.routes');
const guidanceRoutes = require('./routes/guidance.routes');
const reminderRoutes = require('./routes/reminder.routes');
const reportRoutes = require('./routes/report.routes');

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

// Route registration
app.use('/api/auth', authRoutes);
app.use('/api/cycles', cycleRoutes);
app.use('/api/logs', logRoutes);
app.use('/api/score', scoreRoutes);
app.use('/api/conditions', conditionRoutes);
app.use('/api/guidance', guidanceRoutes);
app.use('/api/reminders', reminderRoutes);
app.use('/api/reports', reportRoutes);

module.exports = app;
