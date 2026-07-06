# rdb-es-sync

PostgreSQL を正（source of truth）とし、ドキュメントを Elasticsearch に同期する個人開発アプリです。

モノレポ構成で、API（同期・整合性の核）と将来の Web UI を同一リポジトリで管理します。

## パッケージ構成

| パス                     | 名前               | 役割                                                     |
| ------------------------ | ------------------ | -------------------------------------------------------- |
| [`apps/api`](./apps/api) | `@rdb-es-sync/api` | REST API。RDB と ES の二重書き込み・補償トランザクション |
| `apps/web`               | （予定）           | ドキュメントの登録・閲覧・削除 UI                        |

API の詳細（アーキテクチャ、エンドポイント、設計判断）は [`apps/api/README.md`](./apps/api/README.md) を参照してください。

## 全体構成

```mermaid
flowchart LR
  subgraph apps
    Web["apps/web（予定）"]
    API["apps/api"]
  end
  Web -.-> API
  API --> PostgreSQL[(PostgreSQL)]
  API --> Elasticsearch[(Elasticsearch)]
```

- **インフラ**（`docker-compose.yml`）— PostgreSQL / Elasticsearch。リポジトリルートで共有
- **API** — Port / Adapter パターンによる同期ロジック（本プロジェクトの核）

## クイックスタート

### 前提条件

- Node.js 20 以上
- Docker / Docker Compose

### 1. リポジトリルート（共通セットアップ）

```bash
# 依存関係のインストール（ワークスペース全体）
npm install

# PostgreSQL と Elasticsearch を起動
docker compose up -d
```

### 2. API の起動

[`apps/api/README.md`](./apps/api/README.md) の手順に従い、`apps/api` でマイグレーションとサーバー起動を行います。

## リポジトリ構成

```
rdb-es-sync/
  apps/
    api/                  # REST API（同期・整合性の核）
    web/                  # フロントエンド
  docker-compose.yml      # 共有インフラ
  package.json            # npm workspaces ルート
```
