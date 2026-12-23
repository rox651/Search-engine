import { afterAll, beforeAll, describe, expect, test } from "bun:test";
import type { Server } from "node:http";
import type { AddressInfo } from "node:net";
import express from "express";
import { pool } from "../../src/config/db";
import type { Document } from "../../src/domain/document";
import searchRoutes from "../../src/routes/searchRoutes";

let server: Server;

beforeAll(async () => {
  pool.options.max = 1;
  pool.options.idleTimeoutMillis = 0;

  await pool.query(
    "CREATE TEMP TABLE documents (LIKE public.documents INCLUDING ALL)",
  );
  await pool.query(`
    INSERT INTO pg_temp.documents (title, content, url) VALUES
      ('test postgresql guide', 'an open source relational database', 'https://test.local/pg'),
      ('test caching guide', 'keeps frequently used data close', 'https://test.local/cache'),
      ('test wi-fi guide', 'connects devices without cables', 'https://test.local/wifi')
  `);

  const app = express().use("/search", searchRoutes);
  await new Promise<void>((resolve) => {
    server = app.listen(0, () => resolve());
  });
});

afterAll(async () => {
  server?.close();
  await pool.end();
});

const search = async (q: string) => {
  const { port } = server.address() as AddressInfo;
  const res = await fetch(
    `http://localhost:${port}/search?q=${encodeURIComponent(q)}`,
  );
  const body = (await res.json()) as {
    success: boolean;
    documents: Document[];
  };
  return { status: res.status, body };
};

describe("GET /search", () => {
  test("returns only the exact match from the test table", async () => {
    const { status, body } = await search("postgresql");

    expect(status).toBe(200);
    expect(body.success).toBe(true);
    expect(body.documents).toHaveLength(1);
    expect(body.documents[0]).toMatchObject({
      title: "test postgresql guide",
      matchType: "exact",
    });
  });

  test("falls back to a fuzzy match for a typo", async () => {
    const { status, body } = await search("postgrsql");

    expect(status).toBe(200);
    expect(body.documents).toHaveLength(1);
    expect(body.documents[0]).toMatchObject({
      title: "test postgresql guide",
      matchType: "fuzzy",
    });
  });

  test.each(["wi-fi", "wi fi"])(
    "finds a hyphenated word with %p",
    async (q) => {
      const { status, body } = await search(q);

      expect(status).toBe(200);
      expect(body.documents).toHaveLength(1);
      expect(body.documents[0]).toMatchObject({
        title: "test wi-fi guide",
        matchType: "exact",
      });
    },
  );

  test("returns an empty list for a blank query", async () => {
    const { status, body } = await search("");

    expect(status).toBe(200);
    expect(body).toEqual({ success: true, documents: [] });
  });
});
