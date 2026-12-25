import express from "express";
import searchRoutes from "./src/routes/searchRoutes.ts";
import { connectRedis } from "./src/config/redis.ts";
import { cacheMiddleware } from "./src/middlewares/cache.ts";
import { BASE_URL, PORT } from "./src/config/constants.ts";

async function bootstrap() {
  try {
    const app = express();

    await connectRedis();

    app.use(express.json());
    app.get("/favicon.ico", (_req, res) => res.status(204).end());

    app.use(cacheMiddleware());
    app.use("/search", searchRoutes);

    app.listen(PORT, () => {
      console.log(`Server running on ${BASE_URL}`);
    });
  } catch (error) {
    console.log("Error server: ", error);
  }
}

bootstrap();
