import { pool } from "./db";
import { defaultSearchQuery } from "./queries";

async function benchmarkQuery(
  query: string,
  params?: never[] | undefined,
  forceSeqScan = false,
) {
  const client = await pool.connect();

  try {
    if (forceSeqScan) {
      await client.query(`
        SET enable_indexscan = off;
        SET enable_bitmapscan = off;
        SET enable_indexonlyscan = off;
      `);
    }

    const start = performance.now();
    const res = await client.query(
      `EXPLAIN (ANALYZE, BUFFERS) ${query}`,
      params,
    );
    const durationMs = (performance.now() - start).toFixed(2);

    const plan = res.rows.map((row) => row["QUERY PLAN"]).join("\n");

    return {
      mode: forceSeqScan ? "SEQ_SCAN" : "DEFAULT_PLANNER",
      clientDurationMs: Number(durationMs),
      plan,
    };
  } finally {
    if (forceSeqScan) {
      await client.query("RESET ALL;");
    }
    client.release();
  }
}

async function run() {
  const params = ["mouse", 10] as never[];

  const indexResult = await benchmarkQuery(defaultSearchQuery, params, false);
  console.log(
    `=== defaultSearchQuery ${indexResult.mode} (${indexResult.clientDurationMs}ms) ===\n${indexResult.plan}\n`,
  );

  const seqResult = await benchmarkQuery(defaultSearchQuery, params, true);
  console.log(
    `=== defaultSearchQuery ${seqResult.mode} (${seqResult.clientDurationMs}ms) ===\n${seqResult.plan}`,
  );

  await pool.end();
}

run();
