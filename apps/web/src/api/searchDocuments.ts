import type { DocumentSearchResponse } from '../types/document';

const API_BASE_URL = import.meta.env.VITE_API_URL ?? 'http://localhost:3000';

/**
 * 検索キーワードでドキュメント一覧を取得する。
 *
 * @param query 検索キーワード
 * @returns 検索 API のレスポンス
 */
export const searchDocuments = async (query: string): Promise<DocumentSearchResponse> => {
  const params = new URLSearchParams({ q: query });
  const response = await fetch(`${API_BASE_URL}/documents/search?${params.toString()}`);

  if (!response.ok) {
    throw new Error(`検索に失敗しました（status: ${response.status}）`);
  }

  return response.json();
};
