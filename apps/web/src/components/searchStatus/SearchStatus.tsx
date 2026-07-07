import { clsx } from 'clsx';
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
 * 検索状態に応じたメッセージ文字列を返す。
 */
const getStatusMessage = ({
  isLoading,
  hasSearched,
  searchedKeyword,
  hasErrorMessage,
  searchResultsCount,
}: SearchStatusProps): string | null => {
  if (hasErrorMessage) {
    return hasErrorMessage;
  }

  if (isLoading) {
    return '検索しています...';
  }

  if (hasSearched && searchResultsCount === 0) {
    return `「${searchedKeyword}」に一致するドキュメントはありません。`;
  }

  return null;
};

/**
 * 検索状態（エラー / ローディング / 0件）を表示する。
 */
export const SearchStatus = (props: SearchStatusProps) => {
  const statusContent = getStatusMessage(props);
  const isLoadingStatus = props.isLoading;

  if (!statusContent) {
    return null;
  }

  return (
    <section className={styles.message}>
      <p className={clsx(isLoadingStatus ? styles.muted : styles.error)}>{statusContent}</p>
    </section>
  );
};
