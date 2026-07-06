import { Pool } from 'pg';
import { DocumentRepository } from '../../ports/DocumentRepository';
import { Document } from '../../models/types';

export class PostgresDocumentRepository implements DocumentRepository {
  constructor(private pool: Pool) {}

  async findById(id: string): Promise<Document | null> {
    const result = await this.pool.query('SELECT * FROM documents WHERE id = $1', [id]);
    if (result.rows.length === 0) {
      return null;
    }
    const row = result.rows[0];
    return {
      id: row.id,
      title: row.title,
      content: row.content,
      authors: row.authors,
      publishedDate: row.published_date,
      createdAt: row.created_at,
      updatedAt: row.updated_at,
      updatedCount: row.updated_count,
    };
  }

  async create(document: Document): Promise<Document> {
    const result = await this.pool.query(
      'INSERT INTO documents (id, title, content, authors, published_date, created_at, updated_at, updated_count) VALUES ($1, $2, $3, $4, $5, $6, $7, $8) RETURNING *',
      [
        document.id,
        document.title,
        document.content,
        document.authors,
        document.publishedDate,
        document.createdAt,
        document.updatedAt,
        0,
      ]
    );
    const row = result.rows[0];
    return {
      id: row.id,
      title: row.title,
      content: row.content,
      authors: row.authors,
      publishedDate: row.published_date,
      createdAt: row.created_at,
      updatedAt: row.updated_at,
      updatedCount: row.updated_count,
    };
  }

  async update(document: Document): Promise<Document> {
    const result = await this.pool.query(
      'UPDATE documents SET title = $2, content = $3, authors = $4, published_date = $5, updated_at = $6, updated_count = $7 WHERE id = $1 RETURNING *',
      [
        document.id,
        document.title,
        document.content,
        document.authors,
        document.publishedDate,
        document.updatedAt,
        document.updatedCount,
      ]
    );
    if (result.rows.length === 0) {
      throw new Error(`Document with id ${document.id} not found`);
    }
    const row = result.rows[0];
    return {
      id: row.id,
      title: row.title,
      content: row.content,
      authors: row.authors,
      publishedDate: row.published_date,
      createdAt: row.created_at,
      updatedAt: row.updated_at,
      updatedCount: row.updated_count,
    };
  }

  async delete(id: string): Promise<void> {
    await this.pool.query('DELETE FROM documents WHERE id = $1', [id]);
  }

  async ping(): Promise<boolean> {
    try {
      await this.pool.query('SELECT 1');
      return true;
    } catch (error) {
      console.error('データベース接続エラー:', error);
      return false;
    }
  }
}
