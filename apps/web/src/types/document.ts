export interface DocumentSearchResult {
  id: string;
  title: string;
  authors: string[];
  publishedDate: string;
  snippet: string;
}

export interface DocumentSearchResponse {
  query: string;
  total: number;
  results: DocumentSearchResult[];
}
