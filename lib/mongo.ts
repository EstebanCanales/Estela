import mongoose from "mongoose";

let cached = (global as any)._mongoose;
if (!cached) cached = (global as any)._mongoose = { conn: null, promise: null };

export async function mongoConnect() {
  if (cached.conn) return cached.conn;
  // Se revisa al conectar y no al importar, para que el build no dependa de la base
  const MONGODB_URI = process.env.MONGODB_URI;
  if (!MONGODB_URI) throw new Error("Falta MONGODB_URI en .env");
  if (!cached.promise) {
    cached.promise = mongoose.connect(MONGODB_URI, {
      dbName: "genio",
      bufferCommands: false,

    }).then((m) => m);
  }
  cached.conn = await cached.promise;
  return cached.conn;
}
