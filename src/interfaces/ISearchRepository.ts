import type { Document } from "../domain/document";

export default interface ISearchRepository {
  searchDocuments(
    userQuery: string,
    limit?: number,
  ): Promise<Document[] | null>;
}
