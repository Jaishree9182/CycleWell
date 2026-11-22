require('dotenv').config();
const app = require('./src/app');
const connectDB = require('./src/config/db');

const PORT = process.env.PORT || 5001;

async function startServer() {
  try {
    // Connect to database before starting the HTTP server
    await connectDB();

    const server = app.listen(PORT, () => {
      console.log(`CycleWell backend running on port ${PORT}`);
    });

    // Handle termination signals cleanly
    process.on('SIGTERM', () => {
      server.close(() => {
        console.log('Server terminated');
      });
    });
  } catch (error) {
    console.error(`Failed to start server: ${error.message}`);
    process.exit(1);
  }
}

startServer();
