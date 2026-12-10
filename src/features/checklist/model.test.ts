import { describe, expect, it } from 'vitest';
import { VARSAYILAN_LISTE } from './data';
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

describe('varsayılan liste', () => {
  it('benzersiz madde kimliklerine sahip ve hem zorunlu hem önerilen madde içerir', () => {
    const items = allItems(VARSAYILAN_LISTE);
    expect(new Set(items.map((i) => i.id)).size).toBe(items.length);
    expect(items.some((i) => i.required)).toBe(true);
    expect(items.some((i) => !i.required)).toBe(true);
    for (const group of VARSAYILAN_LISTE) expect(group.items.length).toBeGreaterThan(0);
  });
});

describe('ilerleme', () => {
  it('boş listede hiçbir şey işaretli değildir', () => {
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

describe('sanitize (KK-1.5: kalıcı veriyi güvenle geri yükleme)', () => {
  it('geçerli veriyi olduğu gibi kabul eder', () => {
    const raw = { checked: ['z1', 'z2'], confirmedAt: SIMDI.toISOString() };
    expect(sanitize(raw, LISTE)).toEqual(raw);
  });

  it('nesne olmayan veya listesiz veriyi reddeder', () => {
    for (const raw of [null, 42, 'metin', {}, { checked: 'z1' }]) {
      expect(sanitize(raw, LISTE)).toBeNull();
    }
  });

  it('bilinmeyen, tekrarlı ve metin olmayan kimlikleri temizler', () => {
    const s = sanitize({ checked: ['z1', 'z1', 'eski-madde', 7], confirmedAt: null }, LISTE);
    expect(s).toEqual({ checked: ['z1'], confirmedAt: null });
  });

  it('bozuk tarihli veya zorunluları eksik onayı düşürür', () => {
    expect(sanitize({ checked: ['z1', 'z2'], confirmedAt: 'dün' }, LISTE)?.confirmedAt).toBeNull();
    expect(
      sanitize({ checked: ['z1'], confirmedAt: SIMDI.toISOString() }, LISTE)?.confirmedAt,
    ).toBeNull();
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
