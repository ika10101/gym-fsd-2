// One shared MongoDB connection. On Vercel each serverless instance reuses it
// between requests instead of reconnecting every time.
import mongoose from 'mongoose';

const cache = globalThis.__mongoose ?? (globalThis.__mongoose = { conn: null, promise: null });

// MONGODB_URI is the usual name, but the MongoDB Atlas integration on Vercel can add a
// prefix (e.g. STORAGE_MONGODB_URI), so any variable holding a mongodb:// link is accepted.
export function databaseUri() {
  const named = process.env.MONGODB_URI || process.env.MONGO_URL || process.env.MONGODB_URL || process.env.DATABASE_URL;
  if (named) return named;
  const found = Object.entries(process.env)
    .filter(([, v]) => /^mongodb(\+srv)?:\/\//.test(v ?? ''))
    .sort(([a], [b]) => Number(!/MONGO/i.test(a)) - Number(!/MONGO/i.test(b)));
  return found[0]?.[1] ?? '';
}

export async function connectDB(uri = databaseUri()) {
  if (cache.conn) return cache.conn;
  if (!uri) throw Object.assign(new Error('No MongoDB connection string found. Connect MongoDB Atlas in Vercel (Storage tab), then redeploy.'), { status: 500 });
  cache.promise ??= mongoose.connect(uri, { serverSelectionTimeoutMS: 8000 }).catch((err) => {
    cache.promise = null;
    throw err;
  });
  cache.conn = await cache.promise;
  return cache.conn;
}
