import { expect, test, type Page } from '@playwright/test';

/**
 * Kart #27 — İki sekmeden aynı anda kayıt: kabul testleri.
 * Aynı tarayıcıda açık iki sekme aynı localStorage'ı paylaşır. Önceden ikisi aynı anda kaydedince
 * "son yazan kazanır" ve bir uçuş sessizce kayboluyordu (20 denemenin 20'sinde).
 * Saat 11 Aralık 2026 09:30 (İstanbul) olarak sabitlenir.
 */

const liste = (page: Page) => page.getByRole('list', { name: 'Uçuşlar' }).getByRole('listitem');

async function ac(page: Page, adres: string): Promise<void> {
  await page.clock.setFixedTime(new Date('2026-12-11T09:30:00+03:00'));
  await page.goto(adres);
}

async function ucusFormunuDoldur(page: Page, pilot: string, batarya?: string): Promise<void> {
  await page.getByLabel('Süre').fill('15');
  await page.getByLabel('Pilot').fill(pilot);
  await page.getByLabel('Uçak').fill('VTOL-1');
  if (batarya) await page.getByLabel('Batarya').fill(batarya);
}

/**
 * İki sekmede "Uçuşu kaydet" düğmesine aynı anda basar. Düğmeler önceden bulunur ve sayfanın içinden
 * tıklanır: Playwright'ın tıklama öncesi beklemeleri iki tıklamanın arasına milisaniyeler sokar ve
 * yarışı gizler (eski kodda bu yolla 20 denemenin 20'sinde bir uçuş kayboluyordu).
 */
async function ayniAndaKaydet(...sekmeler: Page[]): Promise<void> {
  const dugmeler = await Promise.all(
    sekmeler.map((p) => p.getByRole('button', { name: 'Uçuşu kaydet' }).elementHandle()),
  );
  await Promise.all(dugmeler.map((d) => d?.evaluate((dugme: HTMLButtonElement) => dugme.click())));
}

test.describe('Kart #27 — İki sekmeden aynı anda kayıt', () => {
  test('KK-27.1 iki sekmeden aynı anda kaydedilen iki uçuş da iki sekmenin defterinde kalır', async ({
    page,
    context,
  }) => {
    const sekmeB = await context.newPage();
    await ac(page, './#/defter');
    await ac(sekmeB, './#/defter');

    await ucusFormunuDoldur(page, 'Ece Kaya');
    await ucusFormunuDoldur(sekmeB, 'Can Demir');
    await ayniAndaKaydet(page, sekmeB);

    for (const sekme of [page, sekmeB]) {
      await expect(liste(sekme)).toHaveCount(2);
      await expect(liste(sekme).filter({ hasText: 'Ece Kaya' })).toHaveCount(1);
      await expect(liste(sekme).filter({ hasText: 'Can Demir' })).toHaveCount(1);
    }
    // Yenileme sonrası da ikisi depoda.
    await page.reload();
    await expect(liste(page)).toHaveCount(2);
  });

  test('KK-27.2 aynı bataryayla aynı anda kaydedilen iki uçuş döngü sayısını iki artırır', async ({
    page,
    context,
  }) => {
    await ac(page, './#/filo/bataryalar');
    await page.getByLabel('Etiket').fill('B1');
    await page.getByLabel('Kapasite').fill('10000');
    await page.getByLabel('Önceki döngü').fill('10');
    await page.getByRole('button', { name: 'Bataryayı ekle' }).click();

    const sekmeB = await context.newPage();
    await ac(sekmeB, './#/defter');
    await page.getByRole('link', { name: 'Defter', exact: true }).click();
    await expect(page.getByRole('heading', { level: 1 })).toHaveText('Uçuş defteri');

    await ucusFormunuDoldur(page, 'Ece Kaya', 'B1');
    await ucusFormunuDoldur(sekmeB, 'Can Demir', 'B1');
    await ayniAndaKaydet(page, sekmeB);
    await expect(liste(page)).toHaveCount(2);

    await sekmeB.goto('./#/filo/bataryalar');
    const b1 = sekmeB
      .getByRole('list', { name: 'Bataryalar' })
      .getByRole('listitem')
      .filter({ has: sekmeB.getByRole('heading', { name: 'B1', exact: true }) });
    await expect(b1.getByTestId('dongu')).toHaveText('12 / 150 döngü');
  });
});
