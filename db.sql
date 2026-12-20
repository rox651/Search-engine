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

insert into documents (title, content, url)
values
(
    'introduction to postgresql',
    'postgresql is an open source relational database management system. it supports sql, transactions, indexing, foreign keys, and advanced data types. postgresql is widely used in modern backend applications.',
    'https://example.com/postgresql-introduction'
),
(
    'understanding database indexes',
    'database indexes improve query performance by allowing the database to find rows without scanning the entire table. postgresql supports several index types including b-tree, hash, gin, and gist.',
    'https://example.com/database-indexes'
),
(
    'node.js event loop',
    'the node.js event loop allows javascript to perform non-blocking i/o operations. it handles asynchronous callbacks, timers, promises, and other scheduled tasks.',
    'https://example.com/nodejs-event-loop'
),
(
    'rest api design principles',
    'rest apis use http methods such as get, post, put, patch, and delete to interact with resources. good api design includes consistent naming conventions, proper status codes, validation, and error handling.',
    'https://example.com/rest-api-design'
),
(
    'understanding acid transactions',
    'acid stands for atomicity, consistency, isolation, and durability. these properties ensure reliable database transactions even when errors or concurrent operations occur.',
    'https://example.com/acid-transactions'
),
(
    'database normalization',
    'database normalization organizes relational data to reduce redundancy and improve data integrity. common normal forms include first normal form, second normal form, and third normal form.',
    'https://example.com/database-normalization'
),
(
    'introduction to typescript',
    'typescript is a strongly typed programming language built on javascript. it provides static type checking, interfaces, generics, utility types, and better tooling for large applications.',
    'https://example.com/typescript-introduction'
),
(
    'docker for backend developers',
    'docker allows developers to package applications and their dependencies into containers. containers provide consistent environments across development, testing, and production.',
    'https://example.com/docker-backend'
),
(
    'database transactions and isolation levels',
    'postgresql supports multiple transaction isolation levels including read committed, repeatable read, and serializable. isolation levels control how concurrent transactions interact with each other.',
    'https://example.com/isolation-levels'
),
(
    'how search engines work',
    'a search engine typically uses crawling, indexing, and retrieval processes. documents are processed and stored in an index so that relevant results can be retrieved efficiently when users submit queries.',
    'https://example.com/search-engines'
),
(
    'full text search in postgresql',
    'postgresql provides full text search capabilities through tsvector and tsquery. these features allow developers to tokenize documents, normalize words, and rank search results based on relevance.',
    'https://example.com/postgresql-full-text-search'
),
(
    'understanding http protocol',
    'http is an application layer protocol used for communication between clients and servers. it defines request methods, response status codes, headers, and message bodies.',
    'https://example.com/http-protocol'
),
(
    'caching strategies in backend systems',
    'caching stores frequently accessed data in a faster storage layer to reduce database queries and improve response times. common strategies include cache aside, write through, and write behind.',
    'https://example.com/backend-caching'
),
(
    'introduction to database replication',
    'database replication involves copying data from one database server to another. it improves availability, fault tolerance, and read scalability in distributed systems.',
    'https://example.com/database-replication'
),
(
    'api authentication and jwt',
    'json web tokens are commonly used for stateless authentication in web applications. a jwt contains encoded claims and a digital signature that allows servers to verify its authenticity.',
    'https://example.com/jwt-authentication'
);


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





