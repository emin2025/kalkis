import { expect, test, type Page } from '@playwright/test';

/**
 * Kart #1 — Uçuş öncesi kontrol listesi: kabul testleri.
 * Her test adı panodaki kabul kriterinin kimliğiyle (KK-1.x) başlar.
 */

const TOPLAM = 22;
const ZORUNLU = 15;
const GRUPLAR = [
  'Gövde ve yapı',
  'Güç sistemi',
  'Kumanda ve telemetri',
  'Uçuş kontrolcüsü',
  'Saha ve güvenlik',
];

const ilerleme = (page: Page) => page.getByTestId('ilerleme-sayi');
const durum = (page: Page) => page.getByTestId('durum-metni');
const hazirDugmesi = (page: Page) => page.getByRole('button', { name: 'Uçuşa hazır' });
const kutu = (page: Page, ad: string) => page.getByRole('checkbox', { name: ad, exact: true });
const defterBaglantisi = (page: Page) => page.getByRole('link', { name: /deftere kaydet/i });

async function tumZorunlulariIsaretle(page: Page): Promise<void> {
  const zorunlular = page.locator('.madde[data-zorunlu="true"]').getByRole('checkbox');
  // locator.all() beklemez: liste çizilmeden çağrılırsa boş döner.
  await expect(zorunlular).toHaveCount(ZORUNLU);
  for (const k of await zorunlular.all()) {
    await k.check();
  }
}

test.beforeEach(async ({ page }) => {
  await page.clock.setFixedTime(new Date('2026-12-11T09:30:00+03:00'));
  await page.goto('./#/kontrol');
});

test.describe('Kart #1 — Uçuş öncesi kontrol listesi', () => {
  test('KK-1.1 maddeler gruplar hâlinde görünür; zorunlular "Zorunlu" etiketi taşır', async ({
    page,
  }) => {
    await expect(page.getByRole('region')).toHaveCount(GRUPLAR.length);
    for (const ad of GRUPLAR) {
      await expect(page.getByRole('region', { name: ad })).toBeVisible();
    }
    await expect(page.getByRole('checkbox')).toHaveCount(TOPLAM);

    const zorunlular = page.locator('.madde[data-zorunlu="true"]');
    await expect(zorunlular).toHaveCount(ZORUNLU);
    for (const madde of await zorunlular.all()) await expect(madde).toContainText('Zorunlu');
    await expect(
      page.locator('.madde[data-zorunlu="false"]').filter({ hasText: 'Zorunlu' }),
    ).toHaveCount(0);
  });

  test('KK-1.2 işaretlenen madde ilerleme göstergesini anında günceller', async ({ page }) => {
    await expect(ilerleme(page)).toHaveText(`0 / ${TOPLAM}`);

    await kutu(page, 'Pervaneler sağlam ve sıkı').check();
    await expect(ilerleme(page)).toHaveText(`1 / ${TOPLAM}`);
    await expect(page.getByRole('progressbar', { name: 'Kontrol ilerlemesi' })).toHaveAttribute(
      'aria-valuenow',
      '1',
    );

    await kutu(page, 'Video bağlantısı net').check();
    await expect(ilerleme(page)).toHaveText(`2 / ${TOPLAM}`);

    await kutu(page, 'Pervaneler sağlam ve sıkı').uncheck();
    await expect(ilerleme(page)).toHaveText(`1 / ${TOPLAM}`);
  });

  test('KK-1.3 zorunlu madde eksikken onay verilemez; eksikler vurgulanır ve sayısı gösterilir', async ({
    page,
  }) => {
    await kutu(page, 'Pervaneler sağlam ve sıkı').check();
    await expect(hazirDugmesi(page)).toHaveAttribute('data-kilitli');
    await expect(hazirDugmesi(page)).toHaveAccessibleDescription(
      new RegExp(`${ZORUNLU - 1} zorunlu madde kaldı$`),
    );

    await hazirDugmesi(page).click();

    await expect(durum(page)).toHaveText(`${ZORUNLU - 1} zorunlu madde eksik`);
    await expect(page.locator('.madde[data-eksik]')).toHaveCount(ZORUNLU - 1);
    await expect(defterBaglantisi(page)).toBeHidden();
    // Kullanıcı ilk eksik maddeye götürülür.
    await expect(kutu(page, 'Motorlar ve kollar sabit')).toBeFocused();

    // Eksik madde işaretlendikçe vurgusu kalkar.
    await kutu(page, 'Motorlar ve kollar sabit').check();
    await expect(page.locator('.madde[data-eksik]')).toHaveCount(ZORUNLU - 2);
  });

  test('KK-1.4 zorunlular tamamsa onay verilir ve onay saati görünür; önerilenler engellemez', async ({
    page,
  }) => {
    await tumZorunlulariIsaretle(page);
    await expect(page.getByTestId('zorunlu-sayi')).toHaveText(`${ZORUNLU} / ${ZORUNLU}`);
    await expect(ilerleme(page)).toHaveText(`${ZORUNLU} / ${TOPLAM}`);
    await expect(hazirDugmesi(page)).not.toHaveAttribute('data-kilitli');

    await hazirDugmesi(page).click();

    await expect(durum(page)).toContainText('onaylandı');
    await expect(durum(page)).toContainText('09:30');
    await expect(defterBaglantisi(page)).toBeVisible();
    await expect(hazirDugmesi(page)).toBeHidden();
  });

  test('KK-1.5 sayfa yenilendiğinde işaretler ve onay korunur', async ({ page }) => {
    await kutu(page, 'Video bağlantısı net').check();
    await tumZorunlulariIsaretle(page);
    await hazirDugmesi(page).click();
    await expect(defterBaglantisi(page)).toBeVisible();

    await page.reload();

    await expect(kutu(page, 'Video bağlantısı net')).toBeChecked();
    await expect(kutu(page, 'Gözcü hazır')).toBeChecked();
    await expect(ilerleme(page)).toHaveText(`${ZORUNLU + 1} / ${TOPLAM}`);
    await expect(durum(page)).toContainText('09:30');
    await expect(defterBaglantisi(page)).toBeVisible();
  });

  test('KK-1.6 "Yeni kontrol" önce onay ister, onaylanınca listeyi sıfırlar', async ({ page }) => {
    await kutu(page, 'Pervaneler sağlam ve sıkı').check();

    await page.getByRole('button', { name: 'Yeni kontrol' }).click();
    const pencere = page.getByRole('dialog', { name: 'Yeni kontrol başlatılsın mı?' });
    await expect(pencere).toBeVisible();

    // Vazgeçilirse hiçbir şey silinmez.
    await pencere.getByRole('button', { name: 'Vazgeç' }).click();
    await expect(pencere).toBeHidden();
    await expect(ilerleme(page)).toHaveText(`1 / ${TOPLAM}`);

    // Esc de vazgeçmek demektir.
    await page.getByRole('button', { name: 'Yeni kontrol' }).click();
    await expect(pencere).toBeVisible();
    await page.keyboard.press('Escape');
    await expect(pencere).toBeHidden();
    await expect(ilerleme(page)).toHaveText(`1 / ${TOPLAM}`);

    // Onaylanınca sıfırlanır ve sıfırlanmış hâli kalıcıdır.
    await page.getByRole('button', { name: 'Yeni kontrol' }).click();
    await pencere.getByRole('button', { name: 'Listeyi sıfırla' }).click();
    await expect(ilerleme(page)).toHaveText(`0 / ${TOPLAM}`);
    await expect(kutu(page, 'Pervaneler sağlam ve sıkı')).not.toBeChecked();
    await page.reload();
    await expect(ilerleme(page)).toHaveText(`0 / ${TOPLAM}`);
  });

  test('güvenlik: onaydan sonra zorunlu maddenin işareti kaldırılırsa onay geri alınır', async ({
    page,
  }) => {
    await tumZorunlulariIsaretle(page);
    await hazirDugmesi(page).click();
    await expect(defterBaglantisi(page)).toBeVisible();

    await kutu(page, 'Failsafe davranışı doğrulandı').uncheck();

    await expect(defterBaglantisi(page)).toBeHidden();
    await expect(hazirDugmesi(page)).toHaveAttribute('data-kilitli');
    await expect(durum(page)).toContainText('1 zorunlu madde');
  });

  test('erişilebilirlik: liste klavyeyle (Boşluk tuşu) işaretlenebilir', async ({ page }) => {
    await kutu(page, 'Pervaneler sağlam ve sıkı').focus();
    await page.keyboard.press('Space');
    await expect(kutu(page, 'Pervaneler sağlam ve sıkı')).toBeChecked();
    await expect(ilerleme(page)).toHaveText(`1 / ${TOPLAM}`);
  });
});
