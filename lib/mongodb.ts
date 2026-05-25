import mongoose, { type ConnectOptions, type Mongoose } from "mongoose"

const MONGODB_URI = process.env.MONGODB_URI

if (!MONGODB_URI) {
  throw new Error("Missing MONGODB_URI environment variable")
}

interface MongooseCache {
  conn: Mongoose | null
  promise: Promise<Mongoose> | null
}

declare global {
  var mongooseCache: MongooseCache | undefined
}

const globalWithMongoose = globalThis as typeof globalThis & {
  mongooseCache?: MongooseCache
}

// Keep a single cache object across hot reloads in development.
const cached: MongooseCache = globalWithMongoose.mongooseCache ?? {
  conn: null,
  promise: null,
}

if (!globalWithMongoose.mongooseCache) {
  globalWithMongoose.mongooseCache = cached
}

export async function connectToDatabase(): Promise<Mongoose> {
  // Return an existing connection immediately when available.
  if (cached.conn) {
    return cached.conn
  }

  // Create the initial connection promise only once.
  if (!cached.promise) {
    const options: ConnectOptions = {
      bufferCommands: false,
    }

    cached.promise = mongoose.connect(MONGODB_URI, options)
  }

  try {
    cached.conn = await cached.promise
  } catch (error) {
    // Reset promise so future calls can retry after a failed connection.
    cached.promise = null
    throw error
  }

  return cached.conn
}

export default connectToDatabase
