import type ISearchRepository from "../interfaces/ISearchRepository";

export class SearchService {
  constructor(private searchRepo: ISearchRepository) {}

  async searchDocuments(userQuery: string) {
    const documents = await this.searchRepo.searchDocuments(userQuery);
    if (!documents) throw new Error("Results not found");

    return documents;
  }
}
