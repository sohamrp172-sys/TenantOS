/**
 * dbConnectionManager.js
 *
 * Keeps one Mongoose connection (with its own small pool) per tenant DB.
 *
 *   getConnection('tenant_abc')  → connection to tenant_abc
 *
 * - The first request for a tenant opens the connection.
 * - Later requests reuse it, so open connections = number of active tenants,
 *   not number of HTTP requests.
 * - We cache the *promise* of the connection. If two requests arrive at the
 *   same moment for a new tenant, both wait for the same connection instead
 *   of opening two.
 *
 * SECURITY: dbName comes from the master DB tenant record, never from the
 * browser. As an extra guard we only accept names shaped like "tenant_xxx".
 */

const mongoose = require('mongoose');

const DB_NAME_PATTERN = /^tenant_[a-z0-9_]+$/;

// dbName → Promise<mongoose.Connection>
const connectionPool = new Map();

const openConnection = (dbName) => {
  const baseUri = process.env.MASTER_DB_URI;
  if (!baseUri) {
    throw new Error('MASTER_DB_URI is not set in environment variables');
  }
  return mongoose
    .createConnection(baseUri, {
      dbName,
      maxPoolSize: 5, // small pool per tenant
      serverSelectionTimeoutMS: 5000, // fail fast if MongoDB is down
    })
    .asPromise();
};

const getConnection = async (dbName) => {
  if (!dbName || !DB_NAME_PATTERN.test(dbName)) {
    throw new Error(`Invalid tenant database name "${dbName}"`);
  }

  const cached = connectionPool.get(dbName);
  if (cached) {
    const conn = await cached;
    if (conn.readyState === 1) return conn; // 1 = connected → reuse
    // Connection dropped: forget it and open a fresh one below.
    if (connectionPool.get(dbName) === cached) connectionPool.delete(dbName);
    conn.close().catch(() => {});
  }

  if (!connectionPool.has(dbName)) {
    connectionPool.set(dbName, openConnection(dbName));
  }
  const pending = connectionPool.get(dbName);

  try {
    const conn = await pending;
    return conn;
  } catch (error) {
    // Don't cache failures; the next request will try again.
    if (connectionPool.get(dbName) === pending) connectionPool.delete(dbName);
    throw error;
  }
};

const getActiveConnectionCount = () => connectionPool.size;

const closeAllConnections = async () => {
  const pending = [...connectionPool.values()];
  connectionPool.clear();
  const results = await Promise.allSettled(pending);
  await Promise.allSettled(
    results
      .filter((r) => r.status === 'fulfilled')
      .map((r) => r.value.close())
  );
};

module.exports = { getConnection, getActiveConnectionCount, closeAllConnections };
