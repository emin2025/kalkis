import { expect, test, type Page } from '@playwright/test';

/**
 * Kart #8 — Uçak tipine göre kontrol listesi şablonları: kabul testleri.
 * Her test adı panodaki kabul kriterinin kimliğiyle (KK-8.x) başlar.
 */

const ilerleme = (page: Page) => page.getByTestId('ilerleme-sayi');
const zorunluSayi = (page: Page) => page.getByTestId('zorunlu-sayi');
const durum = (page: Page) => page.getByTestId('durum-metni');
const tip = (page: Page, ad: string) => page.getByRole('radio', { name: ad, exact: true });
const kutu = (page: Page, ad: string) => page.getByRole('checkbox', { name: ad, exact: true });
const grup = (page: Page, ad: string) => page.getByRole('region', { name: ad });
const anahtar = (page: Page, madde: string) =>
  page.getByRole('switch', { name: `Zorunlu: ${madde}`, exact: true });
const silDugmesi = (page: Page, madde: string) =>
  page.getByRole('button', { name: `Maddeyi sil: ${madde}`, exact: true });
const hazirDugmesi = (page: Page) => page.getByRole('button', { name: 'Uçuşa hazır' });
const defterBaglantisi = (page: Page) => page.getByRole('link', { name: /deftere kaydet/i });
const sekme = (page: Page, ad: string) => page.getByRole('link', { name: ad, exact: true });

async function duzenlemeyeGec(page: Page): Promise<void> {
  await page.getByRole('button', { name: 'Listeyi düzenle' }).click();
  await expect(page).toHaveURL(/#\/kontrol\/duzenle$/);
  await expect(page.getByRole('button', { name: 'Bitti' })).toBeVisible();
}

async function maddeEkle(page: Page, grupAdi: string, ad: string): Promise<void> {
  const g = grup(page, grupAdi);
  await g.getByRole('textbox', { name: `Yeni madde: ${grupAdi}` }).fill(ad);
  await g.getByRole('button', { name: 'Ekle' }).click();
  await expect(g.getByText(ad, { exact: true })).toBeVisible();
}

async function tumZorunlulariIsaretle(page: Page, sayi: number): Promise<void> {
  const zorunlular = page.locator('.madde[data-zorunlu="true"]').getByRole('checkbox');
  // locator.all() beklemez: liste çizilmeden çağrılırsa boş döner.
  await expect(zorunlular).toHaveCount(sayi);
  for (const k of await zorunlular.all()) await k.check();
}

test.beforeEach(async ({ page }) => {
  await page.clock.setFixedTime(new Date('2026-12-11T09:30:00+03:00'));
  await page.goto('./#/kontrol');
  await expect(page.getByRole('heading', { level: 1, name: 'Uçuş öncesi kontrol' })).toBeVisible();
});

test.describe('Kart #8 — Uçak tipine göre kontrol listesi şablonları', () => {
  test('KK-8.1 uçak tipi seçilir; seçilen tipin maddeleri gelir ve seçim kalıcıdır', async ({
    page,
  }) => {
    // Varsayılan: VTOL (v0.1.0'daki liste).
    await expect(tip(page, 'VTOL')).toBeChecked();
    await expect(page.getByRole('checkbox')).toHaveCount(22);

    await tip(page, 'Sabit kanat').check();
    await expect(page.getByRole('checkbox')).toHaveCount(25);
    await expect(kutu(page, 'Ağırlık merkezi doğru')).toBeVisible();
    await expect(kutu(page, 'Hava hızı sensörü açık ve okuyor')).toBeVisible();
    await expect(kutu(page, 'Gövde ve kanat bağlantıları kilitli')).toHaveCount(0);
    await expect(ilerleme(page)).toHaveText('0 / 25');
    await expect(zorunluSayi(page)).toHaveText('0 / 18');

    await tip(page, 'Multikopter').check();
    await expect(kutu(page, 'Pervane yönleri motorlarla eşleşiyor')).toBeVisible();
    await expect(kutu(page, 'Ağırlık merkezi doğru')).toHaveCount(0);
    await expect(ilerleme(page)).toHaveText('0 / 22');

    await page.reload();
    await expect(tip(page, 'Multikopter')).toBeChecked();
    await expect(kutu(page, 'Pervane yönleri motorlarla eşleşiyor')).toBeVisible();
  });

  test('KK-8.1 işaretler varken tip değiştirmek onay ister; vazgeçilirse kontrol korunur', async ({
    page,
  }) => {
    await kutu(page, 'Pervaneler sağlam ve sıkı').check();
    const pencere = page.getByRole('dialog', { name: 'Uçak tipi değiştirilsin mi?' });

    await tip(page, 'Sabit kanat').check({ force: true });
    await expect(pencere).toBeVisible();
    await pencere.getByRole('button', { name: 'Vazgeç' }).click();
    await expect(pencere).toBeHidden();
    await expect(tip(page, 'VTOL')).toBeChecked();
    await expect(kutu(page, 'Pervaneler sağlam ve sıkı')).toBeChecked();
    await expect(ilerleme(page)).toHaveText('1 / 22');

    await tip(page, 'Sabit kanat').check({ force: true });
    await pencere.getByRole('button', { name: 'Sabit kanat listesine geç' }).click();
    await expect(tip(page, 'Sabit kanat')).toBeChecked();
    await expect(ilerleme(page)).toHaveText('0 / 25');
    await expect(kutu(page, 'Pervane sağlam ve sıkı')).not.toBeChecked();
  });

  test('KK-8.2 madde eklenir, zorunlu yapılır, silinir; değişiklik yenilemeden sonra korunur', async ({
    page,
  }) => {
    await duzenlemeyeGec(page);
    const madde = page.getByTestId('duzen-madde');
    const zorunlu = page.getByTestId('duzen-zorunlu');
    await expect(madde).toHaveText('22');
    await expect(zorunlu).toHaveText('15');

    // Ekle: yeni madde önerilen olarak gelir, yazma kutusu boşalır ve odakta kalır.
    await maddeEkle(page, 'Gövde ve yapı', 'Paraşüt pimi takılı');
    const kutuGirdisi = grup(page, 'Gövde ve yapı').getByRole('textbox');
    await expect(kutuGirdisi).toHaveValue('');
    await expect(kutuGirdisi).toBeFocused();
    await expect(madde).toHaveText('23');
    await expect(anahtar(page, 'Paraşüt pimi takılı')).toHaveAttribute('aria-checked', 'false');

    // Zorunlu yap / önerilen yap.
    await anahtar(page, 'Paraşüt pimi takılı').click();
    await expect(anahtar(page, 'Paraşüt pimi takılı')).toHaveAttribute('aria-checked', 'true');
    await expect(anahtar(page, 'Paraşüt pimi takılı')).toBeFocused();
    await expect(zorunlu).toHaveText('16');
    await anahtar(page, 'Gözcü hazır').click();
    await expect(anahtar(page, 'Gözcü hazır')).toHaveAttribute('aria-checked', 'false');
    await expect(zorunlu).toHaveText('15');

    // Sil.
    await silDugmesi(page, 'Video bağlantısı net').click();
    await expect(page.getByText('Video bağlantısı net', { exact: true })).toHaveCount(0);
    await expect(madde).toHaveText('22');

    // Kontrole dön: değişiklikler listede.
    await page.getByRole('button', { name: 'Bitti' }).click();
    await expect(page).toHaveURL(/#\/kontrol$/);
    await expect(page.getByRole('button', { name: 'Listeyi düzenle' })).toBeFocused();

    const dogrula = async (): Promise<void> => {
      await expect(kutu(page, 'Paraşüt pimi takılı')).toBeVisible();
      await expect(
        page.locator('.madde[data-zorunlu="true"]').filter({ hasText: 'Paraşüt pimi takılı' }),
      ).toContainText('Zorunlu');
      await expect(
        page.locator('.madde[data-zorunlu="false"]').filter({ hasText: 'Gözcü hazır' }),
      ).toHaveCount(1);
      await expect(kutu(page, 'Video bağlantısı net')).toHaveCount(0);
      await expect(ilerleme(page)).toHaveText('0 / 22');
      await expect(zorunluSayi(page)).toHaveText('0 / 15');
    };
    await dogrula();
    await page.reload();
    await dogrula();

    // Şablonlar tipe özeldir: diğer tipler etkilenmez.
    await tip(page, 'Multikopter').check();
    await expect(kutu(page, 'Paraşüt pimi takılı')).toHaveCount(0);
    await expect(kutu(page, 'Video bağlantısı net')).toBeVisible();
  });

  test('KK-8.2 silinen madde "Geri al" ile aynı yerine döner', async ({ page }) => {
    await duzenlemeyeGec(page);
    const govde = grup(page, 'Gövde ve yapı');

    await silDugmesi(page, 'Motorlar ve kollar sabit').click();
    await expect(govde.getByText('Motorlar ve kollar sabit')).toHaveCount(0);
    // Odak bir sonraki maddenin silme düğmesine geçer.
    await expect(silDugmesi(page, 'Gövde ve kanat bağlantıları kilitli')).toBeFocused();

    await page.getByRole('button', { name: 'Geri al' }).click();
    await expect(govde.locator('.madde__ad')).toHaveText([
      'Pervaneler sağlam ve sıkı',
      'Motorlar ve kollar sabit',
      'Gövde ve kanat bağlantıları kilitli',
      'Kontrol yüzeyleri serbest hareket ediyor',
    ]);
  });

  test('KK-8.2 boş veya listede olan madde eklenmez; hata alanın yanında görünür', async ({
    page,
  }) => {
    await duzenlemeyeGec(page);
    const saha = grup(page, 'Saha ve güvenlik');
    const girdi = saha.getByRole('textbox', { name: 'Yeni madde: Saha ve güvenlik' });

    await saha.getByRole('button', { name: 'Ekle' }).click();
    await expect(girdi).toHaveAttribute('aria-invalid', 'true');
    await expect(girdi).toHaveAccessibleDescription('Madde adını girin.');

    await girdi.fill('  gözcü   HAZIR ');
    await expect(girdi).not.toHaveAttribute('aria-invalid');
    await girdi.press('Enter');
    await expect(girdi).toHaveAccessibleDescription('Bu madde listede zaten var.');
    // Yazılan silinmez.
    await expect(girdi).toHaveValue('  gözcü   HAZIR ');
    await expect(page.getByTestId('duzen-madde')).toHaveText('22');
  });

  test('"Varsayılana döndür" önce onay ister ve listeyi hazır hâline getirir', async ({ page }) => {
    await duzenlemeyeGec(page);
    // Aynı adlı düğme onay penceresinde de var: sayfa başlığındakini seç.
    const varsayilan = page
      .locator('.sayfa-basligi')
      .getByRole('button', { name: 'Varsayılana döndür' });
    await expect(varsayilan).toHaveAttribute('aria-disabled', 'true');

    await silDugmesi(page, 'Gözcü hazır').click();
    await maddeEkle(page, 'Güç sistemi', 'Yedek batarya dolu');
    await expect(varsayilan).not.toHaveAttribute('aria-disabled');

    await varsayilan.click();
    const pencere = page.getByRole('dialog', { name: 'VTOL listesi varsayılana dönsün mü?' });
    await pencere.getByRole('button', { name: 'Varsayılana döndür' }).click();

    await expect(page.getByText('Gözcü hazır', { exact: true })).toBeVisible();
    await expect(page.getByText('Yedek batarya dolu', { exact: true })).toHaveCount(0);
    await expect(page.getByTestId('duzen-madde')).toHaveText('22');
    await expect(varsayilan).toHaveAttribute('aria-disabled', 'true');
  });

  test('güvenlik: onaydan sonra eklenen zorunlu madde onayı düşürür; onay kendiliğinden geri gelmez', async ({
    page,
  }) => {
    await tumZorunlulariIsaretle(page, 15);
    await hazirDugmesi(page).click();
    await expect(durum(page)).toContainText('onaylandı');

    await duzenlemeyeGec(page);
    await maddeEkle(page, 'Saha ve güvenlik', 'Paraşüt pimi takılı');
    await anahtar(page, 'Paraşüt pimi takılı').click();
    await page.getByRole('button', { name: 'Bitti' }).click();

    await expect(defterBaglantisi(page)).toBeHidden();
    await expect(hazirDugmesi(page)).toHaveAttribute('data-kilitli');
    await expect(durum(page)).toContainText('1 zorunlu madde');

    // Eksik madde işaretlenince onay yeniden verilmelidir.
    await kutu(page, 'Paraşüt pimi takılı').check();
    await expect(hazirDugmesi(page)).toBeVisible();
    await expect(hazirDugmesi(page)).not.toHaveAttribute('data-kilitli');
    await expect(defterBaglantisi(page)).toBeHidden();
  });

  test('ana sayfa ve defter seçili tipin listesini kullanır', async ({ page }) => {
    await tip(page, 'Sabit kanat').check();
    await sekme(page, 'Ana sayfa').click();
    await expect(page.getByTestId('durum-kontrol')).toHaveText('0/25');

    await sekme(page, 'Kontrol').click();
    await tumZorunlulariIsaretle(page, 18);
    await hazirDugmesi(page).click();
    await defterBaglantisi(page).click();
    await expect(page).toHaveURL(/#\/defter$/);
    await expect(page.getByText('Kontrol listesi onaylı')).toBeVisible();
  });

  test('adres: #/kontrol/duzenle doğrudan düzenleme kipinde açılır', async ({ page }) => {
    await page.goto('./#/kontrol/duzenle');
    await expect(page.getByRole('button', { name: 'Bitti' })).toBeVisible();
    await expect(anahtar(page, 'Gözcü hazır')).toBeVisible();
    await expect(page.getByRole('checkbox')).toHaveCount(0);

    await page.getByRole('button', { name: 'Bitti' }).click();
    await expect(page).toHaveURL(/#\/kontrol$/);
    await expect(page.getByRole('checkbox')).toHaveCount(22);
  });

  test('erişilebilirlik: tip seçici ok tuşlarıyla gezilir', async ({ page }) => {
    await tip(page, 'VTOL').focus();
    await page.keyboard.press('ArrowRight');
    await expect(tip(page, 'Sabit kanat')).toBeChecked();
    await expect(tip(page, 'Sabit kanat')).toBeFocused();
    await expect(ilerleme(page)).toHaveText('0 / 25');
  });
});
