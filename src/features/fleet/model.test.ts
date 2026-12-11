import { describe, expect, it } from 'vitest';
import type { Flight } from '../flightlog/model';
import {
  BATARYA,
  batteryHealth,
  batteryHint,
  batteryKey,
  batteryStatuses,
  findBattery,
  fleetSummary,
  formatBatterySpec,
  sanitizeBatteries,
  sortBatteries,
  validateBatteryDraft,
  validateBatteryField,
  type Battery,
  type BatteryDraft,
} from './model';

const taslak = (d: Partial<BatteryDraft> = {}): BatteryDraft => ({
  label: 'B1',
  cells: '4',
  capacity: '5000',
  priorCycles: '',
  cycleLimit: '150',
  ...d,
});

let sira = 0;
const batarya = (d: Partial<Battery> = {}): Battery => ({
  id: `b${++sira}`,
  label: 'B1',
  cells: 4,
  capacityMah: 5000,
  priorCycles: 0,
  cycleLimit: 150,
  createdAt: '2026-12-01T10:00:00.000Z',
  ...d,
});

const ucus = (battery: string, date = '2026-12-10'): Flight => ({
  id: `u${++sira}`,
  date,
  pilot: 'Ayşe',
  aircraft: 'VTOL-1',
  durationMin: 20,
  mission: 'test',
  battery,
  note: '',
  checklistAt: null,
  createdAt: `${date}T09:00:00.000Z`,
});

describe('batteryKey', () => {
  it('boşlukları ve büyük/küçük harf farkını yok sayar', () => {
    expect(batteryKey('  b1 ')).toBe('B1');
    expect(batteryKey('Yedek   b2')).toBe('YEDEK B2');
    // Türkçe büyük harf: i → İ
    expect(batteryKey('ikinci')).toBe('İKİNCİ');
  });
});

describe('validateBatteryField / validateBatteryDraft (KK-5.1)', () => {
  it('geçerli taslağı sayılara çevirir; boş önceki döngü 0 sayılır', () => {
    expect(validateBatteryDraft(taslak({ label: '  b1 ' }), [])).toEqual({
      ok: true,
      value: { label: 'b1', cells: 4, capacityMah: 5000, priorCycles: 0, cycleLimit: 150 },
    });
    const sonuc = validateBatteryDraft(taslak({ priorCycles: ' 12 ' }), []);
    expect(sonuc.ok && sonuc.value.priorCycles).toBe(12);
  });

  it('etiket: boş, uzun ve tekrar eden etiket reddedilir', () => {
    expect(validateBatteryField('label', taslak({ label: '   ' }), [])).toBe(
      'Batarya etiketini girin.',
    );
    expect(validateBatteryField('label', taslak({ label: 'x'.repeat(17) }), [])).toMatch(
      /En fazla 16/,
    );
    expect(validateBatteryField('label', taslak({ label: 'b1' }), [batarya({ label: 'B1' })])).toBe(
      'Bu etiketle bir batarya zaten var.',
    );
    expect(validateBatteryField('label', taslak({ label: 'B2' }), [batarya()])).toBeNull();
  });

  it('hücre: 1–14 arası tam sayı', () => {
    for (const cells of ['', 'dört', '0', '15', '3.5']) {
      expect(validateBatteryField('cells', taslak({ cells }), [])).toMatch(/Hücre sayısını/);
    }
    expect(validateBatteryField('cells', taslak({ cells: '14' }), [])).toBeNull();
  });

  it('kapasite: zorunlu, tam sayı, 100–50.000 mAh', () => {
    expect(validateBatteryField('capacity', taslak({ capacity: ' ' }), [])).toBe(
      'Kapasiteyi girin.',
    );
    expect(validateBatteryField('capacity', taslak({ capacity: '5 Ah' }), [])).toMatch(/tam sayı/);
    expect(validateBatteryField('capacity', taslak({ capacity: '99' }), [])).toBe(
      'Kapasite 100–50.000 mAh arasında olmalı.',
    );
    expect(validateBatteryField('capacity', taslak({ capacity: '50001' }), [])).toMatch(/arasında/);
  });

  it('önceki döngü: isteğe bağlı, 0–5.000 tam sayı', () => {
    expect(validateBatteryField('priorCycles', taslak({ priorCycles: '' }), [])).toBeNull();
    expect(validateBatteryField('priorCycles', taslak({ priorCycles: 'çok' }), [])).toMatch(
      /tam sayı/,
    );
    expect(validateBatteryField('priorCycles', taslak({ priorCycles: '-1' }), [])).toMatch(
      /0–5.000/,
    );
    expect(validateBatteryField('priorCycles', taslak({ priorCycles: '5000' }), [])).toBeNull();
  });

  it('eşik: zorunlu, tam sayı, 10–5.000', () => {
    expect(validateBatteryField('cycleLimit', taslak({ cycleLimit: '' }), [])).toBe(
      'Döngü eşiğini girin.',
    );
    expect(validateBatteryField('cycleLimit', taslak({ cycleLimit: 'yüz' }), [])).toMatch(
      /tam sayı/,
    );
    expect(validateBatteryField('cycleLimit', taslak({ cycleLimit: '9' }), [])).toMatch(/10–5.000/);
  });

  it('hatalı taslakta her alanın hatası birlikte döner', () => {
    const sonuc = validateBatteryDraft(
      { label: '', cells: '', capacity: '', priorCycles: 'x', cycleLimit: '' },
      [],
    );
    expect(sonuc.ok).toBe(false);
    if (!sonuc.ok) {
      expect(Object.keys(sonuc.errors)).toEqual([
        'label',
        'cells',
        'capacity',
        'cycleLimit',
        'priorCycles',
      ]);
    }
  });
});

describe('batteryHealth (KK-5.3)', () => {
  it('eşik aşılınca (döngü > eşik) kırmızı, %80’den itibaren sarı', () => {
    expect(batteryHealth(0, 150)).toBe('saglikli');
    expect(batteryHealth(119, 150)).toBe('saglikli');
    expect(batteryHealth(120, 150)).toBe('yakin');
    expect(batteryHealth(150, 150)).toBe('yakin');
    expect(batteryHealth(151, 150)).toBe('asildi');
  });

  it('varsayılan eşik 150’dir', () => {
    expect(BATARYA.varsayilanEsik).toBe(150);
  });
});

describe('batteryStatuses (KK-5.2)', () => {
  it('döngü = önceki kullanım + o bataryayla yapılan uçuş sayısı; etiket büyük/küçük harf duyarsız', () => {
    const b1 = batarya({ label: 'B1', priorCycles: 10 });
    const b2 = batarya({ label: 'B2' });
    const ucuslar = [
      ucus('b1', '2026-12-03'),
      ucus(' B1 ', '2026-12-09'),
      ucus('B1', '2026-12-05'),
      ucus(''),
      ucus('Kayıtsız'),
    ];
    const [s1, s2] = batteryStatuses([b2, b1], ucuslar);
    expect(s1).toMatchObject({
      flights: 3,
      cycles: 13,
      lastUsed: '2026-12-09',
      health: 'saglikli',
    });
    expect(s1?.battery).toBe(b1);
    expect(s2).toMatchObject({ flights: 0, cycles: 0, lastUsed: null, usage: 0 });
  });

  it('kullanım oranı eşiğe göre hesaplanır ve 1’de kırpılır', () => {
    const [yarim] = batteryStatuses([batarya({ priorCycles: 75 })], []);
    expect(yarim?.usage).toBe(0.5);
    const [asan] = batteryStatuses([batarya({ priorCycles: 150 })], [ucus('B1')]);
    expect(asan).toMatchObject({ cycles: 151, health: 'asildi', usage: 1 });
  });
});

describe('fleetSummary, sıralama ve biçim', () => {
  it('sağlık durumlarını sayar', () => {
    const durumlar = batteryStatuses(
      [
        batarya({ label: 'B1' }),
        batarya({ label: 'B2', priorCycles: 130 }),
        batarya({ label: 'B3', priorCycles: 200 }),
      ],
      [],
    );
    expect(fleetSummary(durumlar)).toEqual({ toplam: 3, yakin: 1, asildi: 1 });
  });

  it('etiketleri doğal sırayla dizer (B2, B10’dan önce)', () => {
    const sirali = sortBatteries([
      batarya({ label: 'B10' }),
      batarya({ label: 'b2' }),
      batarya({ label: 'A1' }),
    ]);
    expect(sirali.map((b) => b.label)).toEqual(['A1', 'b2', 'B10']);
  });

  it('özellikleri "4S · 5.000 mAh" biçiminde yazar', () => {
    expect(formatBatterySpec({ cells: 6, capacityMah: 10000 })).toBe('6S · 10.000 mAh');
  });
});

describe('findBattery ve batteryHint (defter formu)', () => {
  const b1 = batarya({ label: 'B1', priorCycles: 148 });

  it('metni kayıtlı bataryayla eşleştirir', () => {
    expect(findBattery([b1], ' b1 ')).toBe(b1);
    expect(findBattery([b1], 'B9')).toBeUndefined();
    expect(findBattery([b1], '   ')).toBeUndefined();
  });

  it('boş metinde ya da hiç batarya yokken not göstermez', () => {
    expect(batteryHint([b1], [], '  ')).toEqual({ tur: 'yok' });
    expect(batteryHint([], [], 'B1')).toEqual({ tur: 'yok' });
  });

  it('kayıtsız etiketi bildirir', () => {
    expect(batteryHint([b1], [], ' yedek ')).toEqual({ tur: 'kayitsiz', etiket: 'yedek' });
  });

  it('kayıtlı bataryada bu uçuşla girilecek döngüyü ve eşik durumunu verir', () => {
    const ipucu = batteryHint([b1], [ucus('B1')], 'b1');
    expect(ipucu).toMatchObject({ tur: 'kayitli', sonraki: 150, saglik: 'yakin' });
    const asan = batteryHint([b1], [ucus('B1'), ucus('B1')], 'B1');
    expect(asan).toMatchObject({ sonraki: 151, saglik: 'asildi' });
  });
});

describe('sanitizeBatteries', () => {
  it('dizi değilse null döner', () => {
    expect(sanitizeBatteries({})).toBeNull();
    expect(sanitizeBatteries('[]')).toBeNull();
  });

  it('geçerli kayıtları tutar; bozukları, tekrar eden kimlik ve etiketleri atar', () => {
    const iyi = batarya({ id: 'x1', label: 'B1' });
    const temiz = sanitizeBatteries([
      iyi,
      null,
      'B2',
      { ...iyi, label: 'B2' }, // aynı kimlik
      batarya({ id: 'x2', label: ' b1 ' }), // aynı etiket
      batarya({ id: '' }),
      batarya({ label: '   ' }),
      batarya({ label: 'x'.repeat(17) }),
      batarya({ cells: 0 }),
      batarya({ cells: 4.5 }),
      batarya({ capacityMah: 50 }),
      batarya({ priorCycles: -1 }),
      batarya({ cycleLimit: 5 }),
      { ...batarya(), createdAt: 7 },
      { ...batarya(), label: 3 },
      { ...batarya(), cells: '4' },
      batarya({ id: 'x3', label: 'B3' }),
    ]);
    expect(temiz?.map((b) => b.id)).toEqual(['x1', 'x3']);
  });
});
