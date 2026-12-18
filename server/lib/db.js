// One shared MongoDB connection. On Vercel each serverless instance reuses it
// between requests instead of reconnecting every time.
import mongoose from 'mongoose';

const cache = globalThis.__mongoose ?? (globalThis.__mongoose = { conn: null, promise: null });

export async function connectDB(uri = process.env.MONGODB_URI) {
  if (cache.conn) return cache.conn;
  if (!uri) throw Object.assign(new Error('MONGODB_URI is not set. Add it to .env or your Vercel project settings.'), { status: 500 });
  cache.promise ??= mongoose.connect(uri, { serverSelectionTimeoutMS: 8000 }).catch((err) => {
    cache.promise = null;
    throw err;
  });
  cache.conn = await cache.promise;
  return cache.conn;
}
