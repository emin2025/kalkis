import { describe, expect, it } from 'vitest';
import { matchRoute, parseRoute, routeHref } from './router';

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
    for (const hash of ['', '#', '#/', '#/yok', 'defter', '#defter', '#/defter/ek/fazla']) {
      expect(parseRoute(hash, ROUTES, 'kontrol')).toBe('kontrol');
    }
  });
});

describe('matchRoute', () => {
  it('alt bölümü ayırır ve küçük harfe çevirir', () => {
    expect(matchRoute('#/defter/Ek', ROUTES, 'kontrol')).toEqual({ route: 'defter', alt: 'ek' });
    expect(matchRoute('#/defter/ek/', ROUTES, 'kontrol')).toEqual({ route: 'defter', alt: 'ek' });
  });

  it('alt bölüm yoksa null döner', () => {
    expect(matchRoute('#/defter', ROUTES, 'kontrol')).toEqual({ route: 'defter', alt: null });
  });

  it('bilinmeyen rotada alt bölüm de atılır', () => {
    expect(matchRoute('#/yok/ek', ROUTES, 'kontrol')).toEqual({ route: 'kontrol', alt: null });
  });
});

describe('routeHref', () => {
  it('hash bağlantısı üretir', () => {
    expect(routeHref('defter')).toBe('#/defter');
    expect(routeHref('filo', 'ucaklar')).toBe('#/filo/ucaklar');
    expect(routeHref('filo', null)).toBe('#/filo');
  });
});
