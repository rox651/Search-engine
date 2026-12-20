import { Router } from "express";
import { SearchRepository } from "../repositories/searchRepository";
import { SearchService } from "../services/searchService";
import { SearchController } from "../controller/searchController";

const searchRepository = new SearchRepository();
const searchService = new SearchService(searchRepository);
const searchController = new SearchController(searchService);

const router = Router();

router.get("/", searchController.getAllDocuments.bind(searchController));

export default router;
