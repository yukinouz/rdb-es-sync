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

const createSnippet = (content: string): string =>
  content.length <= SEARCH_SNIPPET_LENGTH
    ? content
    : `${content.slice(0, SEARCH_SNIPPET_LENGTH)}...`;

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
      });

      return response.hits.hits.map((hit) => {
        const source = hit._source ?? {};

        return {
          id: hit._id ?? '',
          title: source.title ?? '',
          authors: source.authors ?? [],
          publishedDate: source.publishedDate ?? '',
          snippet: createSnippet(source.content ?? ''),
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
          (error as { meta?: { body?: { error?: { type?: string } } } }).meta?.body?.error
            ?.type === 'not_found_exception')
      ) {
        return;
      }
      throw error;
    }
  }
}
