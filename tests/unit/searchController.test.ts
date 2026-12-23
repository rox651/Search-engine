import { afterEach, describe, expect, mock, spyOn, test } from "bun:test";
import type { Request, Response } from "express";
import { SearchController } from "../../src/controller/searchController.ts";
import type { SearchService } from "../../src/services/searchService.ts";

const makeRes = () => {
  const res = { status: mock(), json: mock() };
  res.status.mockReturnValue(res);
  res.json.mockReturnValue(res);
  return res;
};

const setup = (searchDocuments: ReturnType<typeof mock>) => {
  const controller = new SearchController({
    searchDocuments,
  } as unknown as SearchService);
  const req = { query: { q: "postgres" } } as unknown as Request;
  const res = makeRes();
  return {
    run: () => controller.getAllDocuments(req, res as unknown as Response),
    res,
  };
};

describe("SearchController.getAllDocuments", () => {
  afterEach(() => mock.restore());

  test("calls the service once with the query string", async () => {
    const searchDocuments = mock(async () => []);
    await setup(searchDocuments).run();

    expect(searchDocuments).toHaveBeenCalledTimes(1);
    expect(searchDocuments).toHaveBeenCalledWith("postgres");
  });

  test("returns 200 with the documents", async () => {
    const documents = [{ id: 1, title: "introduction to postgresql" }];
    const { run, res } = setup(mock(async () => documents));
    await run();

    expect(res.status).toHaveBeenCalledWith(200);
    expect(res.json).toHaveBeenCalledWith({ success: true, documents });
  });

  test("returns 500 when the service throws", async () => {
    spyOn(console, "error").mockImplementation(() => {});
    const { run, res } = setup(
      mock(async () => {
        throw new Error("boom");
      }),
    );
    await run();

    expect(res.status).toHaveBeenCalledWith(500);
    expect(res.json).toHaveBeenCalledWith({
      success: false,
      message: "Something went wrong while searching for documents",
    });
  });
});
