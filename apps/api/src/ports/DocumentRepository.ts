import { Document } from '../models/types';

/**
 * RDB におけるドキュメント永続化の契約
 */
export interface DocumentRepository {
  /**
   * ID でドキュメントを検索する
   *
   * @param id ドキュメント ID
   * @returns 見つかった場合は Document、なければ null
   */
  findById(id: string): Promise<Document | null>;

  create(document: Document): Promise<Document>;

  update(document: Document): Promise<Document>;

  delete(id: string): Promise<void>;

  ping(): Promise<boolean>;
}
