import { describe, expect, it } from 'vitest';
import { VARSAYILAN_SABLONLAR } from './data';
import { allItems, type ChecklistGroup } from './model';
import {
  addItem,
  isDefaultTemplate,
  removeItem,
  resetTemplate,
  restoreItem,
  sanitizeTemplates,
  setRequired,
  templateFor,
  validateItemLabel,
  type Templates,
} from './templates';

const BOS: Templates = {};
const YENI = { id: 'ozel-1', label: '  Paraşüt   pimi takılı ', required: false };

const maddeler = (t: Templates, tip: 'multikopter' | 'vtol' | 'sabit-kanat' = 'vtol') =>
  allItems(templateFor(t, tip));
const bul = (t: Templates, id: string, tip: 'multikopter' | 'vtol' | 'sabit-kanat' = 'vtol') =>
  maddeler(t, tip).find((i) => i.id === id);

describe('templateFor ve hazır listeler', () => {
  it('değiştirilmemiş tip hazır listeyi kullanır (KK-8.1)', () => {
    expect(templateFor(BOS, 'sabit-kanat')).toBe(VARSAYILAN_SABLONLAR['sabit-kanat']);
    expect(isDefaultTemplate(BOS, 'multikopter')).toBe(true);
  });
});

describe('addItem (KK-8.2)', () => {
  it('maddeyi grubun sonuna, adı temizlenmiş olarak ekler; yalnız o tip değişir', () => {
    const t = addItem(BOS, 'vtol', 'govde', YENI);
    const govde = templateFor(t, 'vtol')[0];
    expect(govde?.items.at(-1)).toEqual({
      id: 'ozel-1',
      label: 'Paraşüt pimi takılı',
      required: false,
    });
    expect(maddeler(t)).toHaveLength(23);
    expect(isDefaultTemplate(t, 'vtol')).toBe(false);
    expect(t.multikopter).toBeUndefined();
    expect(templateFor(t, 'multikopter')).toBe(VARSAYILAN_SABLONLAR.multikopter);
  });

  it('bilinmeyen grup veya kullanılan kimlik hiçbir şeyi değiştirmez', () => {
    expect(addItem(BOS, 'vtol', 'yok', YENI)).toBe(BOS);
    expect(addItem(BOS, 'vtol', 'govde', { ...YENI, id: 'pervane' })).toBe(BOS);
  });
});

describe('removeItem ve restoreItem (KK-8.2)', () => {
  it('maddeyi siler ve yerini bildirir; geri al aynı yere koyar', () => {
    const { templates, removed } = removeItem(BOS, 'vtol', 'video');
    expect(bul(templates, 'video')).toBeUndefined();
    expect(maddeler(templates)).toHaveLength(21);
    expect(removed).toMatchObject({
      type: 'vtol',
      groupId: 'kumanda',
      index: 3,
      item: { id: 'video', label: 'Video bağlantısı net' },
    });

    const geri = restoreItem(templates, removed!);
    expect(templateFor(geri, 'vtol')).toEqual(VARSAYILAN_SABLONLAR.vtol);
    // Hazır listeye eşit olan şablon saklanmaz.
    expect(geri).toEqual({});
  });

  it('ortadaki maddeyi eski sırasına koyar', () => {
    const { templates, removed } = removeItem(BOS, 'vtol', 'motor-kol');
    const geri = restoreItem(addItem(templates, 'vtol', 'govde', YENI), removed!);
    expect(templateFor(geri, 'vtol')[0]?.items.map((i) => i.id)).toEqual([
      'pervane',
      'motor-kol',
      'govde-kilit',
      'kontrol-yuzey',
      'ozel-1',
    ]);
  });

  it('bilinmeyen madde silinmez; zaten var olan madde iki kez geri gelmez', () => {
    expect(removeItem(BOS, 'vtol', 'yok')).toEqual({ templates: BOS, removed: null });
    const { removed } = removeItem(BOS, 'vtol', 'video');
    expect(restoreItem(BOS, removed!)).toBe(BOS);
  });

  it('grubu artık olmayan madde geri gelmez', () => {
    const { removed } = removeItem(BOS, 'vtol', 'video');
    const t: Templates = { vtol: [{ id: 'baska', title: 'Başka', items: [] }] };
    expect(restoreItem(t, removed!)).toBe(t);
  });
});

describe('setRequired (KK-8.2)', () => {
  it('maddeyi zorunlu veya önerilen yapar', () => {
    const t = setRequired(BOS, 'vtol', 'video', true);
    expect(bul(t, 'video')?.required).toBe(true);
    expect(maddeler(t).filter((i) => i.required)).toHaveLength(16);
    expect(setRequired(t, 'vtol', 'video', false)).toEqual({});
  });

  it('aynı değer veya bilinmeyen madde hiçbir şeyi değiştirmez', () => {
    expect(setRequired(BOS, 'vtol', 'video', false)).toBe(BOS);
    expect(setRequired(BOS, 'vtol', 'yok', true)).toBe(BOS);
  });
});

describe('resetTemplate ve isDefaultTemplate', () => {
  it('değiştirilmiş tipi hazır listeye döndürür; diğer tiplere dokunmaz', () => {
    const t = addItem(addItem(BOS, 'vtol', 'govde', YENI), 'multikopter', 'saha', {
      ...YENI,
      id: 'ozel-2',
    });
    const sifir = resetTemplate(t, 'vtol');
    expect(isDefaultTemplate(sifir, 'vtol')).toBe(true);
    expect(isDefaultTemplate(sifir, 'multikopter')).toBe(false);
    expect(resetTemplate(BOS, 'vtol')).toBe(BOS);
  });

  it('içeriği hazır listeyle aynı olan kayıt varsayılan sayılır', () => {
    const kopya: Templates = {
      vtol: JSON.parse(JSON.stringify(VARSAYILAN_SABLONLAR.vtol)) as ChecklistGroup[],
    };
    expect(isDefaultTemplate(kopya, 'vtol')).toBe(true);
  });
});

describe('validateItemLabel', () => {
  const liste = VARSAYILAN_SABLONLAR.vtol;

  it('geçerli adı kabul eder', () => {
    expect(validateItemLabel('Paraşüt pimi takılı', liste)).toBeNull();
  });

  it('boş, uzun veya listede olan adı reddeder', () => {
    expect(validateItemLabel('   ', liste)).toBe('Madde adını girin.');
    expect(validateItemLabel('a'.repeat(61), liste)).toBe('En fazla 60 karakter girebilirsiniz.');
    expect(validateItemLabel('a'.repeat(60), liste)).toBeNull();
    expect(validateItemLabel('  gözcü   HAZIR ', liste)).toBe('Bu madde listede zaten var.');
  });
});

describe('sanitizeTemplates (kalıcı veri)', () => {
  it('nesne olmayan veriyi reddeder', () => {
    for (const raw of [null, 42, 'metin', []]) expect(sanitizeTemplates(raw)).toBeNull();
  });

  it('geçerli şablonu aynen okur; bozuk tipi hazır listeye bırakır', () => {
    const vtol = templateFor(addItem(BOS, 'vtol', 'govde', YENI), 'vtol');
    const t = sanitizeTemplates({ vtol, multikopter: 'bozuk', 'sabit-kanat': [], balon: vtol });
    expect(t).toEqual({ vtol });
    expect(sanitizeTemplates(JSON.parse(JSON.stringify({ vtol })))).toEqual({ vtol });
  });

  it('hazır listeyle aynı kaydı saklamaz', () => {
    expect(sanitizeTemplates({ vtol: VARSAYILAN_SABLONLAR.vtol })).toEqual({});
  });

  it('bozuk grupları ve maddeleri atar, tekrarlanan kimliği bir kez alır, metni temizler', () => {
    const t = sanitizeTemplates({
      vtol: [
        null,
        'grup',
        { id: '', title: 'Adsız', items: [] },
        { id: 'x', title: 'Maddesiz' },
        {
          id: 'a',
          title: '  Gövde  ',
          items: [
            { id: 'm1', label: ' Bir ', hint: '  ipucu ', required: true },
            { id: 'm2', label: 'İki', hint: '   ', required: false },
            { id: 'm1', label: 'Tekrar', required: false },
            { id: 'm3', label: '', required: false },
            { id: 'm4', label: 'a'.repeat(61), required: false },
            { id: 'm5', label: 'Beş', required: 'evet' },
            { id: 7, label: 'Yedi', required: true },
            null,
          ],
        },
        { id: 'a', title: 'Aynı grup', items: [] },
        { id: 'b', title: 'Boş grup', items: [] },
      ],
    });
    expect(t).toEqual({
      vtol: [
        {
          id: 'a',
          title: 'Gövde',
          items: [
            { id: 'm1', label: 'Bir', hint: 'ipucu', required: true },
            { id: 'm2', label: 'İki', required: false },
          ],
        },
        { id: 'b', title: 'Boş grup', items: [] },
      ],
    });
  });
});
