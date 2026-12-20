import { pool } from "../config/db";
import { defaultSearchQuery, fuzzySearchQuery } from "../config/queries";
import type { Document } from "../domain/document";
import type ISearchRepository from "../interfaces/ISearchRepository";

const MIN_RESULTS = 5;

export class SearchRepository implements ISearchRepository {
  async searchDocuments(
    userQuery: string,
    limit = 10,
  ): Promise<Document[] | null> {
    userQuery = userQuery.trim();

    if (!userQuery) return [];

    const defaultResult = await pool.query<Document>(defaultSearchQuery, [
      userQuery,
      limit,
    ]);
    let defaultResultRows = defaultResult.rows;
    const existingIds = defaultResultRows.map((r) => r.id);

    if (defaultResultRows.length < MIN_RESULTS) {
      const fuzzyResults = await pool.query<Document>(fuzzySearchQuery, [
        userQuery,
        existingIds,
        limit,
      ]);
      const fuzzyResultsRows = fuzzyResults.rows;

      defaultResultRows = [...defaultResultRows, ...fuzzyResultsRows];
    }

    return defaultResultRows;
  }
}
