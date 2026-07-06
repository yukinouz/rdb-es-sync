import { Pool } from 'pg';
import { Client as ElasticsearchClient } from '@elastic/elasticsearch';

export function createDatabasePool(): Pool {
  return new Pool({
    host: process.env.POSTGRES_HOST || 'localhost',
    port: parseInt(process.env.POSTGRES_PORT || '5432'),
    database: process.env.POSTGRES_DB || 'docstore_db',
    user: process.env.POSTGRES_USER || 'docstore_user',
    password: process.env.POSTGRES_PASSWORD || 'docstore_pass',
  });
}

export function createElasticsearchClient(): ElasticsearchClient {
  return new ElasticsearchClient({
    node: process.env.ELASTICSEARCH_URL || 'http://localhost:9200',
  });
}

export async function cleanupDatabase(pool: Pool): Promise<void> {
  await pool.query('TRUNCATE TABLE documents CASCADE');
}

export async function cleanupElasticsearch(esClient: ElasticsearchClient): Promise<void> {
  try {
    await esClient.indices.delete({
      index: 'documents',
    });
  } catch (error) {
    // インデックスが存在しない場合は無視
  }
}
