import { describe, expect, it } from 'vitest';
import { VARSAYILAN_LISTE, VARSAYILAN_SABLONLAR } from './data';
import {
  allItems,
  canConfirm,
  confirm,
  emptyState,
  formatConfirmedAt,
  groupProgress,
  isConfirmed,
  missingRequired,
  progress,
  reconcile,
  sanitize,
  setChecked,
  type ChecklistGroup,
  type ChecklistState,
} from './model';

const LISTE: ChecklistGroup[] = [
  {
    id: 'a',
    title: 'A',
    items: [
      { id: 'z1', label: 'Zorunlu 1', required: true },
      { id: 'o1', label: 'Önerilen 1', required: false },
    ],
  },
  {
    id: 'b',
    title: 'B',
    items: [{ id: 'z2', label: 'Zorunlu 2', required: true }],
  },
];

const SIMDI = new Date('2026-12-11T09:30:00+03:00');

function isaretle(state: ChecklistState, ...ids: string[]): ChecklistState {
  return ids.reduce((s, id) => setChecked(s, LISTE, id, true), state);
}

describe('hazır listeler', () => {
  it.each(Object.entries(VARSAYILAN_SABLONLAR))(
    '%s: benzersiz madde kimlikleri, hem zorunlu hem önerilen madde, boş grup yok',
    (_tip, gruplar) => {
      const items = allItems(gruplar);
      expect(new Set(items.map((i) => i.id)).size).toBe(items.length);
      expect(new Set(gruplar.map((g) => g.id)).size).toBe(gruplar.length);
      expect(items.some((i) => i.required)).toBe(true);
      expect(items.some((i) => !i.required)).toBe(true);
      for (const group of gruplar) expect(group.items.length).toBeGreaterThan(0);
      // Madde adı sınırı (60) hazır listelerde de geçerlidir.
      for (const i of items) expect(i.label.length).toBeLessThanOrEqual(60);
    },
  );

  it('VTOL listesi v0.1.0 ortak listesiyle aynıdır; eski işaretler bozulmaz', () => {
    expect(VARSAYILAN_SABLONLAR.vtol).toBe(VARSAYILAN_LISTE);
    const items = allItems(VARSAYILAN_LISTE);
    expect([items.length, items.filter((i) => i.required).length]).toEqual([22, 15]);
  });

  it('tipler birbirinden farklı maddeler içerir (KK-8.1)', () => {
    const ad = (tip: keyof typeof VARSAYILAN_SABLONLAR) =>
      allItems(VARSAYILAN_SABLONLAR[tip]).map((i) => i.label);
    expect(ad('multikopter')).toContain('Pervane yönleri motorlarla eşleşiyor');
    expect(ad('sabit-kanat')).toContain('Ağırlık merkezi doğru');
    expect(ad('vtol')).not.toContain('Ağırlık merkezi doğru');
    expect(ad('multikopter')).not.toContain('Gövde ve kanat bağlantıları kilitli');
  });
});

describe('ilerleme', () => {
  it('boş listede hiçbir şey işaretli değildir', () => {
    expect(emptyState()).toEqual({ type: 'vtol', checked: [], confirmedAt: null });
    expect(emptyState('sabit-kanat').type).toBe('sabit-kanat');
    expect(progress(emptyState(), LISTE)).toEqual({
      done: 0,
      total: 3,
      requiredDone: 0,
      requiredTotal: 2,
    });
  });

  it('işaretlenen maddeleri toplamda ve grupta sayar (KK-1.2)', () => {
    const s = isaretle(emptyState(), 'z1', 'o1');
    expect(progress(s, LISTE)).toMatchObject({ done: 2, requiredDone: 1 });
    expect(groupProgress(s, LISTE[0]!)).toEqual({ done: 2, total: 2 });
    expect(groupProgress(s, LISTE[1]!)).toEqual({ done: 0, total: 1 });
  });
});

describe('setChecked', () => {
  it('aynı maddeyi iki kez işaretlemek durumu değiştirmez', () => {
    const s = isaretle(emptyState(), 'z1');
    expect(setChecked(s, LISTE, 'z1', true)).toBe(s);
  });

  it('bilinmeyen madde kimliğini yok sayar', () => {
    const s = emptyState();
    expect(setChecked(s, LISTE, 'yok', true)).toBe(s);
  });

  it('işareti kaldırır', () => {
    const s = setChecked(isaretle(emptyState(), 'z1'), LISTE, 'z1', false);
    expect(s.checked).toEqual([]);
  });
});

describe('uçuşa hazır onayı', () => {
  it('zorunlu madde eksikken onay verilemez ve eksikler döner (KK-1.3)', () => {
    const s = isaretle(emptyState(), 'z1', 'o1');
    expect(canConfirm(s, LISTE)).toBe(false);
    const result = confirm(s, LISTE, SIMDI);
    expect(result.ok).toBe(false);
    if (!result.ok) expect(result.missing.map((i) => i.id)).toEqual(['z2']);
  });

  it('tüm zorunlular tamamsa onay verilir; önerilen madde engellemez (KK-1.4)', () => {
    const s = isaretle(emptyState(), 'z1', 'z2');
    expect(missingRequired(s, LISTE)).toEqual([]);
    const result = confirm(s, LISTE, SIMDI);
    expect(result.ok).toBe(true);
    if (result.ok) {
      expect(result.state.confirmedAt).toBe(SIMDI.toISOString());
      expect(isConfirmed(result.state, LISTE)).toBe(true);
    }
  });

  it('onaydan sonra zorunlu madde geri alınırsa onay da geri alınır', () => {
    const result = confirm(isaretle(emptyState(), 'z1', 'z2'), LISTE, SIMDI);
    if (!result.ok) throw new Error('onay bekleniyordu');
    const s = setChecked(result.state, LISTE, 'z2', false);
    expect(s.confirmedAt).toBeNull();
    expect(isConfirmed(s, LISTE)).toBe(false);
  });

  it('onaydan sonra önerilen madde değişirse onay korunur', () => {
    const result = confirm(isaretle(emptyState(), 'z1', 'z2', 'o1'), LISTE, SIMDI);
    if (!result.ok) throw new Error('onay bekleniyordu');
    const s = setChecked(result.state, LISTE, 'o1', false);
    expect(s.confirmedAt).toBe(SIMDI.toISOString());
  });
});

describe('reconcile (liste değişince onay)', () => {
  const onayli = (): ChecklistState => {
    const r = confirm(isaretle(emptyState(), 'z1', 'z2'), LISTE, SIMDI);
    if (!r.ok) throw new Error('onay bekleniyordu');
    return r.state;
  };

  it('yeni zorunlu madde eklenince onayı kalıcı olarak düşürür', () => {
    const genis: ChecklistGroup[] = [
      ...LISTE,
      { id: 'c', title: 'C', items: [{ id: 'z3', label: 'Zorunlu 3', required: true }] },
    ];
    const s = reconcile(onayli(), genis);
    expect(s.confirmedAt).toBeNull();
    // Eksik madde sonradan işaretlense de eski onay geri gelmez.
    expect(isConfirmed(setChecked(s, genis, 'z3', true), genis)).toBe(false);
  });

  it('onay hâlâ geçerliyse ya da hiç onay yoksa durumu aynen döndürür', () => {
    const s = onayli();
    expect(reconcile(s, LISTE)).toBe(s);
    const bos = emptyState();
    expect(reconcile(bos, LISTE)).toBe(bos);
  });
});

describe('sanitize (KK-1.5: kalıcı veriyi güvenle geri yükleme)', () => {
  const sablon = (): ChecklistGroup[] => LISTE;

  it('geçerli veriyi olduğu gibi kabul eder', () => {
    const raw = { type: 'multikopter', checked: ['z1', 'z2'], confirmedAt: SIMDI.toISOString() };
    expect(sanitize(raw, sablon)).toEqual(raw);
  });

  it('nesne olmayan veya listesiz veriyi reddeder', () => {
    for (const raw of [null, 42, 'metin', {}, { checked: 'z1' }]) {
      expect(sanitize(raw, sablon)).toBeNull();
    }
  });

  it('bilinmeyen, tekrarlı ve metin olmayan kimlikleri temizler', () => {
    const s = sanitize(
      { type: 'vtol', checked: ['z1', 'z1', 'eski-madde', 7], confirmedAt: null },
      sablon,
    );
    expect(s).toEqual({ type: 'vtol', checked: ['z1'], confirmedAt: null });
  });

  it('bozuk tarihli veya zorunluları eksik onayı düşürür', () => {
    expect(sanitize({ checked: ['z1', 'z2'], confirmedAt: 'dün' }, sablon)?.confirmedAt).toBeNull();
    expect(
      sanitize({ checked: ['z1'], confirmedAt: SIMDI.toISOString() }, sablon)?.confirmedAt,
    ).toBeNull();
  });

  it('tipsiz (v0.1.0) veya tanınmayan tipli kaydı VTOL listesiyle okur', () => {
    const istenen: string[] = [];
    const izle = (tip: string): ChecklistGroup[] => (istenen.push(tip), LISTE);
    expect(sanitize({ checked: ['z1'], confirmedAt: null }, izle)?.type).toBe('vtol');
    expect(sanitize({ type: 'balon', checked: [], confirmedAt: null }, izle)?.type).toBe('vtol');
    expect(sanitize({ type: 7, checked: [], confirmedAt: null }, izle)?.type).toBe('vtol');
    expect(sanitize({ type: 'sabit-kanat', checked: [], confirmedAt: null }, izle)?.type).toBe(
      'sabit-kanat',
    );
    // İşaretler, kaydın kendi tipinin listesine göre süzülür.
    expect(istenen).toEqual(['vtol', 'vtol', 'vtol', 'sabit-kanat']);
  });
});

describe('formatConfirmedAt', () => {
  it('bugünkü onayı yalnızca saatle gösterir', () => {
    expect(formatConfirmedAt('2026-12-11T09:05:00+03:00', SIMDI)).toMatch(/09[.:]05/);
  });

  it('önceki günlerdeki onayı gün ve ayla gösterir', () => {
    const metin = formatConfirmedAt('2026-12-10T23:41:00+03:00', SIMDI);
    expect(metin).toMatch(/10/);
    expect(metin).toMatch(/Ara/);
  });
});
