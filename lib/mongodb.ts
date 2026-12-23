import { MongoClient, type Db } from "mongodb";

// Process-local MongoClient singleton for the Next.js runtime.
// Next.js and Express are separate processes, so each app owns its own
// client against the same Atlas database. The globalThis cache prevents
// duplicate clients during dev hot-reload; the rejected-promise reset
// prevents a permanently cached connection failure.

type MongoCache = {
    client: MongoClient;
    db: Db;
    connection: Promise<MongoClient> | null;
};

declare global {
    var __pizzaHubMongoCache: MongoCache | undefined;
}

function createCache(): MongoCache {
    const uri = process.env.MONGODB_URI?.trim();
    if (!uri) {
        throw new Error(
            "MONGODB_URI is not set. Configure the full MongoDB connection URI in the client environment."
        );
    }
    const databaseName = process.env.MONGODB_DATABASE?.trim() || "pizza-hub-db";
    // Fail fast on unreachable/stale connections instead of hanging up to
    // the driver's 30s default server-selection timeout: in serverless
    // page functions a slow cold connect otherwise outlives the stream
    // budget and surfaces as a crashed segment. Callers retry once.
    const client = new MongoClient(uri, {
        serverSelectionTimeoutMS: 5000,
        connectTimeoutMS: 5000,
        maxIdleTimeMS: 60000,
    });
    return { client, db: client.db(databaseName), connection: null };
}

function getCache(): MongoCache {
    if (!globalThis.__pizzaHubMongoCache) {
        globalThis.__pizzaHubMongoCache = createCache();
    }
    return globalThis.__pizzaHubMongoCache;
}

/** Synchronous access for the Better Auth MongoDB adapter (driver lazy-connects). */
export function getMongoClient(): MongoClient {
    return getCache().client;
}

export function getMongoDb(): Db {
    return getCache().db;
}

/** Explicitly establish (or reuse) the cached connection. Safe to call repeatedly/concurrently. */
export function connectToMongo(): Promise<MongoClient> {
    const cache = getCache();
    if (!cache.connection) {
        cache.connection = cache.client.connect().catch((err) => {
            // Reset so the next call retries instead of reusing a rejected promise.
            cache.connection = null;
            throw err;
        });
    }
    return cache.connection;
}
