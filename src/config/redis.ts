import { createClient } from "redis";

export const redis = createClient({
  url: process.env.REDIS_URL ?? "redis://localhost:6379",
});

redis.on("connect", () => console.log("Redis TCP connected"));
redis.on("close", () => console.warn("Redis socket closed"));
redis.on("end", () => console.warn("Redis connection ended"));
redis.on("error", (error) => console.error("Redis error:", error));

export async function connectRedis() {
  if (!redis.isOpen) {
    await redis.connect();
  }
}
