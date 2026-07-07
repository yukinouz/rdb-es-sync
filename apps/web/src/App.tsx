import styles from './App.module.css';
import { SearchForm } from './components/searchForm/SearchForm';
import { SearchResultsList } from './components/searchResultsList/SearchResultsList';
import { SearchStatus } from './components/searchStatus/SearchStatus';
import { useDocumentSearch } from './hooks/useDocumentSearch';

export const App = () => {
  const {
    searchKeyword,
    searchedKeyword,
    isLoading,
    hasSearched,
    hasErrorMessage,
    searchResults,
    setSearchKeyword,
    handleSearchSubmit,
  } = useDocumentSearch();

  return (
    <main>
      <section className={styles.section}>
        <div className={styles.inner}>
          <section className={styles.search}>
            <h1 className={styles.title}>書籍検索</h1>
            <p className={styles.description}>キーワードに一致する書籍を検索します。</p>
            <SearchForm
              searchKeyword={searchKeyword}
              isLoading={isLoading}
              onSearchKeywordChange={setSearchKeyword}
              onSearchSubmit={handleSearchSubmit}
            />
          </section>
          <section aria-live="polite" className={styles.results}>
            <SearchStatus
              isLoading={isLoading}
              hasSearched={hasSearched}
              searchedKeyword={searchedKeyword}
              hasErrorMessage={hasErrorMessage}
              searchResultsCount={searchResults.length}
            />
            <SearchResultsList
              hasSearched={hasSearched}
              searchedKeyword={searchedKeyword}
              searchResults={searchResults}
            />
          </section>
        </div>
      </section>
    </main>
  );
};

export default App;
