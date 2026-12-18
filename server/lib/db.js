// One shared MongoDB connection. On Vercel each serverless instance reuses it
// between requests instead of reconnecting every time.
import mongoose from 'mongoose';

const cache = globalThis.__mongoose ?? (globalThis.__mongoose = { conn: null, promise: null });

// MONGODB_URI is the usual name (it is what the MongoDB Atlas integration on Vercel sets);
// a few other common names are accepted too.
export const databaseUri = () =>
  process.env.MONGODB_URI || process.env.MONGO_URL || process.env.MONGODB_URL || process.env.DATABASE_URL || '';

export async function connectDB(uri = databaseUri()) {
  if (cache.conn) return cache.conn;
  if (!uri) throw Object.assign(new Error('MONGODB_URI is not set. Add it in your Vercel project settings.'), { status: 500 });
  cache.promise ??= mongoose.connect(uri, { serverSelectionTimeoutMS: 8000 }).catch((err) => {
    cache.promise = null;
    throw err;
  });
  cache.conn = await cache.promise;
  return cache.conn;
}
