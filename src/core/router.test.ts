import { describe, expect, it } from 'vitest';
import { parseRoute, routeHref } from './router';

const ROUTES = ['kontrol', 'defter'] as const;

describe('parseRoute', () => {
  it('bilinen rotayı döndürür', () => {
    expect(parseRoute('#/defter', ROUTES, 'kontrol')).toBe('defter');
    expect(parseRoute('#/kontrol', ROUTES, 'kontrol')).toBe('kontrol');
  });

  it('sondaki eğik çizgiyi ve büyük harfi tolere eder', () => {
    expect(parseRoute('#/DEFTER/', ROUTES, 'kontrol')).toBe('defter');
  });

  it('boş, bozuk veya bilinmeyen hash için varsayılana düşer', () => {
    for (const hash of ['', '#', '#/', '#/yok', 'defter', '#defter', '#/defter/ek']) {
      expect(parseRoute(hash, ROUTES, 'kontrol')).toBe('kontrol');
    }
  });
});

describe('routeHref', () => {
  it('hash bağlantısı üretir', () => {
    expect(routeHref('defter')).toBe('#/defter');
  });
});
