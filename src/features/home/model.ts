/**
 * Ana sayfanın saf iş mantığı — DOM'dan bağımsız, birim testleriyle doğrulanır.
 * Durum şeridi, takımın gerçek verisinden (kontrol listesi + uçuş defteri) üretilir.
 */
import {
  allItems,
  formatConfirmedAt,
  isConfirmed,
  progress,
  type ChecklistGroup,
  type ChecklistState,
} from '../checklist/model';
import { dateParts, formatDuration, sortFlights, totals, type Flight } from '../flightlog/model';

export type DurumTonu = 'ok' | 'uyari' | 'notr';
export type DurumKodu = 'kontrol' | 'onay' | 'ucus' | 'sure' | 'son';

export interface DurumKalemi {
  /** Test ve stil kancası. */
  kod: DurumKodu;
  etiket: string;
  deger: string;
  /** Değer tek bir sayıyla başlıyorsa o sayı; sayaç animasyonu bunu kullanır. */
  sayi?: number;
  ton: DurumTonu;
}

/** Ana sayfadaki durum şeridinin kalemleri; sıra ekrandaki sıradır. */
export function durumSeridi(
  kontrol: ChecklistState,
  gruplar: readonly ChecklistGroup[],
  ucuslar: readonly Flight[],
  now: Date,
): DurumKalemi[] {
  const ilerleme = progress(kontrol, gruplar);
  // Onay yalnızca zorunlular hâlâ tamamsa geçerlidir; değilse zaman gösterilmez.
  const onayZamani = isConfirmed(kontrol, gruplar) ? kontrol.confirmedAt : null;
  const onayli = onayZamani !== null;
  const toplam = totals(ucuslar);
  const son = sortFlights(ucuslar)[0];
  const sonParcalar = son ? dateParts(son.date) : null;

  return [
    {
      kod: 'kontrol',
      etiket: 'Kontrol listesi',
      deger: `${ilerleme.done}/${ilerleme.total}`,
      sayi: ilerleme.done,
      ton: onayli ? 'ok' : 'notr',
    },
    {
      kod: 'onay',
      etiket: 'Uçuşa hazır',
      deger: onayZamani ? formatConfirmedAt(onayZamani, now) : 'Bekliyor',
      ton: onayli ? 'ok' : 'uyari',
    },
    {
      kod: 'ucus',
      etiket: 'Uçuş',
      deger: String(toplam.count),
      sayi: toplam.count,
      ton: 'notr',
    },
    { kod: 'sure', etiket: 'Toplam süre', deger: formatDuration(toplam.minutes), ton: 'notr' },
    {
      kod: 'son',
      etiket: 'Son uçuş',
      deger: sonParcalar ? `${sonParcalar.gun} ${sonParcalar.ay}` : '—',
      ton: 'notr',
    },
  ];
}

/** Tanıtım metinlerinde kullanılan, listeden türetilen sayılar (elle yazılıp eskimesin diye). */
export function listeSayilari(gruplar: readonly ChecklistGroup[]): {
  madde: number;
  zorunlu: number;
  grup: number;
} {
  const maddeler = allItems(gruplar);
  return {
    madde: maddeler.length,
    zorunlu: maddeler.filter((m) => m.required).length,
    grup: gruplar.length,
  };
}

/**
 * Sayaç animasyonunun t anındaki değeri (0 ≤ t ≤ 1), yavaşlayarak hedefe varır.
 * Uçlar kesindir: t ≤ 0 → 0, t ≥ 1 → hedef.
 */
export function sayacDegeri(hedef: number, t: number): number {
  if (t <= 0) return 0;
  if (t >= 1) return hedef;
  const yavaslayan = 1 - (1 - t) ** 3;
  return Math.round(hedef * yavaslayan);
}
