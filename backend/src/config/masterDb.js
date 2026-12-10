/**
 * masterDb.js
 *
 * Connects to the central "master" MongoDB database (tenantos_master).
 * This database holds the registry of all tenants.
 * It is shared infrastructure – not tenant-specific data.
 *
 * We call connectMasterDb() once when the server starts.
 * All Mongoose models defined without a custom connection will
 * automatically use this default connection.
 */

const mongoose = require('mongoose');

const connectMasterDb = async () => {
  const uri = process.env.MASTER_DB_URI;
  const dbName = process.env.MASTER_DB_NAME;

  if (!uri || !dbName) {
    throw new Error(
      'MASTER_DB_URI and MASTER_DB_NAME must be set in your .env file'
    );
  }

  try {
    await mongoose.connect(uri, {
      dbName,               // tells Mongoose which database to use inside MongoDB
      maxPoolSize: 10,      // keep up to 10 connections open in the pool
    });

    console.log(`✅ Master DB connected → ${dbName}`);
  } catch (error) {
    console.error('❌ Master DB connection failed:', error.message);
    process.exit(1); // crash early so the problem is obvious
  }
};

module.exports = connectMasterDb;
