import mongoose from "mongoose";

let connectionPromise;

export async function connectDB() {
  if (mongoose.connection.readyState === 1) {
    return mongoose;
  }

  if (mongoose.connection.readyState === 2) {
    return mongoose.connection.asPromise();
  }

  const { MONGODB_URI } = process.env;

  if (!MONGODB_URI) {
    throw new Error("MONGODB_URI is not configured");
  }

  if (!connectionPromise) {
    connectionPromise = mongoose.connect(MONGODB_URI).then((connection) => {
      console.log("MongoDB connected");
      return connection;
    });
  }

  const pendingConnection = connectionPromise;
  try {
    return await pendingConnection;
  } finally {
    if (connectionPromise === pendingConnection) {
      connectionPromise = undefined;
    }
  }
}
