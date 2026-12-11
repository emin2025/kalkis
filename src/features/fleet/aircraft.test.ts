import { describe, expect, it } from 'vitest';
import type { Flight } from '../flightlog/model';
import {
  UCAK,
  aircraftHint,
  aircraftKey,
  aircraftStatus,
  aircraftStatuses,
  findAircraft,
  formatRemaining,
  isAfterMaintenance,
  maintenanceHealth,
  maintenanceSummary,
  sanitizeAircraft,
  setMaintenance,
  sortAircraft,
  typeName,
  validateAircraftDraft,
  validateAircraftField,
  type Aircraft,
  type AircraftDraft,
} from './aircraft';

const ucak = (name: string, extra: Partial<Aircraft> = {}): Aircraft => ({
  id: `id-${name}`,
  name,
  type: 'vtol',
  intervalHours: 10,
  lastMaintenance: null,
  createdAt: '2026-12-01T09:00:00.000Z',
  ...extra,
});

let sira = 0;
const ucus = (
  aircraft: string,
  durationMin: number,
  date = '2026-12-05',
  createdAt = '2026-12-05T12:00:00.000Z',
): Flight => ({
  id: `f${++sira}`,
  date,
  pilot: 'Ayşe',
  aircraft,
  durationMin,
  mission: 'test',
  battery: '',
  note: '',
  checklistAt: null,
  createdAt,
});

const taslak = (extra: Partial<AircraftDraft> = {}): AircraftDraft => ({
  name: 'VTOL-1',
  type: 'vtol',
  interval: '10',
  ...extra,
});

describe('validateAircraftField', () => {
  it('ad zorunlu, en çok 24 karakter ve filo içinde tekil', () => {
    expect(validateAircraftField('name', taslak({ name: '  ' }), [])).toBe('Uçak adını girin.');
    expect(validateAircraftField('name', taslak({ name: 'x'.repeat(UCAK.ad + 1) }), [])).toBe(
      'En fazla 24 karakter girebilirsiniz.',
    );
    expect(validateAircraftField('name', taslak({ name: ' vtol-1 ' }), [ucak('VTOL-1')])).toBe(
      'Bu adla bir uçak zaten var.',
    );
    expect(validateAircraftField('name', taslak(), [ucak('VTOL-2')])).toBeNull();
  });

  it('tip listedeki tiplerden biri olmalı', () => {
    expect(validateAircraftField('type', taslak({ type: 'balon' }), [])).toBe('Uçak tipini seçin.');
    expect(validateAircraftField('type', taslak({ type: 'sabit-kanat' }), [])).toBeNull();
  });

  it('bakım aralığı 1–500 saat arasında tam sayı olmalı', () => {
    const hata = (interval: string) => validateAircraftField('interval', taslak({ interval }), []);
    expect(hata('')).toBe('Bakım aralığını girin.');
    expect(hata('2,5')).toBe('Bakım aralığını saat olarak tam sayıyla girin.');
    expect(hata('0')).toBe('Bakım aralığı 1–500 saat arasında olmalı.');
    expect(hata('501')).toBe('Bakım aralığı 1–500 saat arasında olmalı.');
    expect(hata(' 25 ')).toBeNull();
  });
});

describe('validateAircraftDraft', () => {
  it('geçerli taslağı temizlenmiş değerlere çevirir', () => {
    expect(validateAircraftDraft(taslak({ name: '  VTOL   1 ', interval: ' 12 ' }), [])).toEqual({
      ok: true,
      value: { name: 'VTOL 1', type: 'vtol', intervalHours: 12 },
    });
  });

  it('bütün hataları birlikte döndürür', () => {
    expect(validateAircraftDraft({ name: '', type: '', interval: '' }, [])).toEqual({
      ok: false,
      errors: {
        name: 'Uçak adını girin.',
        type: 'Uçak tipini seçin.',
        interval: 'Bakım aralığını girin.',
      },
    });
  });
});

describe('isAfterMaintenance', () => {
  // 5 Aralık 10:00 UTC; hem UTC hem İstanbul saatinde aynı gün.
  const bakim = '2026-12-05T10:00:00.000Z';

  it('hiç bakım yoksa her uçuş sayılır', () => {
    expect(isAfterMaintenance(ucus('A', 10, '2020-01-01'), null)).toBe(true);
  });

  it('bakım gününden önceki uçuş sayılmaz, sonraki sayılır', () => {
    expect(isAfterMaintenance(ucus('A', 10, '2026-12-04', '2026-12-06T09:00:00.000Z'), bakim)).toBe(
      false,
    );
    expect(isAfterMaintenance(ucus('A', 10, '2026-12-06', '2026-12-01T09:00:00.000Z'), bakim)).toBe(
      true,
    );
  });

  it('bakım günündeki uçuşta kayıt zamanına bakılır', () => {
    expect(isAfterMaintenance(ucus('A', 10, '2026-12-05', '2026-12-05T09:59:00.000Z'), bakim)).toBe(
      false,
    );
    expect(isAfterMaintenance(ucus('A', 10, '2026-12-05', '2026-12-05T10:01:00.000Z'), bakim)).toBe(
      true,
    );
  });
});

describe('maintenanceHealth', () => {
  it('aralığın %80’inde yaklaşıyor, aralık dolunca bakım zamanı', () => {
    expect(maintenanceHealth(479, 10)).toBe('uygun');
    expect(maintenanceHealth(480, 10)).toBe('yakin');
    expect(maintenanceHealth(599, 10)).toBe('yakin');
    expect(maintenanceHealth(600, 10)).toBe('zamani');
    expect(maintenanceHealth(900, 10)).toBe('zamani');
  });
});

describe('aircraftStatus', () => {
  it('uçuşları adla eşler; toplamı ve bakımdan beri süreyi ayrı tutar', () => {
    const a = ucak('VTOL-1', { lastMaintenance: '2026-12-05T10:00:00.000Z' });
    const ucuslar = [
      ucus('vtol-1', 300, '2026-12-03'),
      ucus('VTOL-1', 25, '2026-12-09'),
      ucus(' VTOL-1 ', 200, '2026-12-08'),
      ucus('Quad-F4', 50, '2026-12-10'),
    ];
    expect(aircraftStatus(a, ucuslar)).toEqual({
      aircraft: a,
      flightsSince: 2,
      minutesSince: 225,
      totalFlights: 3,
      totalMinutes: 525,
      lastFlight: '2026-12-09',
      health: 'uygun',
      usage: 0.375,
      remainingMin: 375,
    });
  });

  it('hiç uçmamış uçak', () => {
    const s = aircraftStatus(ucak('VTOL-1'), []);
    expect(s).toMatchObject({ flightsSince: 0, minutesSince: 0, lastFlight: null, usage: 0 });
    expect(s.remainingMin).toBe(600);
  });

  it('aralık aşılınca kullanım 1’de kırpılır, kalan negatif olur', () => {
    const s = aircraftStatus(ucak('VTOL-1', { intervalHours: 1 }), [ucus('VTOL-1', 95)]);
    expect(s).toMatchObject({ health: 'zamani', usage: 1, remainingMin: -35 });
  });
});

describe('aircraftStatuses ve maintenanceSummary', () => {
  it('ada göre doğal sırayla döndürür ve durumları sayar', () => {
    const liste = [
      ucak('VTOL-10', { intervalHours: 1 }),
      ucak('VTOL-2', { intervalHours: 1 }),
      ucak('Alfa'),
    ];
    const durumlar = aircraftStatuses(liste, [ucus('VTOL-10', 60), ucus('VTOL-2', 50)]);
    expect(durumlar.map((s) => [s.aircraft.name, s.health])).toEqual([
      ['Alfa', 'uygun'],
      ['VTOL-2', 'yakin'],
      ['VTOL-10', 'zamani'],
    ]);
    expect(maintenanceSummary(durumlar)).toEqual({ toplam: 3, yakin: 1, zamani: 1 });
  });

  it('sortAircraft girdiyi değiştirmez', () => {
    const liste = [ucak('B'), ucak('a')];
    expect(sortAircraft(liste).map((a) => a.name)).toEqual(['a', 'B']);
    expect(liste.map((a) => a.name)).toEqual(['B', 'a']);
  });
});

describe('formatRemaining', () => {
  it('kalan, dolan ve aşılan süreyi yazar', () => {
    expect(formatRemaining(100)).toBe('Bakıma 1 sa 40 dk kaldı');
    expect(formatRemaining(0)).toBe('Bakım aralığı doldu');
    expect(formatRemaining(-35)).toBe('Aralık 35 dk aşıldı');
  });
});

describe('setMaintenance', () => {
  it('yalnızca seçilen uçağın bakım zamanını değiştirir', () => {
    const liste = [ucak('A'), ucak('B')];
    const sonra = setMaintenance(liste, 'id-B', '2026-12-11T06:30:00.000Z');
    expect(sonra[0]).toBe(liste[0]);
    expect(sonra[1]?.lastMaintenance).toBe('2026-12-11T06:30:00.000Z');
    expect(setMaintenance(sonra, 'id-B', null)[1]?.lastMaintenance).toBeNull();
  });
});

describe('findAircraft ve aircraftHint', () => {
  const liste = [ucak('VTOL-1', { intervalHours: 1 })];

  it('adı büyük/küçük harf ve boşluktan bağımsız bulur', () => {
    expect(findAircraft(liste, '  vtol-1')?.name).toBe('VTOL-1');
    expect(findAircraft(liste, ' ')).toBeUndefined();
    expect(aircraftKey(' vtol  1 ')).toBe('VTOL 1');
  });

  it('boş metinde veya filo boşken not göstermez', () => {
    expect(aircraftHint(liste, [], '  ')).toEqual({ tur: 'yok' });
    expect(aircraftHint([], [], 'VTOL-1')).toEqual({ tur: 'yok' });
  });

  it('kayıtsız uçağı ve kayıtlı uçağın bakım durumunu bildirir', () => {
    expect(aircraftHint(liste, [], ' X9 ')).toEqual({ tur: 'kayitsiz', ad: 'X9' });
    const ipucu = aircraftHint(liste, [ucus('VTOL-1', 50)], 'vtol-1');
    expect(ipucu.tur === 'kayitli' && ipucu.status.health).toBe('yakin');
  });
});

describe('typeName', () => {
  it('tip kimliğini görünen ada çevirir', () => {
    expect(typeName('sabit-kanat')).toBe('Sabit kanat');
    expect(typeName('vtol')).toBe('VTOL');
  });
});

describe('sanitizeAircraft', () => {
  it('dizi olmayan veride null döner', () => {
    expect(sanitizeAircraft({})).toBeNull();
  });

  it('bozuk kayıtları ve tekrar eden kimlik/adları atar', () => {
    const iyi = ucak('VTOL-1', { lastMaintenance: '2026-12-05T10:00:00.000Z' });
    const sonuc = sanitizeAircraft([
      iyi,
      { ...iyi, name: 'Başka' }, // aynı kimlik
      { ...iyi, id: 'x', name: 'vtol-1' }, // aynı ad
      { ...iyi, id: 'y', name: '  ' },
      { ...iyi, id: 'z', name: 'Z', type: 'balon' },
      { ...iyi, id: 'w', name: 'W', intervalHours: 0 },
      { ...iyi, id: 'v', name: 'V', intervalHours: 2.5 },
      { ...iyi, id: 'u', name: 'U', lastMaintenance: 'dün' },
      { ...iyi, id: 't', name: 'T', createdAt: 5 },
      { ...iyi, id: '', name: 'S' },
      null,
      'metin',
      ucak('Quad-F4'),
    ]);
    expect(sonuc?.map((a) => a.name)).toEqual(['VTOL-1', 'Quad-F4']);
  });
});
