/**
 * 検索インデックス（Elasticsearch）へのドキュメント反映の契約
 */
export interface DocumentIndexer {
  /**
   * 検索インデックスが正常でアクセス可能か確認する
   */
  ping(): Promise<boolean>;

  indexDocument(id: string, document: Record<string, unknown>): Promise<void>;

  deleteDocument(id: string): Promise<void>;
}
