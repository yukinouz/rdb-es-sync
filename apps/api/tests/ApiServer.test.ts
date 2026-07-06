/**
 * APIサーバーエンドポイントのテスト
 *
 * ApiServerが提供するREST APIエンドポイントをテストします
 */

import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import { run } from '../src/main';
import { Hono } from 'hono';
import { Pool } from 'pg';
import { Client as ElasticsearchClient } from '@elastic/elasticsearch';
import {
  createDatabasePool,
  createElasticsearchClient,
  cleanupDatabase,
  cleanupElasticsearch,
} from './helpers/database';

describe('ApiServer', () => {
  let server: Hono;
  let closer: () => Promise<void>;
  let pool: Pool;
  let esClient: ElasticsearchClient;

  beforeEach(async () => {
    pool = createDatabasePool();
    esClient = createElasticsearchClient();

    await Promise.all([cleanupDatabase(pool), cleanupElasticsearch(esClient)]);

    ({ server, closer } = await run());
  });

  afterEach(async () => {
    await Promise.all([closer(), pool.end(), esClient.close()]);
  });

  describe('GET /health', () => {
    it('DBとESの両方が接続されている場合、healthyステータスを返す', async () => {
      const res = await server.request('/health');
      const json = await res.json();

      expect(res.status).toBe(200);
      expect(json.status).toBe('healthy');
      expect(json.database).toBe('connected');
      expect(json.elasticsearch).toBe('connected');
      expect(json.timestamp).toBeDefined();
    });
  });

  describe('PUT /documents/:id', () => {
    it('有効なデータでドキュメントを作成する', async () => {
      const res = await server.request('/documents/doc-1', {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          title: '新規ドキュメント',
          content: '新規コンテンツ',
          authors: ['demo-author'],
          publishedDate: '2025-01-01',
        }),
      });

      const json = await res.json();
      expect(res.status).toBe(200);
      expect(json.id).toBe('doc-1');
      expect(json.title).toBe('新規ドキュメント');
    });

    it('タイトルが欠けている場合、400を返すべき', async () => {
      const res = await server.request('/documents', {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          content: '新規コンテンツ',
        }),
      });
      const json = await res.json();

      expect(res.status).toBe(400);
      expect(json.error).toBe('検証失敗');
      expect(json.message).toBe('titleとcontentは必須です');
    });

    it('コンテンツが欠けている場合、400を返すべき', async () => {
      const res = await server.request('/documents', {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          title: '新規ドキュメント',
        }),
      });
      const json = await res.json();

      expect(res.status).toBe(400);
      expect(json.error).toBe('検証失敗');
    });

    it('ドキュメントを更新できる', async () => {
      for (let i = 0; i < 3; i++) {
        const res = await server.request('/documents/doc-1', {
          method: 'PUT',
          headers: {
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({
            title: `更新ドキュメント ${i + 1}`,
            content: `更新コンテンツ ${i + 1}`,
            authors: ['demo-author'],
            publishedDate: '2025-01-01',
          }),
        });

        expect(res.status).toBe(200);
        const json = await res.json();
        expect(json.id).toBe('doc-1');
      }

      // ESにデータが挿入されているか確認（最大10秒待機）
      let esDoc: { _source: unknown } | undefined;
      const maxAttempts = 20;
      for (let attempt = 0; attempt < maxAttempts; attempt++) {
        await new Promise((resolve) => setTimeout(resolve, 500));
        try {
          esDoc = await esClient.get({
            index: 'documents',
            id: 'doc-1',
          });
          break;
        } catch (error) {
          if (attempt === maxAttempts - 1) throw error;
        }
      }

      expect(esDoc).toBeDefined();
      expect(esDoc!._source).toMatchObject({
        title: '更新ドキュメント 3',
        content: '更新コンテンツ 3',
        authors: ['demo-author'],
        publishedDate: '2025-01-01',
      });
    });
  });
});
