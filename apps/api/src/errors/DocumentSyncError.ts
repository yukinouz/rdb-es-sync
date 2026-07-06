/**
 * RDB と Elasticsearch の二重書き込みで不整合が起きたときのエラー
 */
export class DocumentSyncError extends Error {
  constructor(
    message: string,
    readonly options: {
      /** RDB への保存は完了しているか */
      rdbPersisted: boolean;
      /** 新規作成だったか */
      wasCreate: boolean;
      /** ES の元例外・ログ用 */
      cause?: unknown;
    }
  ) {
    super(message);
    this.name = 'DocumentSyncError';
  }
}
