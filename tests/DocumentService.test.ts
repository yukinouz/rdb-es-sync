/**
 * DocumentService の異常系テスト（Elasticsearch をモック）
 */

import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import { Pool } from 'pg';
import { DocumentService } from '../src/services/DocumentService';
import { PostgresDocumentRepository } from '../src/adapters/postgres/PostgresDocumentRepository';
import { DocumentSyncError } from '../src/errors/DocumentSyncError';
import { createDatabasePool, cleanupDatabase } from './helpers/database';
import { createMockDocumentIndexer } from './helpers/mockDocumentIndexer';

const validInput = {
  title: 'テストタイトル',
  content: 'テストコンテンツ',
  authors: ['demo-author'],
  publishedDate: '2025-01-01',
};

describe('DocumentService upsertDocument 異常系', () => {
  let pool: Pool;

  beforeEach(async () => {
    pool = createDatabasePool();
    await cleanupDatabase(pool);
  });

  afterEach(async () => {
    await pool.end();
  });

  it('新規作成で Elasticsearch が失敗した場合、RDB を削除して DocumentSyncError を投げる', async () => {
    const repository = new PostgresDocumentRepository(pool);
    const documentIndexer = createMockDocumentIndexer({
      indexDocument: vi.fn().mockRejectedValue(new Error('ES index failed')),
    });
    const service = new DocumentService(repository, documentIndexer);

    await expect(service.upsertDocument('es-fail-create', validInput)).rejects.toSatisfy(
      (error: unknown) =>
        error instanceof DocumentSyncError &&
        error.message.includes('取り消しました') &&
        error.options.rdbPersisted === false &&
        error.options.wasCreate === true
    );

    const row = await repository.findById('es-fail-create');
    expect(row).toBeNull();
  });

  it('更新で Elasticsearch が失敗した場合、RDB は更新済みのまま DocumentSyncError を投げる', async () => {
    const repository = new PostgresDocumentRepository(pool);
    const documentIndexer = createMockDocumentIndexer();
    const service = new DocumentService(repository, documentIndexer);

    await service.upsertDocument('es-fail-update', validInput);

    vi.mocked(documentIndexer.indexDocument).mockRejectedValueOnce(
      new Error('ES index failed on update')
    );

    await expect(
      service.upsertDocument('es-fail-update', {
        ...validInput,
        title: '更新後タイトル',
        content: '更新後コンテンツ',
      })
    ).rejects.toSatisfy(
      (error: unknown) =>
        error instanceof DocumentSyncError &&
        error.message.includes('更新済み') &&
        error.options.rdbPersisted === true &&
        error.options.wasCreate === false
    );

    const row = await repository.findById('es-fail-update');
    expect(row).not.toBeNull();
    expect(row!.title).toBe('更新後タイトル');
    expect(row!.content).toBe('更新後コンテンツ');
    expect(row!.updatedCount).toBe(1);
  });

  it('新規作成で Elasticsearch と delete の両方が失敗した場合、RDB に行が残る', async () => {
    const repository = new PostgresDocumentRepository(pool);
    vi.spyOn(repository, 'delete').mockRejectedValue(new Error('delete failed'));

    const documentIndexer = createMockDocumentIndexer({
      indexDocument: vi.fn().mockRejectedValue(new Error('ES index failed')),
    });
    const service = new DocumentService(repository, documentIndexer);

    await expect(service.upsertDocument('es-and-delete-fail', validInput)).rejects.toSatisfy(
      (error: unknown) =>
        error instanceof DocumentSyncError &&
        error.message.includes('削除にも失敗') &&
        error.options.rdbPersisted === true &&
        error.options.wasCreate === true
    );

    const row = await repository.findById('es-and-delete-fail');
    expect(row).not.toBeNull();
    expect(row!.title).toBe(validInput.title);
  });
});
