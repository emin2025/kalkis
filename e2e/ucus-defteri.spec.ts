import { expect, test, type Page } from '@playwright/test';

/**
 * Kart #2 — Uçuş defteri: kabul testleri.
 * Her test adı panodaki kabul kriterinin kimliğiyle (KK-2.x) başlar.
 * Saat 11 Aralık 2026 09:30 (İstanbul) olarak sabitlenir.
 */

const BUGUN = '2026-12-11';

interface UcusGirdisi {
  tarih?: string;
  sure: string;
  pilot: string;
  ucak: string;
  gorev?: 'Test' | 'Eğitim' | 'Görev' | 'Yarışma';
  batarya?: string;
  not?: string;
}

const liste = (page: Page) => page.getByRole('list', { name: 'Uçuşlar' }).getByRole('listitem');
const toplamUcus = (page: Page) => page.getByTestId('toplam-ucus');
const toplamSure = (page: Page) => page.getByTestId('toplam-sure');
const kaydet = (page: Page) => page.getByRole('button', { name: 'Uçuşu kaydet' });

async function ucusEkle(page: Page, u: UcusGirdisi): Promise<void> {
  if (u.tarih) await page.getByLabel('Tarih').fill(u.tarih);
  await page.getByLabel('Süre').fill(u.sure);
  await page.getByLabel('Pilot').fill(u.pilot);
  await page.getByLabel('Uçak').fill(u.ucak);
  if (u.gorev) await page.getByRole('radio', { name: u.gorev }).check();
  if (u.batarya) await page.getByLabel('Batarya').fill(u.batarya);
  if (u.not) await page.getByLabel('Not').fill(u.not);
  await kaydet(page).click();
}

test.beforeEach(async ({ page }) => {
  await page.clock.setFixedTime(new Date('2026-12-11T09:30:00+03:00'));
  await page.goto('./#/defter');
});

test.describe('Kart #2 — Uçuş defteri', () => {
  test('başlangıçta boş durum ve sıfır toplamlar görünür; tarih bugündür', async ({ page }) => {
    await expect(page.getByText('Henüz uçuş kaydı yok')).toBeVisible();
    await expect(toplamUcus(page)).toHaveText('0');
    await expect(toplamSure(page)).toHaveText('0 dk');
    await expect(page.getByLabel('Tarih')).toHaveValue(BUGUN);
  });

  test('KK-2.1 geçerli uçuş listenin en üstünde görünür ve form temizlenir', async ({ page }) => {
    await ucusEkle(page, {
      sure: '25',
      pilot: 'Ayşe Yılmaz',
      ucak: 'VTOL-1',
      gorev: 'Eğitim',
      batarya: 'B3',
      not: 'Hover testi',
    });

    await expect(liste(page)).toHaveCount(1);
    const ilk = liste(page).first();
    await expect(ilk).toContainText('VTOL-1');
    await expect(ilk).toContainText('Eğitim');
    await expect(ilk).toContainText('Pilot: Ayşe Yılmaz · Batarya: B3');
    await expect(ilk).toContainText('Hover testi');
    await expect(ilk).toContainText('25 dk');

    // Form temizlenir, tarih bugüne döner, görev türü varsayılana döner.
    await expect(page.getByLabel('Pilot')).toHaveValue('');
    await expect(page.getByLabel('Uçak')).toHaveValue('');
    await expect(page.getByLabel('Süre')).toHaveValue('');
    await expect(page.getByLabel('Not')).toHaveValue('');
    await expect(page.getByLabel('Tarih')).toHaveValue(BUGUN);
    await expect(page.getByRole('radio', { name: 'Test' })).toBeChecked();

    // Sonraki uçuş yine en üste gelir.
    await ucusEkle(page, { sure: '10', pilot: 'Mehmet Kaya', ucak: 'Quad-F4' });
    await expect(liste(page).first()).toContainText('Quad-F4');
    await expect(liste(page).nth(1)).toContainText('VTOL-1');
  });

  test('KK-2.1 geçmiş tarihli kayıt tarih sırasındaki yerine girer', async ({ page }) => {
    await ucusEkle(page, { sure: '10', pilot: 'Ayşe', ucak: 'Bugünkü' });
    await ucusEkle(page, { tarih: '2026-12-01', sure: '10', pilot: 'Ayşe', ucak: 'Eski' });
    await expect(liste(page).first()).toContainText('Bugünkü');
    await expect(liste(page).last()).toContainText('Eski');
  });

  test('KK-2.2 eksik veya hatalı alanla kayıt yapılmaz; hata alanın altında görünür, girilenler kalır', async ({
    page,
  }) => {
    await kaydet(page).click();

    await expect(page.getByText('Pilot adını girin.')).toBeVisible();
    await expect(page.getByText('Uçak adını girin.')).toBeVisible();
    await expect(page.getByText('Uçuş süresini girin.')).toBeVisible();
    await expect(page.getByLabel('Pilot')).toHaveAttribute('aria-invalid', 'true');
    await expect(page.getByLabel('Pilot')).toHaveAccessibleDescription('Pilot adını girin.');
    await expect(page.getByLabel('Süre')).toBeFocused(); // ilk hatalı alana odaklanılır
    await expect(page.getByText('Henüz uçuş kaydı yok')).toBeVisible();

    for (const [sure, mesaj] of [
      ['0', 'Süre 0’dan büyük olmalı.'],
      ['-5', 'Süre 0’dan büyük olmalı.'],
      ['on beş', 'Süreyi dakika olarak tam sayıyla girin.'],
    ] as const) {
      await page.getByLabel('Pilot').fill('Ayşe Yılmaz');
      await page.getByLabel('Uçak').fill('VTOL-1');
      await page.getByLabel('Süre').fill(sure);
      await kaydet(page).click();
      await expect(page.getByText(mesaj)).toBeVisible();
      await expect(toplamUcus(page)).toHaveText('0');
      // Girilen bilgiler silinmez.
      await expect(page.getByLabel('Pilot')).toHaveValue('Ayşe Yılmaz');
      await expect(page.getByLabel('Süre')).toHaveValue(sure);
    }

    // Kullanıcı düzeltince hata kalkar ve kayıt yapılır.
    await page.getByLabel('Süre').fill('30');
    await expect(page.getByLabel('Süre')).not.toHaveAttribute('aria-invalid');
    await kaydet(page).click();
    await expect(liste(page)).toHaveCount(1);
  });

  test('KK-2.3 gelecek bir tarih için kayıt yapılamaz', async ({ page }) => {
    await expect(page.getByLabel('Tarih')).toHaveAttribute('max', BUGUN);
    await ucusEkle(page, { tarih: '2026-12-12', sure: '20', pilot: 'Ayşe', ucak: 'VTOL-1' });

    await expect(page.getByText('Gelecekteki bir tarih seçilemez.')).toBeVisible();
    await expect(page.getByLabel('Tarih')).toHaveAttribute('aria-invalid', 'true');
    await expect(toplamUcus(page)).toHaveText('0');

    await page.getByLabel('Tarih').fill(BUGUN);
    await kaydet(page).click();
    await expect(toplamUcus(page)).toHaveText('1');
  });

  test('KK-2.4 toplam uçuş sayısı ve süresi her kayıttan sonra güncellenir', async ({ page }) => {
    await ucusEkle(page, { sure: '25', pilot: 'Ayşe', ucak: 'VTOL-1' });
    await expect(toplamUcus(page)).toHaveText('1');
    await expect(toplamSure(page)).toHaveText('25 dk');

    await ucusEkle(page, { sure: '50', pilot: 'Mehmet', ucak: 'Quad-F4' });
    await expect(toplamUcus(page)).toHaveText('2');
    await expect(toplamSure(page)).toHaveText('1 sa 15 dk');
  });

  test('KK-2.5 sayfa yenilendiğinde kayıtlar korunur', async ({ page }) => {
    await ucusEkle(page, { sure: '25', pilot: 'Ayşe', ucak: 'VTOL-1', gorev: 'Görev' });
    await ucusEkle(page, { sure: '35', pilot: 'Zeynep', ucak: 'Quad-F4' });

    await page.reload();

    await expect(liste(page)).toHaveCount(2);
    await expect(liste(page).first()).toContainText('Quad-F4');
    await expect(liste(page).nth(1)).toContainText('Görev');
    await expect(toplamSure(page)).toHaveText('1 sa');
  });

  test('KK-2.6 silinen kayıt "Geri al" ile geri getirilir', async ({ page }) => {
    await ucusEkle(page, { sure: '20', pilot: 'Ayşe', ucak: 'VTOL-1' });
    await ucusEkle(page, { sure: '40', pilot: 'Mehmet', ucak: 'Quad-F4' });

    await page.getByRole('button', { name: 'Uçuşu sil: 11 Aralık 2026, VTOL-1' }).click();

    const bildirim = page.getByRole('status').filter({ hasText: 'Uçuş silindi.' });
    await expect(bildirim).toBeVisible();
    await expect(liste(page)).toHaveCount(1);
    await expect(toplamSure(page)).toHaveText('40 dk');

    await bildirim.getByRole('button', { name: 'Geri al' }).click();

    await expect(liste(page)).toHaveCount(2);
    await expect(liste(page).nth(1)).toContainText('VTOL-1');
    await expect(toplamSure(page)).toHaveText('1 sa');
    await expect(bildirim).toBeHidden();

    await page.reload();
    await expect(liste(page)).toHaveCount(2);
  });

  test('KK-2.7 onaylı kontrol listesiyle eklenen uçuş rozet taşır; bir onay tek uçuşa verilir', async ({
    page,
  }) => {
    // Kontrol listesini tamamla ve onayla.
    await page.goto('./#/kontrol');
    const zorunlular = page.locator('.madde[data-zorunlu="true"]').getByRole('checkbox');
    // Adres yalnızca # kısmında değiştiği için goto, liste çizilmeden dönebilir; all() beklemez.
    await expect(zorunlular).toHaveCount(15);
    for (const kutu of await zorunlular.all()) {
      await kutu.check();
    }
    await page.getByRole('button', { name: 'Uçuşa hazır' }).click();
    await page.getByRole('link', { name: /deftere kaydet/i }).click();
    await expect(page).toHaveURL(/#\/defter$/);

    await expect(page.getByText('Kontrol listesi onaylı')).toBeVisible();
    await ucusEkle(page, { sure: '15', pilot: 'Ayşe', ucak: 'VTOL-1' });
    await expect(liste(page).first().getByTestId('kontrol-rozeti')).toHaveText(
      'Kontrol listesi tamam',
    );

    // Aynı onay ikinci uçuşa rozet vermez; kullanıcı yeni kontrole yönlendirilir.
    await expect(page.getByText('önceki uçuşta kullanıldı')).toBeVisible();
    await expect(page.getByRole('link', { name: 'Yeni kontrol yap' })).toBeVisible();
    await ucusEkle(page, { sure: '20', pilot: 'Ayşe', ucak: 'VTOL-1' });
    await expect(liste(page).first().getByTestId('kontrol-rozeti')).toHaveCount(0);
    await expect(liste(page).nth(1).getByTestId('kontrol-rozeti')).toHaveCount(1);
  });

  test('erişilebilirlik: form klavyeyle (Enter) gönderilebilir ve önceki adlar önerilir', async ({
    page,
  }) => {
    await page.getByLabel('Süre').fill('12');
    await page.getByLabel('Pilot').fill('Ayşe Yılmaz');
    await page.getByLabel('Uçak').fill('VTOL-1');
    await page.getByLabel('Uçak').press('Enter');

    await expect(liste(page)).toHaveCount(1);
    await expect(page.locator('#pilot-onerileri option')).toHaveAttribute('value', 'Ayşe Yılmaz');
  });
});
