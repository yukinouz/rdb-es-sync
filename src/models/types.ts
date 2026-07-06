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
