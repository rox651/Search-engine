
CREATE EXTENSION IF NOT EXISTS pg_trgm;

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
