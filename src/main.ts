import { serve } from '@hono/node-server';
import { Pool } from 'pg';
import { Client as ElasticsearchClient } from '@elastic/elasticsearch';
import { ApiServer } from './api/ApiServer';
import { DocumentService } from './services/DocumentService';
import { PostgresDocumentRepository } from './adapters/postgres/PostgresDocumentRepository';
import { ElasticsearchDocumentIndexer } from './adapters/elasticsearch/ElasticsearchDocumentIndexer';
import { Hono } from 'hono';

export async function run(): Promise<{ server: Hono; closer: () => Promise<void> }> {
  const pool = new Pool({
    host: process.env.POSTGRES_HOST || 'localhost',
    port: parseInt(process.env.POSTGRES_PORT || '5432'),
    database: process.env.POSTGRES_DB || 'docstore_db',
    user: process.env.POSTGRES_USER || 'docstore_user',
    password: process.env.POSTGRES_PASSWORD || 'docstore_pass',
  });

  const esClient = new ElasticsearchClient({
    node: process.env.ELASTICSEARCH_URL || 'http://localhost:9200',
  });

  const documentRepository = new PostgresDocumentRepository(pool);
  const documentIndexer = new ElasticsearchDocumentIndexer(esClient);

  const documentService = new DocumentService(documentRepository, documentIndexer);

  const apiServer = new ApiServer(documentService, documentIndexer);

  return {
    server: apiServer.app,
    closer: async () => {
      console.log('\n🛑 シャットダウンしています...');
      await Promise.all([pool.end(), esClient.close()]);
    },
  };
}

async function main() {
  console.log('🚀 アプリケーションを起動しています...\n');

  const port = parseInt(process.env.PORT || '3000');

  const { server, closer } = await run();

  serve({
    fetch: server.fetch,
    port,
  });
  console.log(`✅ APIサーバーが起動しました: http://localhost:` + port);

  process.on('SIGINT', async () => {
    console.log('\n🛑 シャットダウンしています...');
    await closer();
    process.exit(0);
  });

  process.on('SIGTERM', async () => {
    console.log('\n🛑 シャットダウンしています...');
    await closer();
    process.exit(0);
  });
}

// 直接実行されたときだけ HTTP サーバーを起動（テスト import 時は run のみ使う）
if (require.main === module) {
  main().catch((error) => {
    console.error('アプリケーションの起動に失敗しました:', error);
    process.exit(1);
  });
}
