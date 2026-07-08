# @rdb-es-sync/api

[rdb-es-sync](../../README.md) モノレポの REST API パッケージです。

RDB と検索インデックスの二重書き込みにおける整合性の扱いを学ぶために個人開発したプロジェクトの核となる部分です。PostgreSQL を正（source of truth）とし、ドキュメントを Elasticsearch に同期します。

## 技術スタック

| カテゴリ           | 技術              |
| ------------------ | ----------------- |
| 言語               | TypeScript        |
| API フレームワーク | Hono              |
| RDB                | PostgreSQL 15     |
| 検索エンジン       | Elasticsearch 9.2 |
| テスト             | Vitest            |
| インフラ           | Docker Compose    |

## アーキテクチャ

Port / Adapter パターンで、ドメインロジックとインフラ実装を分離しています。

```mermaid
flowchart LR
  Client --> ApiServer
  ApiServer --> DocumentService
  ApiServer --> DocumentIndexer
  DocumentService --> DocumentRepository
  DocumentService --> DocumentIndexer
  DocumentRepository -.-> PostgresDocumentRepository
  DocumentIndexer -.-> ElasticsearchDocumentIndexer
  PostgresDocumentRepository --> PostgreSQL[(PostgreSQL)]
  ElasticsearchDocumentIndexer --> Elasticsearch[(Elasticsearch)]
```

| レイヤー            | 役割                                          |
| ------------------- | --------------------------------------------- |
| **ApiServer**       | REST エンドポイントとリクエストバリデーション |
| **DocumentService** | ビジネスロジックと RDB / ES 間の同期制御      |
| **ports/**          | 永続化・インデックス操作の契約（interface）   |
| **adapters/**       | PostgreSQL / Elasticsearch 向けの具体実装     |

### Port（契約）

| Port                 | 説明                                |
| -------------------- | ----------------------------------- |
| `DocumentRepository` | RDB への CRUD                       |
| `DocumentIndexer`    | 検索インデックスへの index / delete |

### Adapter（実装）

| Adapter                        | 説明                                    |
| ------------------------------ | --------------------------------------- |
| `PostgresDocumentRepository`   | `pg` による PostgreSQL 実装             |
| `ElasticsearchDocumentIndexer` | `@elastic/elasticsearch` による ES 実装 |

`DocumentService` は Port のみに依存するため、テストでは `DocumentIndexer` をモックに差し替えて異常系を検証できます。

### ヘルスチェック（`GET /health`）

ローカル開発時に PostgreSQL と Elasticsearch への接続を確認するためのエンドポイントです。`DocumentService`（RDB）と `DocumentIndexer`（ES）の両方を ping します。

## 主な機能

### ドキュメントの登録・更新（`PUT /documents/:id`）

リクエストを受け取り、PostgreSQL へ保存したあと Elasticsearch へ index します。同一 ID が存在すれば更新、なければ新規作成です。

### 整合性とエラーハンドリング

| ケース                 | 挙動                                         |
| ---------------------- | -------------------------------------------- |
| 新規作成 → ES 反映成功 | RDB・ES ともにデータあり                     |
| 新規作成 → ES 反映失敗 | RDB の行を削除して補償（ロールバック）       |
| 更新 → ES 反映失敗     | RDB を正とし、更新内容は保持                 |
| 補償の delete も失敗   | RDB に行が残る（`DocumentSyncError` を返却） |

## プロジェクト構成

```
src/
  api/                    # REST API（Hono）
  services/               # ビジネスロジック
  ports/                  # 契約（DocumentRepository, DocumentIndexer）
  adapters/
    postgres/             # PostgreSQL 実装
    elasticsearch/        # Elasticsearch 実装
  models/                 # 型定義
  errors/                 # カスタムエラー
  main.ts                 # エントリポイント（DI・サーバー起動）
scripts/                  # DB 初期化スクリプト
migrations/               # SQL マイグレーション
tests/                    # 統合テスト・異常系テスト
```

## セットアップ

### 前提条件

- Node.js 20 以上
- Docker / Docker Compose
- [リポジトリルート](../../README.md) で `npm install` と `docker compose up -d` を済ませていること

### 起動手順

`apps/api` ディレクトリで実行します。

```bash
# 1. マイグレーションとサンプルデータ投入
npm run init-db

# 2. API サーバーを起動
npm run start
```

サーバーは `http://localhost:3000` で起動します。

環境変数は `.env.example` を参考に `.env` へコピーして設定できます。

`CORS_ORIGIN` を設定すると、フロントエンドからの許可オリジンを環境変数で管理できます（デフォルト: `http://localhost:5173`）。

## API リファレンス

### ドキュメントのデータ形式

```json
{
  "title": "はじめのドキュメント",
  "content": "本文テキスト",
  "authors": ["demo-author"],
  "publishedDate": "2025-01-01"
}
```

| フィールド      | 必須  | 説明                   |
| --------------- | ----- | ---------------------- |
| `title`         | true  | タイトル               |
| `content`       | true  | 本文                   |
| `authors`       | false | 著者名の配列           |
| `publishedDate` | false | 公開日（`YYYY-MM-DD`） |

### エンドポイント一覧

| メソッド | パス                   | 説明                                                                |
| -------- | ---------------------- | ------------------------------------------------------------------- |
| `GET`    | `/documents/search?q=` | ドキュメント検索（Elasticsearch、snippet は `<em>` 付きハイライト） |
| `GET`    | `/health`              | DB・ES の接続状態                                                   |
| `GET`    | `/documents/:id`       | ドキュメント取得（RDB から）                                        |
| `PUT`    | `/documents/:id`       | ドキュメントの作成・更新                                            |

### 使用例

```bash
# ドキュメントを検索
curl "http://localhost:3000/documents/search?q=猫"

# ヘルスチェック
curl http://localhost:3000/health

# ドキュメントを取得（init-db で投入されたサンプル）
curl http://localhost:3000/documents/intro-doc-001

# ドキュメントを作成
curl -X PUT http://localhost:3000/documents/789 \
  -H "Content-Type: application/json" \
  -d '{"title":"吾輩は猫である","content":"吾輩は猫である。名前はまだ無い。どこで生れたかとんと見当けんとうがつかぬ。","authors":["夏目漱石"],"publishedDate":"1987-09-29"}'
```

## テスト

```bash
# 全テスト実行
npm test

# ウォッチモード
npm run test:watch
```

テスト内容:

- **ApiServer** — エンドポイントの統合テスト（実際の PostgreSQL / Elasticsearch を使用）
- **DocumentService** — `createMockDocumentIndexer` で ES 失敗時の補償ロジックを検証

## 今後の拡張案

現在は RDB 保存後に Elasticsearch へ**同期**で index しています。応答速度を優先する場合は、RDB 保存後にキューへ enqueue し、バックグラウンドワーカーが ES を追従させる構成に拡張できます（失敗時はリトライ）。

## 開発コマンド

| コマンド          | 説明                                 |
| ----------------- | ------------------------------------ |
| `npm run start`   | API サーバー起動                     |
| `npm run init-db` | マイグレーション・サンプルデータ投入 |
| `npm test`        | テスト実行                           |
| `npm run lint`    | ESLint                               |
| `npm run format`  | Prettier                             |
| `npm run build`   | TypeScript ビルド                    |
