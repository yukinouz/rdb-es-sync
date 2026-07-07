import { Context, Hono } from 'hono';
import { cors } from 'hono/cors';
import { DocumentUpsertInput } from '../models/types';
import { DocumentService } from '../services/DocumentService';
import { DocumentIndexer } from '../ports/DocumentIndexer';

const VALIDATION_ERROR = '検証失敗';
const REQUIRED_FIELDS_MESSAGE = 'titleとcontentは必須です';
const UPSERT_ERROR = 'ドキュメントの作成に失敗しました';
const SEARCH_QUERY_REQUIRED_MESSAGE = 'qは必須です';
const ALLOWED_ORIGIN = process.env.CORS_ORIGIN || 'http://localhost:5173';

type ParsedBodyResult =
  { ok: true; input: DocumentUpsertInput } | { ok: false; response: Response };

/**
 * リクエストボディから DocumentUpsertInput 型に変換・バリデーションする
 */
const parseDocumentBody = (body: unknown): DocumentUpsertInput | null => {
  if (!body || typeof body !== 'object') {
    return null;
  }

  const { title, content, authors, publishedDate } = body as Record<string, unknown>;

  if (typeof title !== 'string' || title.trim() === '') {
    return null;
  }

  if (typeof content !== 'string' || content.trim() === '') {
    return null;
  }

  const input: DocumentUpsertInput = { title, content };

  if (authors !== undefined) {
    if (!Array.isArray(authors) || !authors.every((a) => typeof a === 'string')) {
      return null;
    }
    input.authors = authors;
  }

  if (publishedDate !== undefined) {
    if (typeof publishedDate !== 'string') {
      return null;
    }
    input.publishedDate = publishedDate;
  }

  return input;
};

// リクエスト body のバリデーション失敗時（400）
const validationErrorResponse = (c: Context) =>
  c.json({ error: VALIDATION_ERROR, message: REQUIRED_FIELDS_MESSAGE }, 400);

// ドキュメント保存処理の失敗時（500）
const upsertErrorResponse = (c: Context, error: unknown) =>
  c.json(
    {
      error: UPSERT_ERROR,
      message: error instanceof Error ? error.message : '不明なエラー',
    },
    500
  );

const searchValidationErrorResponse = (c: Context) =>
  c.json({ error: VALIDATION_ERROR, message: SEARCH_QUERY_REQUIRED_MESSAGE }, 400);

/**
 * リクエスト body を読み込み、バリデーション結果を返す
 */
const parseBodyFromRequest = async (c: Context): Promise<ParsedBodyResult> => {
  const body = await c.req.json();
  const input = parseDocumentBody(body);

  if (!input) {
    return { ok: false, response: validationErrorResponse(c) };
  }

  return { ok: true, input };
};

/**
 * Honoフレームワークを使用したAPIサーバー
 *
 * ドキュメント操作のRESTエンドポイントを提供します
 */
export class ApiServer {
  readonly app: Hono;

  constructor(
    private readonly documentService: DocumentService,
    private readonly documentIndexer: DocumentIndexer
  ) {
    this.app = new Hono();
    this.app.use(
      '/*',
      cors({
        origin: ALLOWED_ORIGIN,
        allowMethods: ['GET', 'PUT', 'OPTIONS'],
        allowHeaders: ['Content-Type'],
      })
    );
    this.setupRoutes();
  }

  private setupRoutes() {
    // ヘルスチェックエンドポイント
    this.app.get('/health', async (c) => {
      try {
        const dbHealthy = await this.documentService.ping();
        const esHealthy = await this.documentIndexer.ping();

        const status = dbHealthy && esHealthy ? 'healthy' : 'unhealthy';
        const statusCode = dbHealthy && esHealthy ? 200 : 503;

        return c.json(
          {
            status,
            database: dbHealthy ? 'connected' : 'disconnected',
            elasticsearch: esHealthy ? 'connected' : 'disconnected',
            timestamp: new Date().toISOString(),
          },
          statusCode
        );
      } catch (error) {
        return c.json(
          {
            status: 'error',
            message: error instanceof Error ? error.message : '不明なエラー',
            timestamp: new Date().toISOString(),
          },
          500
        );
      }
    });

    this.app.get('/documents/search', async (c) => {
      try {
        const query = c.req.query('q')?.trim();

        if (!query) {
          return searchValidationErrorResponse(c);
        }

        const results = await this.documentService.searchDocuments(query);
        return c.json(results);
      } catch (error) {
        return c.json(
          {
            error: 'ドキュメントの検索に失敗しました',
            message: error instanceof Error ? error.message : '不明なエラー',
          },
          500
        );
      }
    });

    // IDでドキュメントを取得
    this.app.get('/documents/:id', async (c) => {
      try {
        const id = c.req.param('id');
        const document = await this.documentService.getDocument(id);

        if (!document) {
          return c.json({ error: 'ドキュメントが見つかりません' }, 404);
        }

        return c.json(document);
      } catch (error) {
        return c.json(
          {
            error: 'ドキュメントの取得に失敗しました',
            message: error instanceof Error ? error.message : '不明なエラー',
          },
          500
        );
      }
    });

    // パスに :id がない場合はエラーを返す
    this.app.put('/documents', async (c) => {
      try {
        const parsed = await parseBodyFromRequest(c);
        if (!parsed.ok) {
          return parsed.response;
        }

        return c.json({ error: VALIDATION_ERROR, message: 'idが必要です' }, 400);
      } catch (error) {
        return upsertErrorResponse(c, error);
      }
    });

    this.app.put('/documents/:id', async (c) => {
      try {
        const id = c.req.param('id');
        const parsed = await parseBodyFromRequest(c);

        if (!parsed.ok) {
          return parsed.response;
        }

        const document = await this.documentService.upsertDocument(id, parsed.input);
        return c.json(document);
      } catch (error) {
        return upsertErrorResponse(c, error);
      }
    });
  }
}
