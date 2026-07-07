import { DocumentSyncError } from '../errors/DocumentSyncError';
import { Document, DocumentSearchResponse, DocumentUpsertInput } from '../models/types';
import { DocumentRepository } from '../ports/DocumentRepository';
import { DocumentIndexer } from '../ports/DocumentIndexer';

/**
 * ドキュメントの取得・保存を担う。
 * PostgreSQL（RDB）と Elasticsearch への読み書きをまとめて行う。
 */
export class DocumentService {
  constructor(
    private readonly documentRepository: DocumentRepository,
    private readonly documentIndexer: DocumentIndexer
  ) {}

  /**
   * 指定した ID のドキュメントを取得する。
   *
   * @param id ドキュメント ID
   * @returns 見つかった場合は Document、なければ null
   */
  async getDocument(id: string): Promise<Document | null> {
    return this.documentRepository.findById(id);
  }

  /**
   * 指定したキーワードでドキュメントを検索する。
   *
   * @param query 検索キーワード
   * @returns 検索結果一覧
   */
  async searchDocuments(query: string): Promise<DocumentSearchResponse> {
    const results = await this.documentIndexer.searchDocuments(query);

    return {
      query,
      total: results.length,
      results,
    };
  }

  /**
   * PostgreSQL への接続確認を行う（ヘルスチェック用）。
   *
   * @returns 接続可能な場合は true
   */
  async ping(): Promise<boolean> {
    return this.documentRepository.ping();
  }

  /**
   * ドキュメントを新規作成または更新し、Elasticsearch にも反映する。
   * 同一 id が RDB に無ければ create、あれば update する。
   * 現状は RDB 保存後に Elasticsearch へ同期で index する。
   *
   * 異常系:
   * - 新規作成後に ES が失敗した場合は RDB の行を削除して補償する（delete も失敗した場合は RDB に行が残る）。
   * - 更新後に ES が失敗した場合は RDB を正とする。
   *
   * @param id URL で指定されたドキュメント ID
   * @param input リクエスト body（ApiServer でバリデーション済み）
   * @returns 保存後の Document
   */
  async upsertDocument(id: string, input: DocumentUpsertInput): Promise<Document> {
    const now = new Date();
    const authors = input.authors ?? [];
    const publishedDate = input.publishedDate ?? '';

    const existing = await this.documentRepository.findById(id);
    const wasCreate = !existing;

    const saved = wasCreate
      ? await this.documentRepository.create({
          id,
          title: input.title,
          content: input.content,
          authors,
          publishedDate,
          createdAt: now,
          updatedAt: now,
          updatedCount: 0,
        })
      : await this.documentRepository.update({
          ...existing,
          title: input.title,
          content: input.content,
          authors,
          publishedDate,
          updatedAt: now,
          updatedCount: existing.updatedCount + 1,
        });

    try {
      await this.syncToElasticsearch(id, saved);
    } catch (error) {
      if (wasCreate) {
        try {
          await this.documentRepository.delete(id);
        } catch (deleteError) {
          // 補償（delete）失敗時は RDB に行が残る。本番ではログ・アラート・手動/ジョブで整合を取る想定
          throw new DocumentSyncError(
            'Elasticsearch への反映に失敗し、補償のための削除にも失敗しました',
            { rdbPersisted: true, wasCreate: true, cause: deleteError }
          );
        }
        throw new DocumentSyncError(
          'Elasticsearch への反映に失敗したため、作成したドキュメントを取り消しました',
          { rdbPersisted: false, wasCreate: true, cause: error }
        );
      }

      throw new DocumentSyncError(
        'Elasticsearch への反映に失敗しました。PostgreSQL の内容は更新済みです',
        { rdbPersisted: true, wasCreate: false, cause: error }
      );
    }

    return saved;
  }

  private async syncToElasticsearch(id: string, document: Document): Promise<void> {
    await this.documentIndexer.indexDocument(id, {
      title: document.title,
      content: document.content,
      authors: document.authors,
      publishedDate: document.publishedDate,
      createdAt: document.createdAt,
      updatedAt: document.updatedAt,
      updatedCount: document.updatedCount,
    });
  }
}
