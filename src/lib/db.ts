import { neon } from '@neondatabase/serverless';

// Defer database client creation until a real DATABASE_URL exists.
// This lets the app compile without requiring the full connection string during environment-agnostic build checks.
const databaseUrl = process.env.DATABASE_URL;
export const sql = databaseUrl ? neon(databaseUrl) : (null as any);
