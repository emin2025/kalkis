import { describe, expect, it } from 'vitest';
import { VARSAYILAN_LISTE } from '../checklist/data';
import type { ChecklistGroup, ChecklistState } from '../checklist/model';
import type { Flight } from '../flightlog/model';
import { durumSeridi, listeSayilari, sayacDegeri, type DurumKalemi } from './model';

const LISTE: ChecklistGroup[] = [
  {
    id: 'a',
    title: 'A',
    items: [
      { id: 'z1', label: 'Zorunlu 1', required: true },
      { id: 'o1', label: 'Önerilen 1', required: false },
    ],
  },
  { id: 'b', title: 'B', items: [{ id: 'z2', label: 'Zorunlu 2', required: true }] },
];

const SIMDI = new Date('2026-12-11T09:30:00+03:00');

let sira = 0;
const ucus = (degisiklik: Partial<Flight> = {}): Flight => ({
  id: `u${++sira}`,
  date: '2026-12-11',
  pilot: 'Ayşe',
  aircraft: 'VTOL-1',
  durationMin: 10,
  mission: 'test',
  battery: '',
  note: '',
  checklistAt: null,
  createdAt: `2026-12-11T06:00:${String(sira).padStart(2, '0')}.000Z`,
  ...degisiklik,
});

const kalem = (seridi: DurumKalemi[], kod: DurumKalemi['kod']): DurumKalemi => {
  const bulunan = seridi.find((k) => k.kod === kod);
  if (!bulunan) throw new Error(`kalem yok: ${kod}`);
  return bulunan;
};

describe('durumSeridi (KK-20.2)', () => {
  it('boş veride sıfır ilerleme, bekleyen onay ve boş defter gösterir', () => {
    const seridi = durumSeridi({ type: 'vtol', checked: [], confirmedAt: null }, LISTE, [], SIMDI);

    expect(seridi.map((k) => k.kod)).toEqual(['kontrol', 'onay', 'ucus', 'sure', 'son']);
    expect(kalem(seridi, 'kontrol')).toMatchObject({ deger: '0/3', sayi: 0, ton: 'notr' });
    expect(kalem(seridi, 'onay')).toMatchObject({ deger: 'Bekliyor', ton: 'uyari' });
    expect(kalem(seridi, 'ucus')).toMatchObject({ deger: '0', sayi: 0 });
    expect(kalem(seridi, 'sure').deger).toBe('0 dk');
    expect(kalem(seridi, 'son').deger).toBe('—');
  });

  it('kısmi ilerlemeyi işaretli madde sayısıyla verir', () => {
    const seridi = durumSeridi(
      { type: 'vtol', checked: ['z1', 'o1'], confirmedAt: null },
      LISTE,
      [],
      SIMDI,
    );
    expect(kalem(seridi, 'kontrol')).toMatchObject({ deger: '2/3', sayi: 2, ton: 'notr' });
  });

  it('geçerli onayın saatini gösterir ve kalemleri olumlu tona çeker', () => {
    const kontrol: ChecklistState = {
      type: 'vtol',
      checked: ['z1', 'z2'],
      confirmedAt: '2026-12-11T06:15:00.000Z',
    };
    const seridi = durumSeridi(kontrol, LISTE, [], SIMDI);
    expect(kalem(seridi, 'onay')).toMatchObject({ deger: '09:15', ton: 'ok' });
    expect(kalem(seridi, 'kontrol').ton).toBe('ok');
  });

  it('zorunlu madde eksilmişse kayıtlı onay saati gösterilmez', () => {
    const kontrol: ChecklistState = {
      type: 'vtol',
      checked: ['z1'],
      confirmedAt: '2026-12-11T06:15:00.000Z',
    };
    const seridi = durumSeridi(kontrol, LISTE, [], SIMDI);
    expect(kalem(seridi, 'onay')).toMatchObject({ deger: 'Bekliyor', ton: 'uyari' });
  });

  it('uçuş sayısını, toplam süreyi ve en yeni uçuşun tarihini verir', () => {
    const ucuslar = [
      ucus({ date: '2026-12-02', durationMin: 25 }),
      ucus({ date: '2026-12-09', durationMin: 50 }),
      ucus({ date: '2026-12-05', durationMin: 14 }),
    ];
    const seridi = durumSeridi(
      { type: 'vtol', checked: [], confirmedAt: null },
      LISTE,
      ucuslar,
      SIMDI,
    );
    expect(kalem(seridi, 'ucus')).toMatchObject({ deger: '3', sayi: 3 });
    expect(kalem(seridi, 'sure').deger).toBe('1 sa 29 dk');
    expect(kalem(seridi, 'son').deger).toBe('9 Ara');
  });
});

describe('listeSayilari', () => {
  it('madde, zorunlu madde ve grup sayısını listeden türetir', () => {
    expect(listeSayilari(LISTE)).toEqual({ madde: 3, zorunlu: 2, grup: 2 });
  });

  it('varsayılan liste: 22 madde, 15 zorunlu, 5 grup', () => {
    expect(listeSayilari(VARSAYILAN_LISTE)).toEqual({ madde: 22, zorunlu: 15, grup: 5 });
  });
});

describe('sayacDegeri', () => {
  it('uçlarda kesin değer verir', () => {
    expect(sayacDegeri(22, -1)).toBe(0);
    expect(sayacDegeri(22, 0)).toBe(0);
    expect(sayacDegeri(22, 1)).toBe(22);
    expect(sayacDegeri(22, 1.5)).toBe(22);
  });

  it('yavaşlayarak artar: yolun yarısında hedefin yarısını geçmiş olur', () => {
    const yari = sayacDegeri(100, 0.5);
    expect(yari).toBeGreaterThan(50);
    expect(yari).toBeLessThan(100);
  });

  it('hiçbir zaman geri gitmez', () => {
    let onceki = 0;
    for (let i = 0; i <= 20; i++) {
      const deger = sayacDegeri(15, i / 20);
      expect(deger).toBeGreaterThanOrEqual(onceki);
      onceki = deger;
    }
  });
});
