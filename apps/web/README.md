# @rdb-es-sync/web

`rdb-es-sync` モノレポのフロントエンド（検索画面）です。  
`apps/api` の `GET /documents/search?q=` を呼び出し、検索結果を一覧表示します。

## 実装済み機能

- キーワード入力フォーム
- 検索実行（`URLSearchParams` でクエリを組み立て）
- 検索中 / エラー / 0件 のステータス表示
- 検索結果一覧表示（`title`, `authors`, `publishedDate`, `snippet`）

詳細画面（`/documents/:id`）は未実装です。

## ディレクトリ構成

```txt
src/
  api/
    searchDocuments.ts
  hooks/
    useDocumentSearch.ts
  components/
    searchForm/
    searchStatus/
    searchResultsList/
    searchResultCard/
  types/
    document.ts
  App.tsx
```

## 前提条件

- Node.js 20 以上
- `apps/api` が起動していること
- ルートで `docker compose up -d` 済みであること

## 起動手順

```bash
# 1. 依存関係をインストール（リポジトリルート）
npm install

# 2. API を起動（別ターミナル）
cd apps/api
npm run start

# 3. Web を起動
cd apps/web
npm run dev
```

`http://localhost:5173` で起動します。

## 環境変数

`apps/web/.env.local` に API の URL を設定します。

```env
VITE_API_URL=http://localhost:3000
```

`apps/api` 側の CORS 許可オリジン（`CORS_ORIGIN`）と揃えてください。

## 開発コマンド

- `npm run dev` - 開発サーバー起動
- `npm run lint` - ESLint 実行
- `npm run build` - TypeScript ビルド + Vite build
- `npm run preview` - ビルド結果のプレビュー
