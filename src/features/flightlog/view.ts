import { h } from '../../core/dom';
import { createId } from '../../core/id';
import { icon, Icons } from '../../core/icons';
import type { Store } from '../../core/storage';
import type { MountedView } from '../../app/types';
import { duyur } from '../../ui/announce';
import { formAlani, type FormAlani } from '../../ui/form-alani';
import { bildir } from '../../ui/toast';
import {
  BAKIM_ADI,
  aircraftHint,
  aircraftKey,
  sortAircraft,
  type Aircraft,
} from '../fleet/aircraft';
import {
  SAGLIK_ADI,
  batteryHint,
  formatBatterySpec,
  sortBatteries,
  type Battery,
} from '../fleet/model';
import {
  formatConfirmedAt,
  isConfirmed,
  type ChecklistGroup,
  type ChecklistState,
} from '../checklist/model';
import {
  ALAN_SIRASI,
  GOREV_TURLERI,
  SINIRLAR,
  dateParts,
  formatDuration,
  formatLongDate,
  isChecklistUsed,
  localDate,
  removeFlight,
  restoreFlight,
  sortFlights,
  suggestions,
  totals,
  validateDraft,
  validateField,
  type DraftField,
  type Flight,
  type FlightDraft,
} from './model';

export interface FlightLogViewOptions {
  store: Store<Flight[]>;
  checklist: Store<ChecklistState>;
  /** Süren kontrolün listesi (uçak tipine göre şablon); her okumada günceldir. */
  checklistGroups: () => readonly ChecklistGroup[];
  /** Filodaki bataryalar: Batarya alanında önerilir, döngü notu gösterilir. */
  batteries?: Store<Battery[]>;
  /** Filodaki uçaklar: Uçak alanında önerilir, bakım durumu gösterilir. */
  aircraft?: Store<Aircraft[]>;
  now?: () => Date;
  newId?: () => string;
}

type MetinAlani = Exclude<DraftField, 'mission'>;

/** Uçuş defteri ekranı: özet, yeni uçuş formu ve uçuş listesi. */
export function renderFlightLog({
  store,
  checklist,
  checklistGroups,
  batteries,
  aircraft,
  now = () => new Date(),
  newId = () => createId(),
}: FlightLogViewOptions): MountedView {
  /** İlk kaydetme denemesinden sonra alanlar odaktan çıkınca da denetlenir. */
  let denendi = false;
  /** Yeni eklenen kaydı listede kısa süre vurgulamak için. */
  let yeniId: string | null = null;

  // ——— Form alanları ———
  const alanlar = {} as Record<MetinAlani, FormAlani>;

  function alan(
    ad: MetinAlani,
    etiket: string,
    girdi: HTMLInputElement | HTMLTextAreaElement,
    secenekler: { istege?: boolean; ek?: string } = {},
  ): HTMLElement {
    const a = formAlani({ id: `ucus-${ad}`, etiket, girdi, ...secenekler });
    alanlar[ad] = a;

    girdi.addEventListener('input', () => {
      // Hatayı kullanıcı düzelttiği anda kaldır; yeni hata göstermek için odaktan çıkmasını bekle.
      if (a.hataVar()) alanDenetle(ad);
    });
    girdi.addEventListener('blur', () => {
      if (denendi || girdi.value.trim() !== '') alanDenetle(ad);
    });
    return a.kap;
  }

  const tarihGirdi = h('input', { attrs: { type: 'date', autocomplete: 'off' } });
  const sureGirdi = h('input', {
    attrs: { type: 'text', inputmode: 'numeric', autocomplete: 'off', placeholder: 'ör. 25' },
  });
  const pilotGirdi = h('input', {
    attrs: {
      type: 'text',
      autocomplete: 'off',
      list: 'pilot-onerileri',
      maxlength: SINIRLAR.metin + 20,
      placeholder: 'Ad Soyad',
    },
  });
  const ucakGirdi = h('input', {
    attrs: {
      type: 'text',
      autocomplete: 'off',
      list: 'ucak-onerileri',
      maxlength: SINIRLAR.metin + 20,
      placeholder: 'ör. VTOL-1',
    },
  });
  const bataryaGirdi = h('input', {
    attrs: {
      type: 'text',
      autocomplete: 'off',
      autocapitalize: 'characters',
      list: 'batarya-onerileri',
      placeholder: 'ör. B3',
    },
  });
  const notGirdi = h('textarea', { attrs: { rows: 3, placeholder: 'Rüzgâr, gözlem, arıza…' } });

  const pilotOnerileri = h('datalist', { attrs: { id: 'pilot-onerileri' } });
  const ucakOnerileri = h('datalist', { attrs: { id: 'ucak-onerileri' } });
  const bataryaOnerileri = h('datalist', { attrs: { id: 'batarya-onerileri' } });

  const gorevSecenekleri = GOREV_TURLERI.map((g, i) => {
    const radyo = h('input', {
      attrs: { type: 'radio', name: 'ucus-gorev', value: g.id, checked: i === 0 },
    });
    return {
      radyo,
      etiket: h('label', { class: 'secenek' }, radyo, h('span', { text: g.ad })),
    };
  });

  const kontrolDurumu = h('div', { class: 'kontrol-durumu' });

  const form = h(
    'form',
    { class: 'form', attrs: { novalidate: true, 'aria-labelledby': 'yeni-ucus-baslik' } },
    h('h2', { class: 'form__baslik', attrs: { id: 'yeni-ucus-baslik' }, text: 'Yeni uçuş' }),
    kontrolDurumu,
    h(
      'div',
      { class: 'form__satir' },
      alan('date', 'Tarih', tarihGirdi),
      alan('duration', 'Süre', sureGirdi, { ek: 'dk' }),
    ),
    alan('pilot', 'Pilot', pilotGirdi),
    alan('aircraft', 'Uçak', ucakGirdi),
    h(
      'fieldset',
      { class: 'secenekler' },
      h('legend', { class: 'alan__etiket', text: 'Görev türü' }),
      h('div', { class: 'secenekler__liste' }, ...gorevSecenekleri.map((s) => s.etiket)),
    ),
    alan('battery', 'Batarya', bataryaGirdi, { istege: true }),
    alan('note', 'Not', notGirdi, { istege: true }),
    pilotOnerileri,
    ucakOnerileri,
    bataryaOnerileri,
    h(
      'button',
      { class: 'dugme dugme--birincil dugme--buyuk dugme--tam', attrs: { type: 'submit' } },
      icon(Icons.NotebookPen, 20),
      h('span', { text: 'Uçuşu kaydet' }),
    ),
  );

  // ——— Özet ve liste ———
  const toplamUcus = h('span', {
    class: 'ozet__deger num',
    attrs: { 'data-testid': 'toplam-ucus' },
  });
  const toplamSure = h('span', {
    class: 'ozet__deger num',
    attrs: { 'data-testid': 'toplam-sure' },
  });
  const ozet = h(
    'dl',
    { class: 'ozet' },
    h(
      'div',
      { class: 'ozet__kutu' },
      h('dt', { class: 'ozet__etiket' }, icon(Icons.ListChecks, 16), 'Toplam uçuş'),
      h('dd', {}, toplamUcus),
    ),
    h(
      'div',
      { class: 'ozet__kutu' },
      h('dt', { class: 'ozet__etiket' }, icon(Icons.Clock, 16), 'Toplam süre'),
      h('dd', {}, toplamSure),
    ),
  );

  const listeBasligi = h('h2', {
    attrs: { id: 'ucuslar-baslik', tabindex: -1 },
    text: 'Uçuşlar',
  });
  const listeSayaci = h('span', { class: 'liste-bolumu__sayac num' });
  const liste = h('ol', {
    class: 'ucuslar',
    attrs: { 'aria-labelledby': 'ucuslar-baslik', role: 'list' },
  });
  const bos = h(
    'div',
    { class: 'bos-durum' },
    h('span', { class: 'bos-durum__ikon' }, icon(Icons.Inbox, 26)),
    h('h3', { text: 'Henüz uçuş kaydı yok' }),
    h('p', { text: 'İlk uçuşunuzu formdan ekleyin. Toplam uçuş sayısı ve süresi burada birikir.' }),
  );

  const element = h(
    'section',
    { class: 'defter-ekrani' },
    h(
      'header',
      { class: 'sayfa-basligi' },
      h('h1', { attrs: { tabindex: -1 }, text: 'Uçuş defteri' }),
      h('p', {
        text: 'Takımınızın her uçuşunu kaydedin; toplam uçuş sayısı ve süresi kendiliğinden hesaplanır.',
      }),
    ),
    h(
      'div',
      { class: 'yerlesim' },
      h('div', { class: 'yerlesim__form yuzey' }, form),
      h('div', { class: 'yerlesim__ozet' }, ozet),
      h(
        'section',
        { class: 'yerlesim__liste liste-bolumu', attrs: { 'aria-labelledby': 'ucuslar-baslik' } },
        h('div', { class: 'liste-bolumu__baslik' }, listeBasligi, listeSayaci),
        h('div', { class: 'yuzey liste-bolumu__yuzey' }, liste, bos),
      ),
    ),
  );

  // ——— Form davranışı ———
  function bugun(): string {
    return localDate(now());
  }

  function taslakOku(): FlightDraft {
    return {
      date: tarihGirdi.value,
      duration: sureGirdi.value,
      pilot: pilotGirdi.value,
      aircraft: ucakGirdi.value,
      mission: gorevSecenekleri.find((s) => s.radyo.checked)?.radyo.value ?? '',
      battery: bataryaGirdi.value,
      note: notGirdi.value,
    };
  }

  function hataGoster(ad: MetinAlani, mesaj: string | null): void {
    alanlar[ad].hata(mesaj);
  }

  /** Kayıtlı bataryada bu uçuşla girilecek döngüyü ve eşik durumunu gösterir. */
  function bataryaNotu(): void {
    const a = alanlar.battery;
    if (!batteries) return;
    const ipucu = batteryHint(batteries.get(), store.get(), bataryaGirdi.value);
    if (ipucu.tur === 'yok') {
      a.ipucu(null);
    } else if (ipucu.tur === 'kayitsiz') {
      a.ipucu(
        h(
          'span',
          {},
          `“${ipucu.etiket}” filoda kayıtlı değil; döngüsü sayılmaz. `,
          h('a', { attrs: { href: '#/filo/bataryalar' }, text: 'Filo’ya ekle' }),
        ),
      );
    } else {
      const b = ipucu.status.battery;
      const ozet = `${b.label} · ${formatBatterySpec(b)} — bu uçuşla ${ipucu.sonraki}/${b.cycleLimit} döngü.`;
      if (ipucu.saglik === 'saglikli') {
        a.ipucu(ozet);
      } else {
        a.ipucu(
          h(
            'span',
            {},
            h('strong', { text: `${SAGLIK_ADI[ipucu.saglik]}: ` }),
            ozet,
            ipucu.saglik === 'asildi' ? ' Bataryayı değiştirmeniz önerilir.' : '',
          ),
          ipucu.saglik === 'asildi' ? 'tehlike' : 'uyari',
        );
      }
    }
  }

  /** Kayıtlı uçağın bakım sayacını ve bakım zamanı uyarısını gösterir. */
  function ucakNotu(): void {
    const a = alanlar.aircraft;
    if (!aircraft) return;
    const ipucu = aircraftHint(aircraft.get(), store.get(), ucakGirdi.value);
    if (ipucu.tur === 'yok') {
      a.ipucu(null);
    } else if (ipucu.tur === 'kayitsiz') {
      a.ipucu(
        h(
          'span',
          {},
          `“${ipucu.ad}” filoda kayıtlı değil; bakım sayacı tutulmaz. `,
          h('a', { attrs: { href: '#/filo/ucaklar' }, text: 'Filo’ya ekle' }),
        ),
      );
    } else {
      const s = ipucu.status;
      const ozet = `${s.aircraft.name} · bakım sayacı ${formatDuration(s.minutesSince)} / ${s.aircraft.intervalHours} sa.`;
      if (s.health === 'uygun') {
        a.ipucu(ozet);
      } else {
        a.ipucu(
          h(
            'span',
            {},
            h('strong', { text: `${BAKIM_ADI[s.health]}: ` }),
            ozet,
            s.health === 'zamani' ? ' Uçuştan önce bakım yapın.' : '',
          ),
          s.health === 'zamani' ? 'tehlike' : 'uyari',
        );
      }
    }
  }

  function alanDenetle(ad: MetinAlani): void {
    hataGoster(ad, validateField(ad, taslakOku(), bugun()));
  }

  function formuSifirla(): void {
    tarihGirdi.max = bugun();
    tarihGirdi.value = bugun();
    for (const g of [sureGirdi, pilotGirdi, ucakGirdi, bataryaGirdi, notGirdi]) g.value = '';
    gorevSecenekleri.forEach((s, i) => (s.radyo.checked = i === 0));
    for (const ad of Object.keys(alanlar) as MetinAlani[]) hataGoster(ad, null);
    bataryaNotu();
    ucakNotu();
    denendi = false;
  }

  /** Bu uçuşa rozet olarak verilebilecek, henüz kullanılmamış kontrol listesi onayı. */
  function kullanilabilirOnay(): string | null {
    const k = checklist.get();
    if (!isConfirmed(k, checklistGroups()) || !k.confirmedAt) return null;
    return isChecklistUsed(store.get(), k.confirmedAt) ? null : k.confirmedAt;
  }

  form.addEventListener('submit', (event) => {
    event.preventDefault();
    denendi = true;
    tarihGirdi.max = bugun();
    const sonuc = validateDraft(taslakOku(), bugun());

    if (!sonuc.ok) {
      for (const ad of Object.keys(alanlar) as MetinAlani[])
        hataGoster(ad, sonuc.errors[ad] ?? null);
      const ilk = ALAN_SIRASI.find(
        (ad): ad is MetinAlani => ad !== 'mission' && !!sonuc.errors[ad],
      );
      if (ilk) alanlar[ilk].girdi.focus();
      const adet = Object.keys(sonuc.errors).length;
      duyur(`Uçuş kaydedilmedi: formda ${adet} hata var.`);
      return;
    }

    const ucus: Flight = {
      ...sonuc.value,
      id: newId(),
      createdAt: now().toISOString(),
      checklistAt: kullanilabilirOnay(),
    };
    yeniId = ucus.id;
    store.update((liste) => [ucus, ...liste]);
    formuSifirla();
    duyur(`Uçuş kaydedildi: ${ucus.aircraft}, ${formatDuration(ucus.durationMin)}.`);
    pilotGirdi.focus();
  });

  // ——— Liste davranışı ———
  function sil(id: string): void {
    const onceki = sortFlights(store.get());
    const sira = onceki.findIndex((f) => f.id === id);
    const komsu = onceki[sira + 1] ?? onceki[sira - 1];
    const { flights, removed } = removeFlight(store.get(), id);
    if (!removed) return;

    store.set(flights);
    const hedef = komsu
      ? liste.querySelector<HTMLButtonElement>(`[data-id="${CSS.escape(komsu.id)}"] .ucus__sil`)
      : null;
    (hedef ?? listeBasligi).focus();

    bildir({
      mesaj: 'Uçuş silindi.',
      eylem: {
        etiket: 'Geri al',
        calistir: () => {
          store.update((f) => restoreFlight(f, removed.flight, removed.index));
          duyur('Silinen uçuş geri alındı.');
        },
      },
    });
  }

  function satir(f: Flight, buYil: string): HTMLLIElement {
    const p = dateParts(f.date);
    const gorev = GOREV_TURLERI.find((g) => g.id === f.mission)?.ad ?? f.mission;
    const meta = [`Pilot: ${f.pilot}`, f.battery ? `Batarya: ${f.battery}` : '']
      .filter(Boolean)
      .join(' · ');

    return h(
      'li',
      { class: 'ucus', attrs: { 'data-id': f.id, 'data-yeni': f.id === yeniId } },
      h(
        'div',
        { class: 'ucus__tarih', attrs: { 'aria-hidden': 'true', title: formatLongDate(f.date) } },
        h('span', { class: 'ucus__gun num', text: p.gun }),
        h('span', {
          class: 'ucus__ay',
          text: p.yil === buYil ? p.ay : `${p.ay} ’${p.yil.slice(2)}`,
        }),
      ),
      h(
        'div',
        { class: 'ucus__govde' },
        h(
          'div',
          { class: 'ucus__ust' },
          h(
            'h3',
            { class: 'ucus__baslik' },
            h('span', { class: 'sr-only', text: `${formatLongDate(f.date)}, ` }),
            f.aircraft,
          ),
          h('span', { class: 'etiket', text: gorev }),
          f.checklistAt
            ? h(
                'span',
                { class: 'etiket etiket--basari', attrs: { 'data-testid': 'kontrol-rozeti' } },
                icon(Icons.ShieldCheck, 14),
                'Kontrol listesi tamam',
              )
            : null,
        ),
        h('p', { class: 'ucus__meta', text: meta }),
        f.note ? h('p', { class: 'ucus__not', text: f.note }) : null,
      ),
      h('p', { class: 'ucus__sure num', text: formatDuration(f.durationMin) }),
      h(
        'button',
        {
          class: 'dugme dugme--hayalet dugme--ikon ucus__sil',
          attrs: {
            type: 'button',
            'aria-label': `Uçuşu sil: ${formatLongDate(f.date)}, ${f.aircraft}`,
          },
          on: { click: () => sil(f.id) },
        },
        icon(Icons.Trash2, 18),
      ),
    );
  }

  function ciz(): void {
    const ucuslar = sortFlights(store.get());
    const t = totals(ucuslar);
    const buYil = String(now().getFullYear());

    liste.replaceChildren(...ucuslar.map((f) => satir(f, buYil)));
    yeniId = null;
    liste.hidden = ucuslar.length === 0;
    bos.hidden = ucuslar.length > 0;
    listeSayaci.textContent = ucuslar.length > 0 ? `${ucuslar.length} kayıt` : '';

    toplamUcus.textContent = String(t.count);
    toplamSure.textContent = formatDuration(t.minutes);

    pilotOnerileri.replaceChildren(
      ...suggestions(ucuslar, 'pilot').map((v) => h('option', { attrs: { value: v } })),
    );
    ucakOnerileriniCiz();
    bataryaOnerileriniCiz();
    kontrolDurumunuCiz();
  }

  /** Önce filodaki uçaklar, sonra defterde geçen diğer adlar (tekrarsız). */
  function ucakOnerileriniCiz(): void {
    const kayitli = aircraft ? sortAircraft(aircraft.get()) : [];
    const anahtarlar = new Set(kayitli.map((a) => aircraftKey(a.name)));
    const digerleri = suggestions(store.get(), 'aircraft').filter(
      (ad) => !anahtarlar.has(aircraftKey(ad)),
    );
    ucakOnerileri.replaceChildren(
      ...kayitli.map((a) => h('option', { attrs: { value: a.name } })),
      ...digerleri.map((ad) => h('option', { attrs: { value: ad } })),
    );
    ucakNotu();
  }

  function bataryaOnerileriniCiz(): void {
    const kayitli = batteries ? sortBatteries(batteries.get()) : [];
    bataryaOnerileri.replaceChildren(
      ...kayitli.map((b) =>
        h('option', { attrs: { value: b.label, label: `${b.label} · ${formatBatterySpec(b)}` } }),
      ),
    );
    bataryaNotu();
  }

  function kontrolDurumunuCiz(): void {
    const k = checklist.get();
    const onayli = isConfirmed(k, checklistGroups()) && k.confirmedAt !== null;
    const kullanilabilir = kullanilabilirOnay();

    if (kullanilabilir) {
      kontrolDurumu.dataset.durum = 'onayli';
      kontrolDurumu.replaceChildren(
        icon(Icons.ShieldCheck, 18),
        h(
          'span',
          {},
          h('strong', { text: 'Kontrol listesi onaylı' }),
          ` (${formatConfirmedAt(kullanilabilir, now())}). Bu uçuş “Kontrol listesi tamam” rozetiyle kaydedilecek.`,
        ),
      );
    } else {
      kontrolDurumu.dataset.durum = onayli ? 'kullanildi' : 'yok';
      kontrolDurumu.replaceChildren(
        icon(onayli ? Icons.CircleAlert : Icons.ClipboardCheck, 18),
        h(
          'span',
          {},
          onayli
            ? 'Son kontrol listesi onayı önceki uçuşta kullanıldı. '
            : 'Kontrol listesi onaylanmadı; uçuş rozetsiz kaydedilir. ',
          h('a', {
            attrs: { href: '#/kontrol' },
            text: onayli ? 'Yeni kontrol yap' : 'Kontrol listesine git',
          }),
        ),
      );
    }
  }

  bataryaGirdi.addEventListener('input', bataryaNotu);
  ucakGirdi.addEventListener('input', ucakNotu);

  formuSifirla();
  ciz();
  const birak = [store.subscribe(ciz), checklist.subscribe(kontrolDurumunuCiz)];
  if (batteries) birak.push(batteries.subscribe(bataryaOnerileriniCiz));
  if (aircraft) birak.push(aircraft.subscribe(ucakOnerileriniCiz));

  return {
    element,
    destroy: () => birak.forEach((b) => b()),
  };
}
