import type { Request, Response } from "express";
import type { SearchService } from "../services/searchService";

export class SearchController {
  constructor(private searchService: SearchService) {}

  async getAllDocuments(req: Request, res: Response) {
    try {
      const userQuery = req.query.q as string;

      const documents = await this.searchService.searchDocuments(userQuery);

      return res.status(200).json({
        success: true,
        documents,
      });
    } catch (err) {
      console.error("Error in getAllDocuments:", err);
      return res.status(500).json({
        success: false,
        message: "Something went wrong while searching for documents",
      });
    }
  }
}
