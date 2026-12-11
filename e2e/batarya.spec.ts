import { expect, test, type Page } from '@playwright/test';

/**
 * Kart #5 — Batarya envanteri ve döngü sayacı: kabul testleri.
 * Her test adı panodaki kabul kriterinin kimliğiyle (KK-5.x) başlar.
 * Saat 11 Aralık 2026 09:30 (İstanbul) olarak sabitlenir.
 */

interface BataryaGirdisi {
  etiket: string;
  hucre?: string;
  kapasite: string;
  esik?: string;
  onceki?: string;
}

const kartlar = (page: Page) =>
  page.getByRole('list', { name: 'Bataryalar' }).getByRole('listitem');
const kart = (page: Page, etiket: string) =>
  kartlar(page).filter({ has: page.getByRole('heading', { name: etiket, exact: true }) });
const sekme = (page: Page, ad: string) => page.getByRole('link', { name: ad, exact: true });

const BASLIKLAR = { Defter: 'Uçuş defteri', Filo: 'Filo' } as const;

/**
 * Sekmeye geçer ve yeni bölümün çizilmesini bekler. Geçiş hashchange ile eşzamansızdır;
 * beklemeden aranan bir etiket (ör. "Batarya") hâlâ önceki ekrandaki öğelerle eşleşebilir.
 */
async function bolumeGec(page: Page, ad: keyof typeof BASLIKLAR): Promise<void> {
  await sekme(page, ad).click();
  await expect(page.getByRole('heading', { level: 1 })).toHaveText(BASLIKLAR[ad]);
}

async function bataryaEkle(page: Page, b: BataryaGirdisi): Promise<void> {
  await page.getByLabel('Etiket').fill(b.etiket);
  if (b.hucre) await page.getByLabel('Hücre').selectOption(b.hucre);
  await page.getByLabel('Kapasite').fill(b.kapasite);
  if (b.esik) await page.getByLabel('Döngü eşiği').fill(b.esik);
  if (b.onceki) await page.getByLabel('Önceki döngü').fill(b.onceki);
  await page.getByRole('button', { name: 'Bataryayı ekle' }).click();
}

async function ucusEkle(page: Page, batarya: string): Promise<void> {
  await bolumeGec(page, 'Defter');
  await page.getByLabel('Süre').fill('20');
  await page.getByLabel('Pilot').fill('Ayşe Yılmaz');
  await page.getByLabel('Uçak').fill('VTOL-1');
  await page.getByLabel('Batarya').fill(batarya);
  await page.getByRole('button', { name: 'Uçuşu kaydet' }).click();
  await expect(
    page.getByRole('list', { name: 'Uçuşlar' }).getByRole('listitem').first(),
  ).toBeVisible();
}

test.beforeEach(async ({ page }) => {
  await page.clock.setFixedTime(new Date('2026-12-11T09:30:00+03:00'));
  await page.goto('./#/filo/bataryalar');
});

test.describe('Kart #5 — Batarya envanteri', () => {
  test('başlangıçta boş durum görünür; özet sıfırdır', async ({ page }) => {
    await expect(page.getByRole('heading', { level: 1 })).toHaveText('Filo');
    await expect(page.getByText('Henüz batarya yok')).toBeVisible();
    await expect(page.getByTestId('filo-toplam')).toHaveText('0');
  });

  test('KK-5.1 eklenen batarya etiketi, hücre sayısı ve kapasitesiyle listede görünür', async ({
    page,
  }) => {
    await bataryaEkle(page, { etiket: 'B1', hucre: '6', kapasite: '10000' });

    await expect(kartlar(page)).toHaveCount(1);
    const b1 = kart(page, 'B1');
    await expect(b1).toContainText('6S · 10.000 mAh');
    await expect(b1.getByTestId('dongu')).toHaveText('0 / 150 döngü');
    await expect(b1).toContainText('Sağlıklı');
    await expect(b1).toContainText('Henüz uçmadı');
    await expect(page.getByTestId('filo-toplam')).toHaveText('1');
    // Form temizlenir, varsayılanlara döner.
    await expect(page.getByLabel('Etiket')).toHaveValue('');
    await expect(page.getByLabel('Hücre')).toHaveValue('4');
    await expect(page.getByLabel('Döngü eşiği')).toHaveValue('150');

    // Sayfa yenilense de korunur.
    await page.reload();
    await expect(kart(page, 'B1')).toContainText('6S · 10.000 mAh');
  });

  test('KK-5.1 eksik, hatalı veya tekrar eden bilgiyle batarya eklenmez; hata alanın altında görünür', async ({
    page,
  }) => {
    await page.getByRole('button', { name: 'Bataryayı ekle' }).click();
    await expect(page.getByText('Batarya etiketini girin.')).toBeVisible();
    await expect(page.getByText('Kapasiteyi girin.')).toBeVisible();
    await expect(page.getByLabel('Etiket')).toBeFocused();
    await expect(kartlar(page)).toHaveCount(0);

    await bataryaEkle(page, { etiket: 'B1', kapasite: '5000' });
    await expect(kartlar(page)).toHaveCount(1);

    // Aynı etiket (büyük/küçük harf farkı önemsiz) ve aralık dışı kapasite.
    await bataryaEkle(page, { etiket: ' b1 ', kapasite: '50' });
    await expect(page.getByText('Bu etiketle bir batarya zaten var.')).toBeVisible();
    await expect(page.getByText('Kapasite 100–50.000 mAh arasında olmalı.')).toBeVisible();
    await expect(page.getByLabel('Kapasite')).toHaveValue('50');
    await expect(kartlar(page)).toHaveCount(1);
  });

  test('KK-5.2 uçuş kaydında seçilen bataryanın döngü sayısı 1 artar', async ({ page }) => {
    await bataryaEkle(page, { etiket: 'B1', kapasite: '5000', onceki: '40' });
    await bataryaEkle(page, { etiket: 'B2', kapasite: '5000' });
    await expect(kart(page, 'B1').getByTestId('dongu')).toHaveText('40 / 150 döngü');

    // Defterde etiket önerilir ve bu uçuşla girilecek döngü gösterilir.
    await bolumeGec(page, 'Defter');
    await page.getByLabel('Batarya').fill('b1');
    await expect(page.getByText('bu uçuşla 41/150 döngü')).toBeVisible();

    await ucusEkle(page, 'b1');
    await bolumeGec(page, 'Filo');
    await expect(kart(page, 'B1').getByTestId('dongu')).toHaveText('41 / 150 döngü');
    await expect(kart(page, 'B1')).toContainText('Son uçuş: 11 Ara');
    await expect(kart(page, 'B2').getByTestId('dongu')).toHaveText('0 / 150 döngü');

    // Uçuş silinirse sayaç da geri iner; "Geri al" ile tekrar artar.
    await bolumeGec(page, 'Defter');
    await page.getByRole('button', { name: 'Uçuşu sil: 11 Aralık 2026, VTOL-1' }).click();
    await bolumeGec(page, 'Filo');
    await expect(kart(page, 'B1').getByTestId('dongu')).toHaveText('40 / 150 döngü');
  });

  test('KK-5.3 döngü eşiğini (varsayılan 150) aşan batarya kırmızı uyarıyla işaretlenir', async ({
    page,
  }) => {
    await bataryaEkle(page, { etiket: 'B3', kapasite: '5000', onceki: '150' });
    const b3 = kart(page, 'B3');
    // Eşiğe ulaştı ama aşmadı: sarı uyarı.
    await expect(b3).toHaveAttribute('data-saglik', 'yakin');
    await expect(b3).toContainText('Eşiğe yakın');
    await expect(page.getByTestId('filo-yakin')).toHaveText('1');

    // Defter, bu uçuşla eşiğin aşılacağını önceden söyler.
    await bolumeGec(page, 'Defter');
    await page.getByLabel('Batarya').fill('B3');
    await expect(page.getByText('Eşik aşıldı:')).toBeVisible();
    await expect(page.getByText('Bataryayı değiştirmeniz önerilir.')).toBeVisible();

    await ucusEkle(page, 'B3');
    await bolumeGec(page, 'Filo');
    await expect(b3).toHaveAttribute('data-saglik', 'asildi');
    await expect(b3.getByTestId('dongu')).toHaveText('151 / 150 döngü');
    await expect(b3).toContainText('Eşik aşıldı');
    await expect(b3).toContainText('Kullanımdan kaldırın');
    await expect(page.getByTestId('filo-asildi')).toHaveText('1');
    await expect(page.getByTestId('filo-yakin')).toHaveText('0');

    // Kırmızı: uyarı rengi gerçekten tehlike tonunda.
    const renk = await b3.locator('.durum-hapi').evaluate((el) => getComputedStyle(el).color);
    const tehlike = await page.evaluate(() =>
      getComputedStyle(document.documentElement).getPropertyValue('--danger').trim(),
    );
    expect(renk).toBe(
      await page.evaluate((c) => {
        const d = document.createElement('span');
        d.style.color = c;
        document.body.append(d);
        const sonuc = getComputedStyle(d).color;
        d.remove();
        return sonuc;
      }, tehlike),
    );
  });

  test('silinen batarya "Geri al" ile geri gelir', async ({ page }) => {
    await bataryaEkle(page, { etiket: 'B1', kapasite: '5000' });
    await bataryaEkle(page, { etiket: 'B2', kapasite: '5000' });

    await page.getByRole('button', { name: 'Bataryayı sil: B1' }).click();
    const bildirim = page.getByRole('status').filter({ hasText: 'B1 silindi.' });
    await expect(bildirim).toBeVisible();
    await expect(kartlar(page)).toHaveCount(1);

    await bildirim.getByRole('button', { name: 'Geri al' }).click();
    await expect(kartlar(page)).toHaveCount(2);
    await expect(kartlar(page).first()).toContainText('B1');
  });
});
