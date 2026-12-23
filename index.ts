import express from "express";
import searchRoutes from "./src/routes/searchRoutes.ts";
import { connectRedis } from "./src/config/redis.ts";
import { cacheMiddleware } from "./src/middlewares/cache.ts";

async function bootstrap() {
  try {
    const app = express();
    const port = 3000;

    await connectRedis();

    app.use(express.json());
    app.get("/favicon.ico", (_req, res) => res.status(204).end())

    app.use(cacheMiddleware())
    app.use("/search", searchRoutes);

    app.listen(port, () => {
      console.log(`Server running on localhost://:${port}`);
    });

  } catch (error) {
    console.log('Error server: ', error)
  }
}


bootstrap()
