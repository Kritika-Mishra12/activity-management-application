import mongoose from "mongoose";

let cached = globalThis.__mongooseConn;

export async function connectDb() {
  if (cached?.connection?.readyState === 1) {
    return cached;
  }
  const uri = process.env.MONGODB_URI;
  if (!uri) {
    throw new Error("MONGODB_URI is not set");
  }
  cached = await mongoose.connect(uri);
  globalThis.__mongooseConn = cached;
  return cached;
}
