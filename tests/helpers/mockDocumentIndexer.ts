import { vi } from 'vitest';
import { DocumentIndexer } from '../../src/ports/DocumentIndexer';

export const createMockDocumentIndexer = (
  overrides: Partial<DocumentIndexer> = {}
): DocumentIndexer => ({
  ping: vi.fn().mockResolvedValue(true),
  indexDocument: vi.fn().mockResolvedValue(undefined),
  deleteDocument: vi.fn().mockResolvedValue(undefined),
  ...overrides,
});
