import type { DocumentSearchResult } from '../../types/document';
import { SearchResultCard } from '../searchResultCard/SearchResultCard';
import styles from './SearchResultsList.module.css';

/**
 * SearchResultsList コンポーネントのプロパティ
 */
interface SearchResultsListProps {
  hasSearched: boolean;
  searchedKeyword: string;
  searchResults: DocumentSearchResult[];
}

/**
 * 検索結果一覧を表示する。
 */
export const SearchResultsList = ({
  hasSearched,
  searchedKeyword,
  searchResults,
}: SearchResultsListProps) => {
  if (!hasSearched || searchResults.length === 0) {
    return null;
  }

  return (
    <section className={styles.results}>
      <p className={styles.summary}>
        「{searchedKeyword}」の検索結果: {searchResults.length} 件
      </p>
      <ul className={styles.list}>
        {searchResults.map((result) => (
          <SearchResultCard key={result.id} result={result} />
        ))}
      </ul>
    </section>
  );
};
