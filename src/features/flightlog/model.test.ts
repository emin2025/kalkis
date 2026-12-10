import { describe, expect, it } from 'vitest';
import {
  dateParts,
  formatDuration,
  formatLongDate,
  isChecklistUsed,
  isValidDate,
  localDate,
  normalizeText,
  removeFlight,
  restoreFlight,
  sanitizeFlights,
  sortFlights,
  suggestions,
  totals,
  validateDraft,
  validateField,
  type Flight,
  type FlightDraft,
} from './model';

const BUGUN = '2026-12-11';

const taslak = (degisiklik: Partial<FlightDraft> = {}): FlightDraft => ({
  date: BUGUN,
  pilot: 'Ayşe Yılmaz',
  aircraft: 'VTOL-1',
  duration: '25',
  mission: 'test',
  battery: '',
  note: '',
  ...degisiklik,
});

let sira = 0;
const ucus = (degisiklik: Partial<Flight> = {}): Flight => ({
  id: `u${++sira}`,
  date: BUGUN,
  pilot: 'Ayşe',
  aircraft: 'VTOL-1',
  durationMin: 10,
  mission: 'test',
  battery: '',
  note: '',
  checklistAt: null,
  createdAt: `2026-12-11T10:00:${String(sira).padStart(2, '0')}.000Z`,
  ...degisiklik,
});

describe('tarih yardımcıları', () => {
  it('geçerli takvim günlerini tanır', () => {
    expect(isValidDate('2026-02-28')).toBe(true);
    expect(isValidDate('2024-02-29')).toBe(true);
    for (const v of ['2026-02-30', '2026-13-01', '2026-1-1', '11.12.2026', '']) {
      expect(isValidDate(v)).toBe(false);
    }
  });

  it('yerel günü YYYY-AA-GG olarak verir', () => {
    expect(localDate(new Date(2026, 0, 5, 23, 59))).toBe('2026-01-05');
  });

  it('tarihi Türkçe parçalara ve uzun biçime çevirir', () => {
    expect(dateParts('2026-12-01')).toEqual({ gun: '1', ay: 'Ara', yil: '2026' });
    expect(formatLongDate('2026-12-01')).toBe('1 Aralık 2026');
  });
});

describe('normalizeText', () => {
  it('boşlukları temizler', () => {
    expect(normalizeText('  Ayşe   Yılmaz ')).toBe('Ayşe Yılmaz');
  });
});

describe('validateDraft (KK-2.2, KK-2.3)', () => {
  it('geçerli taslağı temizlenmiş değerlerle kabul eder', () => {
    const r = validateDraft(
      taslak({ pilot: '  Ayşe  Yılmaz ', duration: ' 42 ', note: ' iyi ' }),
      BUGUN,
    );
    expect(r).toEqual({
      ok: true,
      value: {
        date: BUGUN,
        pilot: 'Ayşe Yılmaz',
        aircraft: 'VTOL-1',
        durationMin: 42,
        mission: 'test',
        battery: '',
        note: 'iyi',
      },
    });
  });

  it('boş pilot, uçak ve süreyi alan alan bildirir', () => {
    const r = validateDraft(taslak({ pilot: ' ', aircraft: '', duration: '' }), BUGUN);
    expect(r.ok).toBe(false);
    if (!r.ok) {
      expect(r.errors).toEqual({
        pilot: 'Pilot adını girin.',
        aircraft: 'Uçak adını girin.',
        duration: 'Uçuş süresini girin.',
      });
    }
  });

  it.each([
    ['0', 'Süre 0’dan büyük olmalı.'],
    ['-5', 'Süre 0’dan büyük olmalı.'],
    ['12,5', 'Süreyi dakika olarak tam sayıyla girin.'],
    ['on', 'Süreyi dakika olarak tam sayıyla girin.'],
    ['601', 'Süre en fazla 600 dakika olabilir.'],
  ])('süre "%s" reddedilir', (duration, mesaj) => {
    expect(validateField('duration', taslak({ duration }), BUGUN)).toBe(mesaj);
  });

  it('sınır değerlerdeki süreleri kabul eder', () => {
    expect(validateField('duration', taslak({ duration: '1' }), BUGUN)).toBeNull();
    expect(validateField('duration', taslak({ duration: '600' }), BUGUN)).toBeNull();
  });

  it('gelecek, geçersiz, boş ve çok eski tarihleri reddeder', () => {
    expect(validateField('date', taslak({ date: '2026-12-12' }), BUGUN)).toBe(
      'Gelecekteki bir tarih seçilemez.',
    );
    expect(validateField('date', taslak({ date: '2026-02-30' }), BUGUN)).toBe(
      'Geçerli bir tarih girin.',
    );
    expect(validateField('date', taslak({ date: '' }), BUGUN)).toBe('Uçuş tarihini seçin.');
    expect(validateField('date', taslak({ date: '1999-12-31' }), BUGUN)).toBe(
      'Tarih 2000 yılından önce olamaz.',
    );
    expect(validateField('date', taslak({ date: BUGUN }), BUGUN)).toBeNull();
  });

  it('uzunluk sınırlarını ve görev türünü denetler', () => {
    expect(validateField('pilot', taslak({ pilot: 'a'.repeat(61) }), BUGUN)).toMatch(/60/);
    expect(validateField('aircraft', taslak({ aircraft: 'a'.repeat(61) }), BUGUN)).toMatch(/60/);
    expect(validateField('battery', taslak({ battery: 'b'.repeat(41) }), BUGUN)).toMatch(/40/);
    expect(validateField('note', taslak({ note: 'n'.repeat(281) }), BUGUN)).toMatch(/280/);
    expect(validateField('note', taslak({ note: 'n'.repeat(280) }), BUGUN)).toBeNull();
    expect(validateField('mission', taslak({ mission: 'keşif' }), BUGUN)).toBe(
      'Görev türünü seçin.',
    );
  });
});

describe('sıralama ve toplamlar (KK-2.1, KK-2.4)', () => {
  it('en yeni tarih üstte, aynı gün içinde son eklenen üstte', () => {
    const eski = ucus({ date: '2026-12-01' });
    const bugunIlk = ucus();
    const bugunSon = ucus();
    expect(sortFlights([eski, bugunIlk, bugunSon]).map((f) => f.id)).toEqual([
      bugunSon.id,
      bugunIlk.id,
      eski.id,
    ]);
  });

  it('uçuş sayısını ve toplam dakikayı hesaplar', () => {
    expect(totals([])).toEqual({ count: 0, minutes: 0 });
    expect(totals([ucus({ durationMin: 25 }), ucus({ durationMin: 60 })])).toEqual({
      count: 2,
      minutes: 85,
    });
  });

  it.each([
    [0, '0 dk'],
    [45, '45 dk'],
    [60, '1 sa'],
    [85, '1 sa 25 dk'],
    [600, '10 sa'],
  ])('%i dakika → "%s"', (dk, metin) => {
    expect(formatDuration(dk)).toBe(metin);
  });
});

describe('silme ve geri alma (KK-2.6)', () => {
  it('kaydı siler, konumunu döndürür ve geri alınca aynı yere koyar', () => {
    const [a, b, c] = [ucus(), ucus(), ucus()];
    const { flights, removed } = removeFlight([a, b, c], b.id);
    expect(flights.map((f) => f.id)).toEqual([a.id, c.id]);
    expect(removed).toEqual({ flight: b, index: 1 });
    expect(restoreFlight(flights, b, 1).map((f) => f.id)).toEqual([a.id, b.id, c.id]);
  });

  it('bilinmeyen kimlikte hiçbir şey silmez', () => {
    const a = ucus();
    expect(removeFlight([a], 'yok')).toEqual({ flights: [a], removed: null });
  });

  it('geri alma iki kez uygulanırsa kaydı çoğaltmaz ve konumu sınırlar', () => {
    const [a, b] = [ucus(), ucus()];
    expect(restoreFlight([a, b], b, 0)).toEqual([a, b]);
    expect(restoreFlight([a], b, 99).map((f) => f.id)).toEqual([a.id, b.id]);
  });
});

describe('öneriler ve kontrol listesi onayı', () => {
  it('pilot önerilerini en son kullanılan önce ve tekrarsız verir', () => {
    const liste = [
      ucus({ pilot: 'Ayşe', date: '2026-12-01' }),
      ucus({ pilot: 'Mehmet', date: '2026-12-05' }),
      ucus({ pilot: 'AYŞE', date: '2026-12-03' }),
    ];
    expect(suggestions(liste, 'pilot')).toEqual(['Mehmet', 'AYŞE']);
    expect(suggestions(liste, 'pilot', 1)).toEqual(['Mehmet']);
  });

  it('bir onayın daha önce bir uçuşta kullanılıp kullanılmadığını bilir (KK-2.7)', () => {
    const onay = '2026-12-11T06:30:00.000Z';
    expect(isChecklistUsed([ucus()], onay)).toBe(false);
    expect(isChecklistUsed([ucus({ checklistAt: onay })], onay)).toBe(true);
  });
});

describe('sanitizeFlights (KK-2.5: kalıcı veriyi güvenle geri yükleme)', () => {
  it('geçerli kayıtları korur', () => {
    const liste = [ucus(), ucus({ checklistAt: '2026-12-11T06:30:00.000Z' })];
    expect(sanitizeFlights(liste)).toEqual(liste);
  });

  it('dizi olmayan veriyi reddeder', () => {
    expect(sanitizeFlights({})).toBeNull();
    expect(sanitizeFlights('[]')).toBeNull();
  });

  it('bozuk ve tekrarlı kayıtları atar', () => {
    const iyi = ucus();
    const bozuklar = [
      null,
      { ...ucus(), durationMin: 0 },
      { ...ucus(), durationMin: 1.5 },
      { ...ucus(), date: '2026-02-30' },
      { ...ucus(), mission: 'keşif' },
      { ...ucus(), pilot: '' },
      { ...ucus(), checklistAt: 5 },
      { ...ucus(), id: '' },
    ];
    expect(sanitizeFlights([iyi, ...bozuklar, { ...iyi }])).toEqual([iyi]);
  });
});
