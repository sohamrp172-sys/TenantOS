/**
 * dbConnectionManager.js
 *
 * Manages per-tenant MongoDB connections.
 *
 * WHY this exists:
 *   Each tenant has its own database (tenant_abc, tenant_xyz …).
 *   We cannot use the default Mongoose connection for tenant data because
 *   that is already used by the master database.
 *   We need a SEPARATE connection object for each tenant database.
 *
 * HOW it works:
 *   - We keep a Map: { dbName → mongoose.Connection }
 *   - When a request comes in for tenant "abc":
 *       1. Check the Map for an existing live connection to "tenant_abc"
 *       2. If found → return it immediately (reuse, no cost)
 *       3. If not found → create a new connection, store it, return it
 *   - This means the number of open DB connections = number of active tenants,
 *     not number of HTTP requests.
 *
 * SECURITY NOTE:
 *   The dbName comes from the master database record, NOT from the browser.
 *   The browser only sends a subdomain; the backend maps it to a dbName.
 */

const mongoose = require('mongoose');

// Map of  dbName (string) → mongoose.Connection
const connectionPool = new Map();

/**
 * Returns an existing connection or creates a new one for the given dbName.
 *
 * @param {string} dbName  e.g. "tenant_abc"
 * @returns {mongoose.Connection}
 */
const getConnection = async (dbName) => {
  if (!dbName) {
    throw new Error('dbName is required to get a tenant connection');
  }

  // Return cached connection if it is still alive
  if (connectionPool.has(dbName)) {
    const existing = connectionPool.get(dbName);

    // Mongoose connection states: 0=disconnected, 1=connected, 2=connecting, 3=disconnecting
    if (existing.readyState === 1) {
      return existing; // already connected – reuse it
    }

    // If the connection dropped, remove it and create a fresh one
    connectionPool.delete(dbName);
  }

  // Build the URI – same host as the master DB, different database name
  const baseUri = process.env.MASTER_DB_URI;
  if (!baseUri) {
    throw new Error('MASTER_DB_URI is not set in environment variables');
  }

  // mongoose.createConnection opens a NEW connection separate from the default one
  const connection = await mongoose.createConnection(baseUri, {
    dbName,
    maxPoolSize: 5, // per-tenant pool is smaller than the master pool
  }).asPromise(); // .asPromise() waits until the connection is ready

  // Cache it for reuse
  connectionPool.set(dbName, connection);

  console.log(`🔌 New DB connection created → ${dbName}`);

  return connection;
};

/**
 * Returns how many tenant connections are currently open.
 * Useful for monitoring and tests.
 */
const getActiveConnectionCount = () => connectionPool.size;

/**
 * Closes all tenant connections.
 * Called during graceful server shutdown and in tests.
 */
const closeAllConnections = async () => {
  const closes = [...connectionPool.values()].map((conn) => conn.close());
  await Promise.all(closes);
  connectionPool.clear();
  console.log('🔒 All tenant DB connections closed');
};

module.exports = { getConnection, getActiveConnectionCount, closeAllConnections };
