/**
 * server.js
 *
 * Entry point – the file you run with `npm run dev` or `npm start`.
 *
 * What it does:
 *   1. Loads environment variables from the .env file
 *   2. Connects to the master MongoDB database
 *   3. Starts the Express HTTP server
 *   4. Handles graceful shutdown (Ctrl+C) so DB connections close cleanly
 */

// Step 1 – Load .env BEFORE anything else reads process.env
require('dotenv').config();

const app = require('./app');
const connectMasterDb = require('./config/masterDb');
const { closeAllConnections } = require('./services/dbConnectionManager');

const PORT = process.env.PORT || 5000;

const startServer = async () => {
  // Step 2 – Connect to master DB first; if it fails, we stop here
  await connectMasterDb();

  // Step 3 – Start listening for HTTP requests
  const server = app.listen(PORT, () => {
    console.log(`🚀 TenantOS backend running on http://localhost:${PORT}`);
    console.log(`   Test:  http://abc.localhost:${PORT}/api/tenant/info`);
    console.log(`   Test:  http://xyz.localhost:${PORT}/api/tenant/info`);
  });

  // Step 4 – Graceful shutdown
  // When the process receives SIGINT (Ctrl+C) or SIGTERM (Docker/cloud stop),
  // close all connections before exiting so we don't leak resources.
  const shutdown = async (signal) => {
    console.log(`\n⚠️  ${signal} received – shutting down gracefully…`);
    server.close(async () => {
      await closeAllConnections();
      console.log('👋 Server stopped');
      process.exit(0);
    });
  };

  process.on('SIGINT', () => shutdown('SIGINT'));
  process.on('SIGTERM', () => shutdown('SIGTERM'));
};

startServer();
