import type { ComponentProps } from 'react';
import styles from './SearchForm.module.css';

type FormSubmitHandler = NonNullable<ComponentProps<'form'>['onSubmit']>;

/**
 * SearchForm コンポーネントのプロパティ
 */
interface SearchFormProps {
  searchKeyword: string;
  isLoading: boolean;
  onSearchKeywordChange: (value: string) => void;
  onSearchSubmit: FormSubmitHandler;
}

/**
 * 検索キーワード入力フォームを表示する。
 */
export const SearchForm = ({
  searchKeyword,
  isLoading,
  onSearchKeywordChange,
  onSearchSubmit,
}: SearchFormProps) => (
  <form className={styles.form} onSubmit={onSearchSubmit}>
    <label className={styles.label} htmlFor="keyword">
      キーワード（タイトル、著者、内容などから検索）
    </label>
    <div className={styles.controls}>
      <input
        id="keyword"
        className={styles.input}
        name="keyword"
        value={searchKeyword}
        onChange={(event) => onSearchKeywordChange(event.target.value)}
        placeholder="キーワードを入力してください"
        autoComplete="off"
      />
      <button className={styles.button} type="submit" disabled={isLoading}>
        {isLoading ? '検索中...' : '検索'}
      </button>
    </div>
  </form>
);
