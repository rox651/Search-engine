import { Pool } from "pg";

const DB_URL = process.env.DATABASE_URL as string;

const hasSSL = DB_URL.includes("sslmode=require");

export const pool = new Pool({
  connectionString: DB_URL,
  ssl: hasSSL ? { rejectUnauthorized: false } : false,
});

pool.on("connect", () => {
  console.log("✅ Connected to PostgreSQL database");
});

pool.on("error", (err) => {
  console.error("❌ Unexpected error on idle PostgreSQL client", err);
  process.exit(-1);
});
