import { useState } from 'react';
import type { ComponentProps } from 'react';
import { searchDocuments } from '../api/searchDocuments';
import type { DocumentSearchResult } from '../types/document';

type FormSubmitHandler = NonNullable<ComponentProps<'form'>['onSubmit']>;

/**
 * ドキュメント検索フックの返却値
 */
interface UseDocumentSearchResult {
  searchKeyword: string;
  searchedKeyword: string;
  isLoading: boolean;
  hasSearched: boolean;
  hasErrorMessage: string;
  searchResults: DocumentSearchResult[];
  setSearchKeyword: (value: string) => void;
  handleSearchSubmit: FormSubmitHandler;
}

/**
 * 検索フォーム用の状態管理と検索実行処理を提供する。
 *
 * @returns 検索画面で使用する state と submit ハンドラ
 */
export const useDocumentSearch = (): UseDocumentSearchResult => {
  const [searchKeyword, setSearchKeyword] = useState('');
  const [searchedKeyword, setSearchedKeyword] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [hasSearched, setHasSearched] = useState(false);
  const [hasErrorMessage, setHasErrorMessage] = useState('');
  const [searchResults, setSearchResults] = useState<DocumentSearchResult[]>([]);

  const handleSearchSubmit: FormSubmitHandler = async (event) => {
    event.preventDefault();

    const trimmedKeyword = searchKeyword.trim();
    if (!trimmedKeyword) {
      setHasErrorMessage('キーワードを入力してください。');
      setHasSearched(false);
      setSearchResults([]);
      return;
    }

    setIsLoading(true);
    setHasErrorMessage('');
    setHasSearched(false);

    try {
      const response = await searchDocuments(trimmedKeyword);
      setSearchedKeyword(response.query);
      setSearchResults(response.results);
      setHasSearched(true);
    } catch (error) {
      setHasErrorMessage(error instanceof Error ? error.message : '不明なエラーが発生しました。');
      setSearchResults([]);
      setHasSearched(false);
    } finally {
      setIsLoading(false);
    }
  };

  return {
    searchKeyword,
    searchedKeyword,
    isLoading,
    hasSearched,
    hasErrorMessage,
    searchResults,
    setSearchKeyword,
    handleSearchSubmit,
  };
};
