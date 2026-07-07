import styles from './SearchStatus.module.css';

/**
 * SearchStatus コンポーネントのプロパティ
 */
interface SearchStatusProps {
  isLoading: boolean;
  hasSearched: boolean;
  searchedKeyword: string;
  hasErrorMessage: string;
  searchResultsCount: number;
}

/**
 * 検索状態（エラー / ローディング / 0件）を表示する。
 */
export const SearchStatus = ({
  isLoading,
  hasSearched,
  searchedKeyword,
  hasErrorMessage,
  searchResultsCount,
}: SearchStatusProps) => {
  if (hasErrorMessage) {
    return <p className={styles.error}>{hasErrorMessage}</p>;
  }

  if (isLoading) {
    return <p className={styles.message}>検索しています...</p>;
  }

  if (hasSearched && searchResultsCount === 0) {
    return (
      <p className={styles.message}>「{searchedKeyword}」に一致するドキュメントはありません。</p>
    );
  }

  return null;
};
