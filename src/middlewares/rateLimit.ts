import type { RequestHandler } from "express";
import { redis } from "../config/redis";
import type { TokenBucketConfig } from "../domain/rateLimiting";

const TOKEN_BUCKET_SCRIPT = `
  local key = KEYS[1]

  local capacity = tonumber(ARGV[1])
  local refill_rate = tonumber(ARGV[2])
  local now = tonumber(ARGV[3])
  local cost = tonumber(ARGV[4])

  local bucket = redis.call("HGETALL", key)

  local tokens = capacity
  local last_refill = now

  if #bucket > 0 then
    tokens = tonumber(bucket[2])
    last_refill = tonumber(bucket[4])
  end

  -- 1. Calculate elapsed time
  local elapsed = math.max(0, now - last_refill) / 1000

  -- 2. Refill tokens
  tokens = math.min(capacity, tokens + elapsed * refill_rate)

  -- 3. Check and consume tokens
  local allowed = 0
  local retry_after = 0

  if tokens >= cost then
    tokens = tokens - cost
    allowed = 1
  else
    retry_after = math.ceil((cost - tokens) / refill_rate)
  end

  -- 4. Persist bucket state
  redis.call(
    "HSET",
    key,
    "tokens", tokens,
    "last_refill", now
  )

  -- 5. Automatically remove inactive buckets
  local ttl = math.ceil(capacity / refill_rate) + 1
  redis.call("EXPIRE", key, ttl)

  return { allowed, math.floor(tokens), retry_after }
`;


export function tokenBucket({
  capacity,
  refillRate,
}: TokenBucketConfig): RequestHandler {
  return async (req, res, next) => {
    try {

      if (!redis.isOpen) {
        console.warn('Redis is not connected for rate_limit')
        next()
      }

      const clientId = req.ip;

      const key = `rate_limit:search:${clientId}`;

      const now = Date.now();

      const result = (await redis.eval(TOKEN_BUCKET_SCRIPT, {
        keys: [key],
        arguments: [String(capacity), String(refillRate), String(now), "1"],
      })) as number[];

      const [allowed, remaining, retryAfter] = result;

      res.setHeader("X-RateLimit-Limit", capacity);
      res.setHeader("X-RateLimit-Remaining", remaining ?? 0);

      if (allowed === 0) {
        res.setHeader("Retry-After", retryAfter ?? 0);

        res.status(429).json({
          error: "Too many requests",
          message: "Rate limit exceeded. Try again later.",
          retryAfter,
        });

        return;
      }

      next();
    } catch (error) {
      next(error);
    }
  };
}
