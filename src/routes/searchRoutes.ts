import { Router } from "express";
import { SearchRepository } from "../repositories/searchRepository";
import { SearchService } from "../services/searchService";
import { SearchController } from "../controller/searchController";
import { tokenBucket } from "../middlewares/rateLimit";
import { DEFAULT_CAPACITY, DEFAULT_REFILL } from "../config/constants";

const searchRepository = new SearchRepository();
const searchService = new SearchService(searchRepository);
const searchController = new SearchController(searchService);

const router = Router();

router.get(
  "/",
  tokenBucket({ capacity: DEFAULT_CAPACITY, refillRate: DEFAULT_REFILL }),
  searchController.getAllDocuments.bind(searchController),
);

export default router;
