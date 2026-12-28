require('dotenv').config(); // reads your .env file

if (!process.env.MONGO_URI) {
  console.log('MONGO_URI is missing. Check your .env file.');
  process.exit(1);
}

const master = require('./src/db/master');

master.asPromise()
  .then(() => {
    console.log('Connected to', master.name);
    return master.close();
  })
  .catch((err) => {
    console.log('Failed:', err.message);
    process.exit(1);
  });