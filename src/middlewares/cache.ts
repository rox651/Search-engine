import type { NextFunction, Request, Response } from "express";
import { redis } from "../config/redis";

const TTL = {
  SHORT: 60,         // 1 minute
  MEDIUM: 300,       // 5 minutes
  LONG: 3600,        // 1 hour
  DAY: 86400         // 24 hours
};

export const cacheMiddleware = (ttlSeconds: number = TTL.DAY) => {
  return async (req: Request, res: Response, next: NextFunction) => {
    if (req.method !== 'GET') return next()

    const key = req.originalUrl
    const cacheKey = `cache:${key}`

    try {

      if (!redis.isOpen) {
        console.warn('Redis is not connected')
        next()
      }


      const cached = await redis.get(cacheKey)

      if (cached) {
        console.log('On cached')
        res.set('Cache-Control', 'public, max-age=300')
        res.set('X-Cache', 'HIT')
        return res.json(JSON.parse(cached))
      }

      const originalJson = res.json.bind(res)

      res.json = (body) => {
        redis.setEx(cacheKey, ttlSeconds, JSON.stringify(body)).catch(() => {
          console.warn(`Set key ${cacheKey}, didn't work as expected`)
        })
        res.set('X-Cache', 'MISS')

        return originalJson(body)
      }

      next();
    } catch (error) {
      next();
    }
  }
}

