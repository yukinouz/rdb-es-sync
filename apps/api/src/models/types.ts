/**
 * RDBとElasticsearchの両方に保存されるドキュメントを表す
 */
export interface Document {
  id: string;
  title: string;
  content: string;
  authors: string[];
  publishedDate: string;
  createdAt: Date;
  updatedAt: Date;
  updatedCount: number;
}

/**
 * PUT /documents/:id のリクエストボディ
 */
export interface DocumentUpsertInput {
  title: string;
  content: string;
  authors?: string[];
  publishedDate?: string;
}

/**
 * 検索結果一覧に表示するドキュメント要約
 */
export interface DocumentSearchResult {
  id: string;
  title: string;
  authors: string[];
  publishedDate: string;
  snippet: string;
}

/**
 * GET /documents/search のレスポンス
 */
export interface DocumentSearchResponse {
  query: string;
  total: number;
  results: DocumentSearchResult[];
}
