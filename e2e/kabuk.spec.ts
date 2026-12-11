import { expect, test } from '@playwright/test';

/** KK-3.3: uygulama açılır ve temel gezinme çalışır (duman testi). */
test.describe('Uygulama kabuğu', () => {
  test('açılışta ana sayfa seçili gelir', async ({ page }) => {
    await page.goto('./');
    await expect(page).toHaveTitle(/Kalkış/);
    await expect(page.getByRole('link', { name: 'Ana sayfa', exact: true })).toHaveAttribute(
      'aria-current',
      'page',
    );
    await expect(page.getByRole('heading', { level: 1 })).toHaveText(
      'Her kalkış eksiksiz bir kontrolle başlar.',
    );
  });

  test('sekmeler arasında geçiş yapılır ve adres güncellenir', async ({ page }) => {
    await page.goto('./');
    await page.getByRole('link', { name: 'Defter', exact: true }).click();
    await expect(page).toHaveURL(/#\/defter$/);
    await expect(page.getByRole('heading', { level: 1 })).toHaveText('Uçuş defteri');
    await expect(page).toHaveTitle('Uçuş defteri · Kalkış');
    await expect(page.getByRole('link', { name: 'Defter', exact: true })).toHaveAttribute(
      'aria-current',
      'page',
    );
  });

  test('alt bilgide verilerin cihazda saklandığı belirtilir', async ({ page }) => {
    await page.goto('./');
    await expect(page.getByRole('contentinfo')).toContainText('yalnızca bu cihazda');
  });
});
