#!/usr/bin/env tsx

import { Pool } from 'pg';
import { Client } from '@elastic/elasticsearch';
import * as fs from 'fs';
import * as path from 'path';

const POSTGRES_CONFIG = {
  host: process.env.POSTGRES_HOST || 'localhost',
  port: parseInt(process.env.POSTGRES_PORT || '5432'),
  database: process.env.POSTGRES_DB || 'docstore_db',
  user: process.env.POSTGRES_USER || 'docstore_user',
  password: process.env.POSTGRES_PASSWORD || 'docstore_pass',
};

const ES_URL = process.env.ELASTICSEARCH_URL || 'http://localhost:9200';
const ES_INDEX = 'documents';

async function runMigrations(pool: Pool) {
  console.log('🔄 Running migrations...');

  const migrationsDir = path.join(process.cwd(), 'migrations');
  const files = fs
    .readdirSync(migrationsDir)
    .filter((f) => f.endsWith('.sql'))
    .sort();

  for (const file of files) {
    console.log(`  Executing migration: ${file}`);
    const sql = fs.readFileSync(path.join(migrationsDir, file), 'utf-8');
    await pool.query(sql);
  }

  console.log('✅ Migrations completed');
}

async function insertSampleDocument(pool: Pool) {
  console.log('🔄 Inserting sample document into RDB...');

  const sampleDoc = {
    id: 'intro-doc-001',
    title: 'はじめのドキュメント',
    content:
      'rdb-es-sync の初期データです。PostgreSQL と Elasticsearch への同期動作を確認できます。',
    authors: ['demo-author'],
    publishedDate: '2025-10-01',
  };

  await pool.query(
    'INSERT INTO documents (id, title, content, authors, published_date) VALUES ($1, $2, $3, $4, $5) ON CONFLICT (id) DO NOTHING',
    [sampleDoc.id, sampleDoc.title, sampleDoc.content, sampleDoc.authors, sampleDoc.publishedDate]
  );

  console.log('✅ Sample document inserted into RDB');
  return sampleDoc;
}

async function defineESMapping(esClient: Client) {
  console.log('🔄 Defining Elasticsearch index mapping...');

  const indexExists = await esClient.indices.exists({ index: ES_INDEX });

  if (indexExists) {
    console.log(`  Index "${ES_INDEX}" already exists, skipping creation`);
    return;
  }

  await esClient.indices.create({
    index: ES_INDEX,
    mappings: {
      properties: {
        id: { type: 'keyword' },
        title: { type: 'text' },
        content: { type: 'text' },
        authors: { type: 'keyword' },
        publishedDate: { type: 'keyword' },
        createdAt: { type: 'date' },
        updatedAt: { type: 'date' },
        updatedCount: { type: 'integer' },
      },
    },
  });

  console.log('✅ Elasticsearch index mapping defined');
}

async function insertSampleDocumentToES(
  esClient: Client,
  doc: { id: string; title: string; content: string; authors: string[]; publishedDate: string }
) {
  console.log('🔄 Inserting sample document into Elasticsearch...');

  await esClient.index({
    index: ES_INDEX,
    id: doc.id,
    document: {
      title: doc.title,
      content: doc.content,
      authors: doc.authors,
      publishedDate: doc.publishedDate,
      createdAt: new Date(),
      updatedAt: new Date(),
    },
  });

  await esClient.indices.refresh({ index: ES_INDEX });

  console.log('✅ Sample document inserted into Elasticsearch');
}

async function main() {
  console.log('🚀 Starting database initialization...\n');

  const pool = new Pool(POSTGRES_CONFIG);
  const esClient = new Client({ node: ES_URL });

  try {
    await runMigrations(pool);
    const sampleDoc = await insertSampleDocument(pool);
    await defineESMapping(esClient);
    await insertSampleDocumentToES(esClient, sampleDoc);

    console.log('\n🎉 Database initialization completed successfully!');
  } catch (error) {
    console.error('\n❌ Error during initialization:', error);
    process.exit(1);
  } finally {
    await pool.end();
    await esClient.close();
  }
}

main();
