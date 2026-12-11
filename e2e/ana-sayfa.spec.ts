import { expect, test, type Locator, type Page } from '@playwright/test';

/**
 * Kart #20 — Ana sayfa ve yeni gezinme: kabul testleri.
 * Her test adı panodaki kabul kriterinin kimliğiyle (KK-20.x) başlar.
 * Saat 11 Aralık 2026 09:30 (İstanbul) olarak sabitlenir.
 */

const ANA_BASLIK = 'Her kalkış eksiksiz bir kontrolle başlar.';

const baslik = (page: Page) => page.getByRole('heading', { level: 1 });
const hero = (page: Page) => page.getByRole('region', { name: ANA_BASLIK });
const durum = (page: Page, kod: string) => page.getByTestId(`durum-${kod}`);
const sekme = (page: Page, ad: string) => page.getByRole('link', { name: ad, exact: true });
const sekmeler = (page: Page) => page.getByRole('navigation', { name: 'Bölümler' });
const heroVideosu = (page: Page) => page.locator('video.hero__video');
const videoDugmesi = (page: Page) => page.getByRole('button', { name: /^Arka plan videosunu/ });
const durdurulmus = (page: Page) => heroVideosu(page).evaluate((v: HTMLVideoElement) => v.paused);

/** Öğenin ekrandaki kutusu; görünmüyorsa test anlamlı bir hatayla düşer. */
async function kutusu(oge: Locator): Promise<{ y: number; height: number }> {
  const k = await oge.boundingBox();
  if (!k) throw new Error('Öğe ekranda görünmüyor');
  return k;
}

test.beforeEach(async ({ page }) => {
  await page.clock.setFixedTime(new Date('2026-12-11T09:30:00+03:00'));
});

test.describe('Kart #20 — Ana sayfa', () => {
  test('KK-20.1 uygulama ana sayfayla açılır; "Kontrole başla" kontrol listesine götürür', async ({
    page,
  }) => {
    await page.goto('./');

    await expect(baslik(page)).toHaveText(ANA_BASLIK);
    await expect(page).toHaveTitle('Ana sayfa · Kalkış');
    await expect(sekme(page, 'Ana sayfa')).toHaveAttribute('aria-current', 'page');

    await hero(page).getByRole('link', { name: 'Kontrole başla' }).click();

    await expect(page).toHaveURL(/#\/kontrol$/);
    await expect(baslik(page)).toHaveText('Uçuş öncesi kontrol');
    await expect(sekme(page, 'Kontrol')).toHaveAttribute('aria-current', 'page');
  });

  test('KK-20.1 "Uçuş defteri" bağlantısı deftere götürür; marka ana sayfaya döndürür', async ({
    page,
  }) => {
    await page.goto('./');

    await hero(page).getByRole('link', { name: 'Uçuş defteri', exact: true }).click();
    await expect(page).toHaveURL(/#\/defter$/);
    await expect(baslik(page)).toHaveText('Uçuş defteri');

    await page.getByRole('link', { name: 'Kalkış ana sayfa' }).click();
    await expect(page).toHaveURL(/#\/$/);
    await expect(baslik(page)).toHaveText(ANA_BASLIK);
  });

  test('KK-20.2 durum şeridi kontrol listesinin ve defterin gerçek verisini gösterir', async ({
    page,
  }) => {
    await page.goto('./');
    await expect(durum(page, 'kontrol')).toHaveText('0/22');
    await expect(durum(page, 'onay')).toHaveText('Bekliyor');
    await expect(durum(page, 'ucus')).toHaveText('0');
    await expect(durum(page, 'sure')).toHaveText('0 dk');

    // Zorunlu maddelerin hepsini işaretle ve onayla.
    await sekme(page, 'Kontrol').click();
    const zorunlular = page.locator('.madde[data-zorunlu="true"]').getByRole('checkbox');
    // locator.all() beklemez; sekme geçişi eşzamansız olduğundan önce liste çizilmiş olmalı.
    await expect(zorunlular).toHaveCount(15);
    for (const kutu of await zorunlular.all()) {
      await kutu.check();
    }
    await page.getByRole('button', { name: 'Uçuşa hazır' }).click();
    await expect(page.getByTestId('durum-metni')).toContainText('onaylandı');

    await sekme(page, 'Ana sayfa').click();
    await expect(durum(page, 'kontrol')).toHaveText('15/22');
    await expect(durum(page, 'onay')).toHaveText('09:30');

    // Bir uçuş kaydet; sayı ve süre ana sayfaya yansır.
    await sekme(page, 'Defter').click();
    // Sekme geçişi eşzamansız: ana sayfa hâlâ ekrandayken "Süre" etiketi, vitrindeki
    // "toplam süre" başlıklı bölümle de eşleşir. Önce defter çizilmeli; etiketler tam eşleşir.
    await expect(page.getByRole('heading', { level: 1, name: 'Uçuş defteri' })).toBeVisible();
    await page.getByLabel('Süre', { exact: true }).fill('25');
    await page.getByLabel('Pilot', { exact: true }).fill('Ayşe Yılmaz');
    await page.getByLabel('Uçak', { exact: true }).fill('VTOL-1');
    await page.getByRole('button', { name: 'Uçuşu kaydet' }).click();

    await sekme(page, 'Ana sayfa').click();
    await expect(durum(page, 'ucus')).toHaveText('1');
    await expect(durum(page, 'sure')).toHaveText('25 dk');

    // Sayfa yenilense de aynı veri gelir.
    await page.reload();
    await expect(durum(page, 'ucus')).toHaveText('1');
    await expect(durum(page, 'sure')).toHaveText('25 dk');
  });

  test('KK-20.3 arka plan videosu düğmeyle durdurulur ve yeniden oynatılır', async ({ page }) => {
    await page.goto('./');

    await expect(videoDugmesi(page)).toHaveAccessibleName('Arka plan videosunu durdur');
    await expect.poll(() => durdurulmus(page)).toBe(false);

    await videoDugmesi(page).click();
    await expect(videoDugmesi(page)).toHaveAccessibleName('Arka plan videosunu oynat');
    await expect.poll(() => durdurulmus(page)).toBe(true);

    await videoDugmesi(page).click();
    await expect(videoDugmesi(page)).toHaveAccessibleName('Arka plan videosunu durdur');
    await expect.poll(() => durdurulmus(page)).toBe(false);
  });

  test('KK-20.3 hareket azaltma tercihinde video kendiliğinden oynamaz', async ({ page }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await page.goto('./');

    await expect(videoDugmesi(page)).toHaveAccessibleName('Arka plan videosunu oynat');
    // Oynatma kararı sayfa açılırken verilir; kısa bir süre sonra da durmuş olmalı.
    await page.waitForTimeout(1_000);
    expect(await durdurulmus(page)).toBe(true);

    // Kullanıcı isterse yine de oynatabilir.
    await videoDugmesi(page).click();
    await expect.poll(() => durdurulmus(page)).toBe(false);
  });

  test('KK-20.4 telefonda sekme çubuğu ekranın altındadır; panel ve bildirimleri örtmez', async ({
    page,
  }, testInfo) => {
    test.skip(testInfo.project.name !== 'mobil', 'Telefon görünümüne özgü');

    await page.goto('./#/kontrol');
    const ekranBoyu = page.viewportSize()?.height ?? 0;
    const cubuk = await kutusu(sekmeler(page));
    // Çubuk ekranın dibine yapışıktır.
    expect(Math.round(cubuk.y + cubuk.height)).toBeGreaterThanOrEqual(ekranBoyu - 1);
    expect(cubuk.y).toBeGreaterThan(ekranBoyu / 2);

    // Kontrol paneli çubuğun üstünde kalır.
    const panel = await kutusu(page.getByRole('complementary', { name: 'Kontrol durumu' }));
    expect(panel.y + panel.height).toBeLessThanOrEqual(cubuk.y);

    // Bildirim (silindi / geri al) çubuğun üstünde kalır.
    await sekme(page, 'Defter').click();
    await expect(page.getByRole('heading', { level: 1, name: 'Uçuş defteri' })).toBeVisible();
    await page.getByLabel('Süre', { exact: true }).fill('20');
    await page.getByLabel('Pilot', { exact: true }).fill('Ayşe');
    await page.getByLabel('Uçak', { exact: true }).fill('VTOL-1');
    await page.getByRole('button', { name: 'Uçuşu kaydet' }).click();
    await page.getByRole('button', { name: 'Uçuşu sil: 11 Aralık 2026, VTOL-1' }).click();

    const bildirim = page.getByRole('status').filter({ hasText: 'Uçuş silindi.' });
    await expect(bildirim).toBeVisible();
    const bildirimKutusu = await kutusu(bildirim);
    expect(bildirimKutusu.y + bildirimKutusu.height).toBeLessThanOrEqual(cubuk.y);
    // Geri al düğmesi tıklanabilir (çubuk örtmüyor).
    await bildirim.getByRole('button', { name: 'Geri al' }).click();
    await expect(bildirim).toBeHidden();
  });

  test('KK-20.4 masaüstünde sekmeler üst çubuktadır', async ({ page }, testInfo) => {
    test.skip(testInfo.project.name !== 'masaustu', 'Masaüstü görünümüne özgü');

    await page.goto('./#/kontrol');
    const cubuk = await kutusu(sekmeler(page));
    expect(cubuk.y).toBeLessThan(80);
  });

  test('KK-20.5 bilinmeyen adresler ana sayfaya yönlendirilir', async ({ page }) => {
    await page.goto('./#/olmayan-sayfa');

    await expect(page).toHaveURL(/#\/$/);
    await expect(baslik(page)).toHaveText(ANA_BASLIK);
    await expect(sekme(page, 'Ana sayfa')).toHaveAttribute('aria-current', 'page');
  });
});
