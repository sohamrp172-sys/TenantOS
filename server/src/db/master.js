const mongoose = require('mongoose');

module.exports = mongoose.createConnection(process.env.MONGO_URI, {
  dbName: 'tenantos_master',
  maxPoolSize: 20,
  runtimeAdapters: { os: require('os') }, // fixes the MongoDB driver error in Jest
});