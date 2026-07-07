import type { DocumentSearchResult } from '../../types/document';
import styles from './SearchResultCard.module.css';

/**
 * SearchResultCard コンポーネントのプロパティ
 */
interface SearchResultCardProps {
  result: DocumentSearchResult;
}

/**
 * 検索結果 1件分のカードを表示する。
 */
export const SearchResultCard = ({ result }: SearchResultCardProps) => (
  <li className={styles.card}>
    <h2 className={styles.title}>{result.title}</h2>
    <p className={styles.meta}>
      著者: {result.authors.join(', ') || '未設定'} / 公開日: {result.publishedDate || '未設定'}
    </p>
    <p className={styles.snippet}>{result.snippet || '本文抜粋なし'}</p>
  </li>
);
