import { describe, expect, it } from 'vitest';
import { removeById, restoreAt } from './collection';

const liste = [{ id: 'a' }, { id: 'b' }, { id: 'c' }];

describe('removeById', () => {
  it('kaydı çıkarır, kaydı ve eski konumunu döndürür', () => {
    const { items, removed } = removeById(liste, 'b');
    expect(items.map((x) => x.id)).toEqual(['a', 'c']);
    expect(removed).toEqual({ item: { id: 'b' }, index: 1 });
  });

  it('olmayan kimlikte listeyi değiştirmez', () => {
    const { items, removed } = removeById(liste, 'yok');
    expect(items).toEqual(liste);
    expect(items).not.toBe(liste);
    expect(removed).toBeNull();
  });
});

describe('restoreAt', () => {
  it('kaydı eski konumuna koyar', () => {
    expect(restoreAt([{ id: 'a' }, { id: 'c' }], { id: 'b' }, 1).map((x) => x.id)).toEqual([
      'a',
      'b',
      'c',
    ]);
  });

  it('konumu liste sınırlarına kırpar', () => {
    expect(restoreAt([{ id: 'a' }], { id: 'z' }, 9).map((x) => x.id)).toEqual(['a', 'z']);
    expect(restoreAt([{ id: 'a' }], { id: 'z' }, -3).map((x) => x.id)).toEqual(['z', 'a']);
  });

  it('kayıt zaten listedeyse ikinci kez eklemez', () => {
    expect(restoreAt(liste, { id: 'b' }, 0)).toEqual(liste);
  });
});
