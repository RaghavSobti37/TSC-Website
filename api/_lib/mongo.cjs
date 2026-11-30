/**
 * One MongoDB client shared by every API module (newsletter, booking requests),
 * cached across warm serverless invocations. Env: NEWSLETTER_MONGODB_URI.
 */
const { MongoClient } = require('mongodb');

let clientPromise = null;

function isConfigured() {
  return Boolean((process.env.NEWSLETTER_MONGODB_URI || '').trim());
}

function getClient() {
  if (!clientPromise) {
    const client = new MongoClient(process.env.NEWSLETTER_MONGODB_URI.trim(), {
      maxPoolSize: 5,
      serverSelectionTimeoutMS: 8000,
      appName: 'tsc-website',
    });
    clientPromise = client.connect().catch((err) => {
      clientPromise = null;
      throw err;
    });
  }
  return clientPromise;
}

module.exports = { isConfigured, getClient };
