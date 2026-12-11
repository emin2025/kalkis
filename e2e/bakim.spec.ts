import { expect, test, type Page } from '@playwright/test';

/**
 * Kart #12 — Bakım hatırlatıcısı: kabul testleri.
 * Her test adı panodaki kabul kriterinin kimliğiyle (KK-12.x) başlar.
 * Saat 11 Aralık 2026 09:30 (İstanbul) olarak sabitlenir.
 */

const SAAT = new Date('2026-12-11T09:30:00+03:00');

interface UcakGirdisi {
  ad: string;
  tip?: 'multikopter' | 'vtol' | 'sabit-kanat';
  aralik?: string;
}

const kartlar = (page: Page) => page.getByRole('list', { name: 'Uçaklar' }).getByRole('listitem');
const kart = (page: Page, ad: string) =>
  kartlar(page).filter({ has: page.getByRole('heading', { name: ad, exact: true }) });
const sekme = (page: Page, ad: string) => page.getByRole('link', { name: ad, exact: true });

const BASLIKLAR = { Defter: 'Uçuş defteri', Filo: 'Filo' } as const;

/** Sekmeye geçer ve yeni bölümün çizilmesini bekler (geçiş hashchange ile eşzamansızdır). */
async function bolumeGec(page: Page, ad: keyof typeof BASLIKLAR): Promise<void> {
  await sekme(page, ad).click();
  await expect(page.getByRole('heading', { level: 1 })).toHaveText(BASLIKLAR[ad]);
}

async function ucakEkle(page: Page, u: UcakGirdisi): Promise<void> {
  await page.getByLabel('Uçak adı').fill(u.ad);
  if (u.tip) await page.getByLabel('Tip').selectOption(u.tip);
  if (u.aralik) await page.getByLabel('Bakım aralığı').fill(u.aralik);
  await page.getByRole('button', { name: 'Uçağı ekle' }).click();
}

async function ucusEkle(page: Page, ucak: string, sure: string): Promise<void> {
  await bolumeGec(page, 'Defter');
  await page.getByLabel('Süre').fill(sure);
  await page.getByLabel('Pilot').fill('Ayşe Yılmaz');
  await page.getByLabel('Uçak', { exact: true }).fill(ucak);
  const once = await page.getByRole('list', { name: 'Uçuşlar' }).getByRole('listitem').count();
  await page.getByRole('button', { name: 'Uçuşu kaydet' }).click();
  await expect(page.getByRole('list', { name: 'Uçuşlar' }).getByRole('listitem')).toHaveCount(
    once + 1,
  );
}

test.beforeEach(async ({ page }) => {
  await page.clock.setFixedTime(SAAT);
  await page.goto('./#/filo/ucaklar');
});

test.describe('Kart #12 — Bakım hatırlatıcısı', () => {
  test('Filo, Uçaklar bölümüyle açılır; boş durum ve sıfır özet görünür', async ({ page }) => {
    await expect(page.getByRole('heading', { level: 1 })).toHaveText('Filo');
    await expect(page.getByRole('tab', { name: /Uçaklar/ })).toHaveAttribute(
      'aria-selected',
      'true',
    );
    await expect(page.getByText('Henüz uçak yok')).toBeVisible();
    await expect(page.getByTestId('ucak-toplam')).toHaveText('0');
  });

  test('KK-12.1 her uçak için bakım aralığı tanımlanabilir', async ({ page }) => {
    await ucakEkle(page, { ad: 'VTOL-1', tip: 'vtol', aralik: '10' });
    await ucakEkle(page, { ad: 'Quad-F4', tip: 'multikopter', aralik: '5' });

    await expect(kartlar(page)).toHaveCount(2);
    const vtol = kart(page, 'VTOL-1');
    await expect(vtol).toContainText('VTOL · her 10 saatte bakım');
    await expect(vtol.getByTestId('bakim-sayaci')).toHaveText('0 dk / 10 sa');
    await expect(vtol.getByTestId('bakim-kalan')).toHaveText('Bakıma 10 sa kaldı');
    await expect(vtol).toContainText('Uygun');
    await expect(vtol).toContainText('Henüz bakım yapılmadı');
    await expect(kart(page, 'Quad-F4')).toContainText('Multikopter · her 5 saatte bakım');
    await expect(page.getByTestId('ucak-toplam')).toHaveText('2');

    // Form varsayılanlara döner; sayfa yenilense de uçaklar korunur.
    await expect(page.getByLabel('Uçak adı')).toHaveValue('');
    await expect(page.getByLabel('Bakım aralığı')).toHaveValue('10');
    await page.reload();
    await expect(kart(page, 'Quad-F4').getByTestId('bakim-sayaci')).toHaveText('0 dk / 5 sa');
  });

  test('KK-12.1 eksik, hatalı veya tekrar eden bilgiyle uçak eklenmez; hata alanın altında görünür', async ({
    page,
  }) => {
    await page.getByLabel('Bakım aralığı').fill('');
    await page.getByRole('button', { name: 'Uçağı ekle' }).click();
    await expect(page.getByText('Uçak adını girin.')).toBeVisible();
    await expect(page.getByText('Bakım aralığını girin.')).toBeVisible();
    await expect(page.getByLabel('Uçak adı')).toBeFocused();
    await expect(kartlar(page)).toHaveCount(0);

    await ucakEkle(page, { ad: 'VTOL-1', aralik: '10' });
    await expect(kartlar(page)).toHaveCount(1);

    await ucakEkle(page, { ad: ' vtol-1 ', aralik: '0' });
    await expect(page.getByText('Bu adla bir uçak zaten var.')).toBeVisible();
    await expect(page.getByText('Bakım aralığı 1–500 saat arasında olmalı.')).toBeVisible();
    await expect(page.getByLabel('Bakım aralığı')).toHaveValue('0');
    await expect(kartlar(page)).toHaveCount(1);
  });

  test('KK-12.2 bakımdan sonraki uçuş süresi aralığı aşan uçak için "Bakım zamanı" uyarısı görünür', async ({
    page,
  }) => {
    await ucakEkle(page, { ad: 'VTOL-1', tip: 'vtol', aralik: '1' });

    // 50 dk: aralığın %80'ini geçti → sarı uyarı.
    await ucusEkle(page, 'VTOL-1', '50');
    await bolumeGec(page, 'Filo');
    const vtol = kart(page, 'VTOL-1');
    await expect(vtol.getByTestId('bakim-sayaci')).toHaveText('50 dk / 1 sa');
    await expect(vtol).toHaveAttribute('data-bakim', 'yakin');
    await expect(vtol).toContainText('Bakım yaklaşıyor');

    // Defter, uçuştan önce uyarır.
    await bolumeGec(page, 'Defter');
    await page.getByLabel('Uçak', { exact: true }).fill('vtol-1');
    await expect(page.getByText('Bakım yaklaşıyor:')).toBeVisible();

    // +15 dk: 1 sa 5 dk > 1 sa → kırmızı "Bakım zamanı".
    await ucusEkle(page, 'vtol-1', '15');
    await bolumeGec(page, 'Filo');
    await expect(vtol.getByTestId('bakim-sayaci')).toHaveText('1 sa 5 dk / 1 sa');
    await expect(vtol).toHaveAttribute('data-bakim', 'zamani');
    await expect(vtol).toContainText('Bakım zamanı');
    await expect(vtol.getByTestId('bakim-kalan')).toHaveText('Aralık 5 dk aşıldı');
    await expect(page.getByTestId('ucak-zamani')).toHaveText('1');
    await expect(page.getByTestId('ucak-yakin')).toHaveText('0');

    // Kırmızı: hap gerçekten tehlike renginde.
    const renk = await vtol.locator('.durum-hapi').evaluate((el) => getComputedStyle(el).color);
    const tehlike = await page.evaluate(() => {
      const d = document.createElement('span');
      d.style.color = getComputedStyle(document.documentElement).getPropertyValue('--danger');
      document.body.append(d);
      const sonuc = getComputedStyle(d).color;
      d.remove();
      return sonuc;
    });
    expect(renk).toBe(tehlike);

    await bolumeGec(page, 'Defter');
    await page.getByLabel('Uçak', { exact: true }).fill('VTOL-1');
    await expect(page.getByText('Bakım zamanı:')).toBeVisible();
    await expect(page.getByText('Uçuştan önce bakım yapın.')).toBeVisible();
  });

  test('KK-12.3 "Bakım yapıldı" işaretlenince sayaç sıfırlanır', async ({ page }) => {
    await ucakEkle(page, { ad: 'VTOL-1', tip: 'vtol', aralik: '1' });
    await ucusEkle(page, 'VTOL-1', '70');
    await bolumeGec(page, 'Filo');
    const vtol = kart(page, 'VTOL-1');
    await expect(vtol).toHaveAttribute('data-bakim', 'zamani');

    await page.getByRole('button', { name: 'Bakım yapıldı: VTOL-1' }).click();
    await expect(vtol.getByTestId('bakim-sayaci')).toHaveText('0 dk / 1 sa');
    await expect(vtol).toHaveAttribute('data-bakim', 'uygun');
    await expect(vtol).toContainText('Son bakım: 11 Ara');
    await expect(page.getByTestId('ucak-zamani')).toHaveText('0');
    await expect(page.getByRole('button', { name: 'Bakım yapıldı: VTOL-1' })).toBeFocused();
    await expect(
      page.getByRole('status').filter({ hasText: 'VTOL-1 bakımı kaydedildi; sayaç sıfırlandı.' }),
    ).toBeVisible();

    // Bakımdan sonra yapılan uçuş yeniden sayılır; öncekiler sayılmaz.
    await page.clock.setFixedTime(new Date('2026-12-11T11:00:00+03:00'));
    await ucusEkle(page, 'VTOL-1', '20');
    await bolumeGec(page, 'Filo');
    await expect(vtol.getByTestId('bakim-sayaci')).toHaveText('20 dk / 1 sa');

    // Sayfa yenilense de bakım kaydı korunur.
    await page.reload();
    await expect(kart(page, 'VTOL-1').getByTestId('bakim-sayaci')).toHaveText('20 dk / 1 sa');
  });

  test('yanlışlıkla işaretlenen bakım "Geri al" ile geri alınır', async ({ page }) => {
    await ucakEkle(page, { ad: 'VTOL-1', aralik: '1' });
    await ucusEkle(page, 'VTOL-1', '70');
    await bolumeGec(page, 'Filo');

    await page.getByRole('button', { name: 'Bakım yapıldı: VTOL-1' }).click();
    const vtol = kart(page, 'VTOL-1');
    await expect(vtol.getByTestId('bakim-sayaci')).toHaveText('0 dk / 1 sa');

    await page.getByRole('status').getByRole('button', { name: 'Geri al' }).click();
    await expect(vtol.getByTestId('bakim-sayaci')).toHaveText('1 sa 10 dk / 1 sa');
    await expect(vtol).toHaveAttribute('data-bakim', 'zamani');
    await expect(vtol).toContainText('Henüz bakım yapılmadı');
  });

  test('silinen uçak "Geri al" ile geri gelir', async ({ page }) => {
    await ucakEkle(page, { ad: 'Alfa', aralik: '10' });
    await ucakEkle(page, { ad: 'Bravo', aralik: '10' });

    await page.getByRole('button', { name: 'Uçağı sil: Alfa' }).click();
    const bildirim = page.getByRole('status').filter({ hasText: 'Alfa silindi.' });
    await expect(bildirim).toBeVisible();
    await expect(kartlar(page)).toHaveCount(1);
    await expect(page.getByRole('button', { name: 'Uçağı sil: Bravo' })).toBeFocused();

    await bildirim.getByRole('button', { name: 'Geri al' }).click();
    await expect(kartlar(page)).toHaveCount(2);
    await expect(kartlar(page).first()).toContainText('Alfa');
  });

  test('defterde Uçak alanı filodaki uçakları önerir; kayıtsız uçak için not gösterir', async ({
    page,
  }) => {
    await ucakEkle(page, { ad: 'VTOL-1', aralik: '10' });
    await bolumeGec(page, 'Defter');

    await expect(page.locator('#ucak-onerileri option')).toHaveCount(1);
    await expect(page.locator('#ucak-onerileri option').first()).toHaveAttribute('value', 'VTOL-1');

    const ucak = page.getByLabel('Uçak', { exact: true });
    await ucak.fill('VTOL-1');
    await expect(page.getByText('VTOL-1 · bakım sayacı 0 dk / 10 sa.')).toBeVisible();

    await ucak.fill('X9');
    await expect(page.getByText('“X9” filoda kayıtlı değil; bakım sayacı tutulmaz.')).toBeVisible();
    await page.getByRole('link', { name: 'Filo’ya ekle' }).click();
    await expect(page).toHaveURL(/#\/filo\/ucaklar$/);
    await expect(page.getByRole('tab', { name: /Uçaklar/ })).toHaveAttribute(
      'aria-selected',
      'true',
    );
  });

  test('Filo alt bölümleri adresle açılır; sekmeler adresi ve son bölümü günceller', async ({
    page,
  }) => {
    const ucaklar = page.getByRole('tab', { name: /Uçaklar/ });
    const bataryalar = page.getByRole('tab', { name: /Bataryalar/ });

    await page.goto('./#/filo/bataryalar');
    await expect(bataryalar).toHaveAttribute('aria-selected', 'true');
    await expect(page.getByRole('heading', { name: 'Yeni batarya' })).toBeVisible();
    await expect(page.getByRole('heading', { name: 'Yeni uçak' })).toBeHidden();

    // Ok tuşlarıyla sekmeler arasında geçilir; adres bölümü izler.
    await bataryalar.focus();
    await page.keyboard.press('ArrowLeft');
    await expect(ucaklar).toBeFocused();
    await expect(ucaklar).toHaveAttribute('aria-selected', 'true');
    await expect(page).toHaveURL(/#\/filo\/ucaklar$/);

    await bataryalar.click();
    await expect(page).toHaveURL(/#\/filo\/bataryalar$/);

    // Başka bölüme gidip Filo'ya dönünce son açılan bölüm gelir.
    await bolumeGec(page, 'Defter');
    await bolumeGec(page, 'Filo');
    await expect(bataryalar).toHaveAttribute('aria-selected', 'true');

    // Geçersiz alt bölüm adresten atılır.
    await page.goto('./#/filo/olmayan');
    await expect(page.getByRole('heading', { level: 1 })).toHaveText('Filo');
    await expect(page).toHaveURL(/#\/filo\/(ucaklar|bataryalar)$/);
  });
});
