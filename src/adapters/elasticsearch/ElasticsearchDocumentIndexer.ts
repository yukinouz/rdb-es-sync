import { Client as ElasticsearchClient } from '@elastic/elasticsearch';
import { DocumentIndexer } from '../../ports/DocumentIndexer';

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

  async deleteDocument(id: string): Promise<void> {
    try {
      await this.client.delete({
        index: 'documents',
        id,
      });
    } catch (error: unknown) {
      if (error && typeof error === 'object' && 'meta' in error) {
        const esError = error as { meta?: { body?: { error?: { type?: string } } } };
        if (esError.meta?.body?.error?.type === 'not_found_exception') {
          return;
        }
      }
      throw error;
    }
  }
}
