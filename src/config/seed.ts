import { faker } from '@faker-js/faker';
import { pool } from './db';


async function seedDocuments(count: number) {
  try {
    const titles = [];
    const contents = [];
    const urls = [];

    for (let i = 0; i < count; i++) {
      titles.push(faker.commerce.productName());
      contents.push(faker.lorem.paragraphs(2));
      urls.push(faker.internet.url());
    }

    const query = `
    INSERT INTO documents (title, content, url)
    SELECT * FROM UNNEST($1::text[], $2::text[], $3::text[])
  `;

    await pool.query(query, [titles, contents, urls]);
    console.log(`Inserted ${count} rows.`);
  } finally {
    await pool.end();
  }

}

seedDocuments(1000);
