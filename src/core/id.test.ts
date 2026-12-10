import { describe, expect, it } from 'vitest';
import { createId } from './id';

describe('createId', () => {
  it('varsa crypto.randomUUID kullanır', () => {
    expect(createId({})).toMatch(/^[0-9a-z]+-[0-9a-z]+$/);
    expect(createId({ randomUUID: () => 'a-b-c-d-e' })).toBe('a-b-c-d-e');
  });

  it('crypto yoksa (eski tarayıcı, güvensiz bağlam) yine benzersiz kimlik üretir', () => {
    const ids = new Set(Array.from({ length: 50 }, () => createId(null)));
    expect(ids.size).toBe(50);
  });

  it('varsayılan olarak ortamın crypto nesnesini kullanır', () => {
    expect(createId()).toMatch(/^[0-9a-f-]{36}$/);
  });
});
