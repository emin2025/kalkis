import { h } from '../../core/dom';
import { removeById, restoreAt } from '../../core/collection';
import { icon, Icons } from '../../core/icons';
import type { Store } from '../../core/storage';
import type { MountedView } from '../../app/types';
import { duyur } from '../../ui/announce';
import { formAlani, type FormAlani } from '../../ui/form-alani';
import { bildir } from '../../ui/toast';
import {
  formatDuration,
  formatLongDate,
  localDate,
  suggestions,
  type Flight,
} from '../flightlog/model';
import {
  BAKIM_ADI,
  UCAK,
  UCAK_ALANLARI,
  UCAK_TIPLERI,
  aircraftKey,
  aircraftStatuses,
  formatRemaining,
  maintenanceSummary,
  setMaintenance,
  typeName,
  validateAircraftDraft,
  validateAircraftField,
  type Aircraft,
  type AircraftDraft,
  type AircraftField,
  type AircraftStatus,
  type AircraftType,
} from './aircraft';
import { BAKIM_TONU, durumHapi, kisaTarih, ozetKutusu, type Ikon } from './ortak.view';

export interface UcakPaneliSecenekleri {
  aircraft: Store<Aircraft[]>;
  flights: Store<Flight[]>;
  now: () => Date;
  newId: () => string;
}

export const TIP_SIMGESI: Record<AircraftType, Ikon> = {
  multikopter: Icons.Drone,
  vtol: Icons.Vtol,
  'sabit-kanat': Icons.Plane,
};

/** Filo › Uçaklar: yeni uçak formu, bakım özeti ve uçak kartları. */
export function ucakPaneli({ aircraft, flights, now, newId }: UcakPaneliSecenekleri): MountedView {
  let denendi = false;
  /** Bir sonraki çizimde canlandırılacak kart: yeni eklendi ya da bakımı yeni yapıldı. */
  let vurgu: { id: string; tur: 'yeni' | 'bakim'; onceki: number } | null = null;

  // ——— Form ———
  const alanlar = {} as Record<AircraftField, FormAlani>;

  function alan(
    ad: AircraftField,
    etiket: string,
    girdi: HTMLInputElement | HTMLSelectElement,
    secenekler: { ek?: string } = {},
  ): HTMLElement {
    const a = formAlani({ id: `ucak-${ad}`, etiket, girdi, ...secenekler });
    alanlar[ad] = a;
    const denetle = (): void => a.hata(validateAircraftField(ad, taslakOku(), aircraft.get()));
    girdi.addEventListener('input', () => {
      if (a.hataVar()) denetle();
    });
    girdi.addEventListener('blur', () => {
      if (denendi || girdi.value.trim() !== '') denetle();
    });
    return a.kap;
  }

  const adGirdi = h('input', {
    attrs: {
      type: 'text',
      autocomplete: 'off',
      autocapitalize: 'characters',
      maxlength: UCAK.ad + 8,
      placeholder: 'ör. VTOL-1',
      list: 'ucak-adi-onerileri',
    },
  });
  const adOnerileri = h('datalist', { attrs: { id: 'ucak-adi-onerileri' } });
  const tipGirdi = h('select', {});
  for (const t of UCAK_TIPLERI)
    tipGirdi.append(h('option', { attrs: { value: t.id }, text: t.ad }));
  const aralikGirdi = h('input', {
    attrs: {
      type: 'text',
      inputmode: 'numeric',
      autocomplete: 'off',
      placeholder: String(UCAK.varsayilanAralik),
    },
  });

  const form = h(
    'form',
    { class: 'form', attrs: { novalidate: true, 'aria-labelledby': 'yeni-ucak-baslik' } },
    h('h2', { class: 'form__baslik', attrs: { id: 'yeni-ucak-baslik' }, text: 'Yeni uçak' }),
    h(
      'div',
      { class: 'form__satir' },
      alan('name', 'Uçak adı', adGirdi),
      alan('type', 'Tip', tipGirdi),
    ),
    alan('interval', 'Bakım aralığı', aralikGirdi, { ek: 'saat' }),
    adOnerileri,
    h(
      'p',
      { class: 'form__not' },
      icon(Icons.Info, 16),
      h('span', {
        text: 'Defterde bu adla kaydedilen uçuşların süresi bakım sayacına eklenir. Bakımı yapınca kartındaki “Bakım yapıldı” ile sayacı sıfırlayın.',
      }),
    ),
    h(
      'button',
      { class: 'dugme dugme--birincil dugme--buyuk dugme--tam', attrs: { type: 'submit' } },
      icon(Icons.Plus, 20),
      h('span', { text: 'Uçağı ekle' }),
    ),
  );

  function taslakOku(): AircraftDraft {
    return { name: adGirdi.value, type: tipGirdi.value, interval: aralikGirdi.value };
  }

  function formuSifirla(): void {
    adGirdi.value = '';
    tipGirdi.value = UCAK.varsayilanTip;
    aralikGirdi.value = String(UCAK.varsayilanAralik);
    for (const ad of UCAK_ALANLARI) alanlar[ad].hata(null);
    denendi = false;
  }

  form.addEventListener('submit', (event) => {
    event.preventDefault();
    denendi = true;
    const sonuc = validateAircraftDraft(taslakOku(), aircraft.get());
    if (!sonuc.ok) {
      for (const ad of UCAK_ALANLARI) alanlar[ad].hata(sonuc.errors[ad] ?? null);
      const ilk = UCAK_ALANLARI.find((ad) => sonuc.errors[ad]);
      if (ilk) alanlar[ilk].girdi.focus();
      duyur(`Uçak eklenmedi: formda ${Object.keys(sonuc.errors).length} hata var.`);
      return;
    }
    const yeni: Aircraft = {
      ...sonuc.value,
      id: newId(),
      lastMaintenance: null,
      createdAt: now().toISOString(),
    };
    vurgu = { id: yeni.id, tur: 'yeni', onceki: 0 };
    aircraft.update((liste) => [...liste, yeni]);
    formuSifirla();
    duyur(
      `Uçak eklendi: ${yeni.name}, ${typeName(yeni.type)}, her ${yeni.intervalHours} saatte bakım.`,
    );
    adGirdi.focus();
  });

  // ——— Özet ———
  const ozetToplam = ozetKutusu('ucak-toplam', 'Uçak', Icons.Plane);
  const ozetYakin = ozetKutusu('ucak-yakin', 'Bakım yaklaşıyor', Icons.CircleAlert);
  const ozetZamani = ozetKutusu('ucak-zamani', 'Bakım zamanı', Icons.Wrench);
  const ozet = h(
    'dl',
    { class: 'ozet ozet--uclu' },
    ozetToplam.kutu,
    ozetYakin.kutu,
    ozetZamani.kutu,
  );

  // ——— Liste ———
  const listeBasligi = h('h2', { attrs: { id: 'ucaklar-baslik', tabindex: -1 }, text: 'Uçaklar' });
  const listeSayaci = h('span', { class: 'liste-bolumu__sayac num' });
  const liste = h('ul', {
    class: 'filo-listesi filo-listesi--tek',
    attrs: { 'aria-labelledby': 'ucaklar-baslik', role: 'list' },
  });
  const bos = h(
    'div',
    { class: 'bos-durum yuzey' },
    h('span', { class: 'bos-durum__ikon' }, icon(Icons.Plane, 26)),
    h('h3', { text: 'Henüz uçak yok' }),
    h('p', {
      text: 'İlk uçağınızı formdan ekleyin. Bakım sayacı uçuş defterinden kendiliğinden hesaplanır.',
    }),
  );

  const element = h(
    'div',
    { class: 'yerlesim' },
    h('div', { class: 'yerlesim__form yuzey' }, form),
    h('div', { class: 'yerlesim__ozet' }, ozet),
    h(
      'section',
      { class: 'yerlesim__liste liste-bolumu', attrs: { 'aria-labelledby': 'ucaklar-baslik' } },
      h('div', { class: 'liste-bolumu__baslik' }, listeBasligi, listeSayaci),
      liste,
      bos,
    ),
  );

  const kartDugmesi = (id: string, sinif: string): HTMLButtonElement | null =>
    liste.querySelector<HTMLButtonElement>(`[data-id="${CSS.escape(id)}"] .${sinif}`);

  function sil(id: string): void {
    const sirali = aircraftStatuses(aircraft.get(), []).map((s) => s.aircraft);
    const sira = sirali.findIndex((a) => a.id === id);
    const komsu = sirali[sira + 1] ?? sirali[sira - 1];
    const { items, removed } = removeById(aircraft.get(), id);
    if (!removed) return;

    aircraft.set(items);
    ((komsu && kartDugmesi(komsu.id, 'filo-kart__sil')) ?? listeBasligi).focus();

    bildir({
      mesaj: `${removed.item.name} silindi.`,
      eylem: {
        etiket: 'Geri al',
        calistir: () => {
          aircraft.update((l) => restoreAt(l, removed.item, removed.index));
          duyur(`${removed.item.name} geri alındı.`);
        },
      },
    });
  }

  function bakimYapildi(s: AircraftStatus): void {
    const { id, name, lastMaintenance: onceki } = s.aircraft;
    vurgu = { id, tur: 'bakim', onceki: s.usage };
    aircraft.update((l) => setMaintenance(l, id, now().toISOString()));
    kartDugmesi(id, 'ucak__bakim-dugme')?.focus();

    bildir({
      mesaj: `${name} bakımı kaydedildi; sayaç sıfırlandı.`,
      eylem: {
        etiket: 'Geri al',
        calistir: () => {
          aircraft.update((l) => setMaintenance(l, id, onceki));
          duyur(`${name} bakım kaydı geri alındı.`);
        },
      },
    });
  }

  function sonBakim(a: Aircraft): HTMLElement {
    if (!a.lastMaintenance) return h('span', { text: 'Henüz bakım yapılmadı' });
    const gun = localDate(new Date(a.lastMaintenance));
    return h('span', {
      attrs: { title: formatLongDate(gun) },
      text: `Son bakım: ${kisaTarih(gun, now())}`,
    });
  }

  function kart(s: AircraftStatus): HTMLLIElement {
    const a = s.aircraft;
    const ton = BAKIM_TONU[s.health];
    const canlandir = vurgu?.id === a.id ? vurgu : null;
    return h(
      'li',
      {
        class: 'filo-kart ucak',
        attrs: {
          'data-id': a.id,
          'data-bakim': s.health,
          'data-ton': ton,
          'data-yeni': canlandir?.tur === 'yeni',
          'data-bakildi': canlandir?.tur === 'bakim',
          style: `--kullanim: ${s.usage.toFixed(3)}${canlandir ? `; --onceki: ${canlandir.onceki.toFixed(3)}` : ''}`,
        },
      },
      h(
        'div',
        { class: 'filo-kart__ust' },
        h(
          'span',
          { class: 'ucak__simge', attrs: { 'aria-hidden': 'true' } },
          icon(TIP_SIMGESI[a.type], 24),
        ),
        h(
          'div',
          { class: 'filo-kart__kimlik' },
          h('h3', { class: 'filo-kart__ad', text: a.name }),
          h('p', {
            class: 'filo-kart__ozellik',
            text: `${typeName(a.type)} · her ${a.intervalHours} saatte bakım`,
          }),
        ),
        h(
          'button',
          {
            class: 'dugme dugme--hayalet dugme--ikon filo-kart__sil',
            attrs: { type: 'button', 'aria-label': `Uçağı sil: ${a.name}` },
            on: { click: () => sil(a.id) },
          },
          icon(Icons.Trash2, 18),
        ),
      ),
      h(
        'div',
        { class: 'filo-kart__olcum' },
        h(
          'p',
          { class: 'filo-kart__sayi num', attrs: { 'data-testid': 'bakim-sayaci' } },
          h('strong', { text: formatDuration(s.minutesSince) }),
          h('span', { text: ` / ${a.intervalHours} sa` }),
        ),
        durumHapi(ton, BAKIM_ADI[s.health]),
      ),
      h(
        'span',
        { class: 'filo-kart__cubuk', attrs: { 'aria-hidden': 'true' } },
        h('span', { class: 'filo-kart__cubuk-dolgu' }),
      ),
      h(
        'p',
        { class: 'filo-kart__alt' },
        h('span', {
          class: 'ucak__kalan',
          attrs: { 'data-testid': 'bakim-kalan' },
          text: formatRemaining(s.remainingMin),
        }),
        s.flightsSince > 0
          ? h('span', {
              class: 'num',
              attrs: {
                title: a.lastMaintenance ? 'Son bakımdan beri' : 'Defterdeki tüm uçuşlar',
              },
              text: `${s.flightsSince} uçuş`,
            })
          : null,
      ),
      h(
        'div',
        { class: 'ucak__bakim' },
        sonBakim(a),
        h(
          'button',
          {
            class: 'dugme ucak__bakim-dugme',
            attrs: { type: 'button', 'aria-label': `Bakım yapıldı: ${a.name}` },
            on: { click: () => bakimYapildi(s) },
          },
          icon(Icons.Wrench, 16),
          h('span', { text: 'Bakım yapıldı' }),
        ),
      ),
    );
  }

  function ciz(): void {
    const kayitli = aircraft.get();
    const durumlar = aircraftStatuses(kayitli, flights.get());
    const ozetler = maintenanceSummary(durumlar);

    liste.replaceChildren(...durumlar.map(kart));
    vurgu = null;
    liste.hidden = durumlar.length === 0;
    bos.hidden = durumlar.length > 0;
    listeSayaci.textContent = durumlar.length > 0 ? `${durumlar.length} uçak` : '';

    ozetToplam.deger.textContent = String(ozetler.toplam);
    ozetYakin.deger.textContent = String(ozetler.yakin);
    ozetZamani.deger.textContent = String(ozetler.zamani);
    ozetYakin.kutu.dataset.ton = ozetler.yakin > 0 ? 'uyari' : '';
    ozetZamani.kutu.dataset.ton = ozetler.zamani > 0 ? 'tehlike' : '';

    // Defterde geçen ama filoya eklenmemiş uçak adları önerilir.
    const anahtarlar = new Set(kayitli.map((a) => aircraftKey(a.name)));
    adOnerileri.replaceChildren(
      ...suggestions(flights.get(), 'aircraft')
        .filter((ad) => !anahtarlar.has(aircraftKey(ad)))
        .map((ad) => h('option', { attrs: { value: ad } })),
    );
  }

  formuSifirla();
  ciz();
  const birak = [aircraft.subscribe(ciz), flights.subscribe(ciz)];

  return {
    element,
    destroy: () => birak.forEach((b) => b()),
  };
}
