CREATE EXTENSION IF NOT EXISTS pg_trgm;

CREATE DATABASE search_engine_db;

CREATE TABLE documents (
  id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  title varchar(255) NOT NULL, 
  content text NOT NULL UNIQUE, 
  url text NOT NULL,
  search_vector tsvector generated always as (
    setweight(to_tsvector('simple', coalesce(title, '')), 'A') ||
    setweight(to_tsvector('simple', coalesce(content, '')), 'B')
  ) stored, -- STORED is a column whose value is automatically computed from other columns in the same row whenever the data is inserted or updated and it is written to the disk (read-heavy)
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX document_index on documents using GIN (search_vector); -- read-heavy also GIN instead of GIST
CREATE INDEX document_index_title_trgm on documents using GIN (title gin_trgm_ops); -- 



-- SELECT * FROM documents where to_tsvector(title) @@ to_tsquery('cache')

-- NOT TO DO, since we can create a column to manage this instead of creating it on each sql query
-- SELECT * FROM documents where to_tsvector(title || ' ' || content) @@ to_tsquery('cache')


-- to_tsquery	Explicit boolean/prefix queries from trusted code
-- plainto_tsquery	Simple "all words must appear" inputs
-- phraseto_tsquery	Exact or near-adjacent word sequences
-- websearch_to_tsquery	Search bars facing end users


-- SELECT * FROM documents where to_tsvector(title) @@ websearch_to_tsquery('cache')
--


-- this the version without trigram
--
-- SELECT id, title, content, url, created_at, ts_rank(
--   search_vector,
--   websearch_to_tsquery('cache')
--   ) as rank FROM documents
-- WHERE
--   search_vector @@ websearch_to_tsquery('cache')
-- ORDER BY rank DESC;
--



-- this is the final version and with trigram - we are using a subquery to avoid repeating so many times the same 
-- colums for rank and trgm_similitude and get them as "columns" in the final SELECT
--
-- WITH hits AS (
--   SELECT id, title, content, url, created_at,
--     ts_rank(search_vector, websearch_to_tsquery('cache')) AS rank,
--     similarity('cache', title) AS trgm_similitude
--   FROM documents
--   WHERE search_vector @@ websearch_to_tsquery('cache')
--      OR 'cache' <% title -- <% is the "word similarity" operator
-- )
-- SELECT *
-- FROM hits
-- ORDER BY rank + trgm_similitude DESC
-- LIMIT 10;

      SELECT id, title, content, url, created_at,
      ts_rank(search_vector, plainto_tsquery('english', $1)) as rank,
      'exact' AS "matchType"
        FROM documents
        WHERE search_vector @@ (
            regexp_replace(
              plainto_tsquery('english',$1)::text,
              '(''[^'']+'')',
              '\\1:*',
              'g'
            )::tsquery
          )
        ORDER BY rank DESC
        LIMIT $2;

        SELECT id, title, content, url, created_at,
            word_similarity($1, title) AS rank,
            'fuzzy' AS "matchType"
        FROM documents
          WHERE 
             $1 <% title AND NOT (id = ANY($2::int[])) 
        ORDER BY rank DESC
        LIMIT $3;





