export const defaultSearchQuery = `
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
    `;

export const fuzzySearchQuery = `
        SELECT id, title, content, url, created_at,
            word_similarity($1, title) AS rank,
            'fuzzy' AS "matchType"
        FROM documents
          WHERE 
             $1 <% title AND NOT (id = ANY($2::int[])) 
        ORDER BY rank DESC
        LIMIT $3;
  `;
