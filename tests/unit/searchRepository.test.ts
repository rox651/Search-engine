import { beforeEach, describe, expect, mock, test } from "bun:test";
import {
  defaultSearchQuery,
  fuzzySearchQuery,
} from "../../src/config/queries.ts";

const query = mock();

mock.module("../../src/config/db.ts", () => ({ pool: { query } }));
const { SearchRepository } =
  await import("../../src/repositories/searchRepository.ts");

const docs = (ids: number[], matchType: string) =>
  ids.map((id) => ({
    id,
    title: `doc ${id}`,
    content: "",
    url: "",
    created_at: new Date(0),
    rank: 0,
    matchType,
  }));

describe("SearchRepository.searchDocuments", () => {
  const repo = new SearchRepository();
  beforeEach(() => query.mockReset());

  test("returns [] for an empty or blank query without hitting the DB", async () => {
    expect(await repo.searchDocuments("")).toEqual([]);
    expect(await repo.searchDocuments("   ")).toEqual([]);
    expect(query).not.toHaveBeenCalled();
  });

  test("skips the fuzzy query when the exact search returns enough rows", async () => {
    const exact = docs([1, 2, 3, 4, 5], "exact");
    query.mockResolvedValueOnce({ rows: exact });

    expect(await repo.searchDocuments("postgres")).toEqual(exact);
    expect(query).toHaveBeenCalledTimes(1);
    expect(query).toHaveBeenCalledWith(defaultSearchQuery, ["postgres", 10]);
  });

  test("runs the fuzzy query excluding found ids and merges the rows", async () => {
    const exact = docs([1, 2], "exact");
    const fuzzy = docs([7, 8], "fuzzy");
    query
      .mockResolvedValueOnce({ rows: exact })
      .mockResolvedValueOnce({ rows: fuzzy });

    expect(await repo.searchDocuments("postgres")).toEqual([
      ...exact,
      ...fuzzy,
    ]);
    expect(query).toHaveBeenCalledTimes(2);
    expect(query).toHaveBeenLastCalledWith(fuzzySearchQuery, [
      "postgres",
      [1, 2],
      10,
    ]);
  });
});
