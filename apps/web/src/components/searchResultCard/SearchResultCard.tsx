import type { ReactNode } from 'react';
import type { DocumentSearchResult } from '../../types/document';
import styles from './SearchResultCard.module.css';

/**
 * SearchResultCard コンポーネントのプロパティ
 */
interface SearchResultCardProps {
  result: DocumentSearchResult;
}

/**
 * snippet 内の <em> を強調表示用ノードへ変換する。
 */
const renderHighlightedSnippet = (snippet: string): ReactNode => {
  const tokens = snippet.split(/(<\/?em>)/g);
  let isHighlighted = false;

  return tokens.map((token, index) => {
    if (token === '<em>') {
      isHighlighted = true;
      return null;
    }

    if (token === '</em>') {
      isHighlighted = false;
      return null;
    }

    if (token.length === 0) {
      return null;
    }

    if (isHighlighted) {
      return (
        <em className={styles.highlight} key={`${token}-${index}`}>
          {token}
        </em>
      );
    }

    return <span key={`${token}-${index}`}>{token}</span>;
  });
};

/**
 * 検索結果 1件分のカードを表示する。
 */
export const SearchResultCard = ({ result }: SearchResultCardProps) => (
  <li className={styles.card}>
    <h2 className={styles.title}>{result.title}</h2>
    <p className={styles.meta}>
      著者: {result.authors.join(', ') || '未設定'} / 公開日: {result.publishedDate || '未設定'}
    </p>
    <p className={styles.snippet}>
      {result.snippet ? renderHighlightedSnippet(result.snippet) : '本文抜粋なし'}
    </p>
  </li>
);
