import { Client as ElasticsearchClient } from '@elastic/elasticsearch';
import { DocumentSearchResult } from '../../models/types';
import { DocumentIndexer } from '../../ports/DocumentIndexer';

const SEARCH_SNIPPET_LENGTH = 80;

interface IndexedDocumentSource {
  title?: string;
  content?: string;
  authors?: string[];
  publishedDate?: string;
}

/**
 * 検索結果の抜粋を作成する。
 * ESが失敗した場合のフォールバックとして、コンテンツの先頭から SEARCH_SNIPPET_LENGTH 分sliceして返す。
 * @param content コンテンツ
 * @returns 抜粋
 */
const createSnippet = (content: string): string =>
  content.length <= SEARCH_SNIPPET_LENGTH
    ? content
    : `${content.slice(0, SEARCH_SNIPPET_LENGTH)}...`;

/**
 * Elasticsearch の例外が対象インデックスが存在するかどうかを判定する。
 *
 * @param error 捕捉した例外
 * @returns 対象インデックスが存在しないエラーなら true
 */
const isIndexNotFoundError = (error: unknown): boolean => {
  if (!error || typeof error !== 'object' || !('meta' in error)) {
    return false;
  }

  const esError = error as { meta?: { body?: { error?: { type?: string } } } };
  return esError.meta?.body?.error?.type === 'index_not_found_exception';
};

export class ElasticsearchDocumentIndexer implements DocumentIndexer {
  constructor(private client: ElasticsearchClient) {}

  async ping(): Promise<boolean> {
    try {
      await this.client.ping();
      return true;
    } catch (error) {
      console.error('Elasticsearch接続エラー:', error);
      return false;
    }
  }

  async indexDocument(id: string, document: Record<string, unknown>): Promise<void> {
    await this.client.index({
      index: 'documents',
      id,
      document,
      refresh: 'wait_for',
    });
  }

  async searchDocuments(query: string): Promise<DocumentSearchResult[]> {
    try {
      const response = await this.client.search<IndexedDocumentSource>({
        index: 'documents',
        size: 10,
        query: {
          multi_match: {
            query,
            fields: ['title', 'content'],
          },
        },
        highlight: {
          fields: {
            content: {
              number_of_fragments: 1, // 抜粋の個数
              fragment_size: SEARCH_SNIPPET_LENGTH, // 抜粋の長さ
            },
          },
        },
      });

      return response.hits.hits.map((hit) => {
        const source = hit._source ?? {};
        const highlightSnippet = hit.highlight?.content?.[0]; // 抜粋の内容（デフォルトで<em>タグを付けて返す）
        const snippet = highlightSnippet ? highlightSnippet : createSnippet(source.content ?? '');

        return {
          id: hit._id ?? '',
          title: source.title ?? '',
          authors: source.authors ?? [],
          publishedDate: source.publishedDate ?? '',
          snippet,
        };
      });
    } catch (error) {
      if (isIndexNotFoundError(error)) {
        return [];
      }
      throw error;
    }
  }

  async deleteDocument(id: string): Promise<void> {
    try {
      await this.client.delete({
        index: 'documents',
        id,
      });
    } catch (error: unknown) {
      if (
        error &&
        typeof error === 'object' &&
        'meta' in error &&
        (isIndexNotFoundError(error) ||
          (error as { meta?: { body?: { error?: { type?: string } } } }).meta?.body?.error?.type ===
            'not_found_exception')
      ) {
        return;
      }
      throw error;
    }
  }
}
