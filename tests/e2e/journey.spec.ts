import { test, expect } from '@playwright/test';

async function onboard(page: import('@playwright/test').Page) {
  await page.goto('/');
  await page.getByRole('button', { name: /oya, let.s start/i }).click();
  await expect(page.getByRole('heading', { name: /let.s set you up/i })).toBeVisible();
  await page.getByRole('button', { name: /skip optional preferences/i }).click();
  await expect(page).toHaveURL(/\/home$/);
}
async function startCheckin(page: import('@playwright/test').Page) {
  await page.getByRole('link', { name: /sort my dinner/i }).click();
  await expect(page.getByRole('heading', { name: /where are you right now/i })).toBeVisible();
  await page.getByRole('button', { name: /already home/i }).click();
  await page.getByRole('button', { name: /^next/i }).click();
  await expect(page.getByRole('heading', { name: /how much strength/i })).toBeVisible();
  await page.getByRole('button', { name: /no strength abeg/i }).click();
  await page.getByRole('button', { name: /^next/i }).click();
}

test('guest confirms food, changes idea, saves dinner and restores it after refresh', async ({ page }) => {
  await onboard(page);
  await startCheckin(page);
  await page.getByRole('button', { name: 'Bread', exact: true }).click();
  await page.getByRole('button', { name: 'Eggs', exact: true }).click();
  await page.getByRole('button', { name: /find my dinner/i }).click();
  await expect(page.locator('.night-rec-primary')).toBeVisible();
  await page.getByRole('link', { name: /give me another idea/i }).click();
  await expect(page.getByRole('heading', { name: /here are a few/i })).toBeVisible();
  await page.getByRole('button', { name: /choose this meal/i }).first().click();
  await expect(page.getByRole('heading', { name: /dinner.*sorted/i })).toBeVisible();
  await page.reload();
  await expect(page.getByRole('heading', { name: /dinner.*sorted/i })).toBeVisible();
  await page.getByRole('link', { name: /back to home/i }).click();
  await expect(page.getByText(/tonight.s decision/i)).toBeVisible();
  await page.goto('/history');
  await expect(page.getByRole('heading', { name: /your dinner history/i })).toBeVisible();
  await expect(page.locator('.night-history-list article')).toHaveCount(1);
});

test('returning guest must explicitly confirm saved pantry', async ({ page }) => {
  await onboard(page);
  await startCheckin(page);
  await page.getByRole('button', { name: 'Rice', exact: true }).click();
  await page.getByRole('button', { name: /find my dinner/i }).click();
  await page.goto('/check-in');
  await page.getByRole('button', { name: /already home/i }).click();
  await page.getByRole('button', { name: /^next/i }).click();
  await page.getByRole('button', { name: /no strength abeg/i }).click();
  await page.getByRole('button', { name: /^next/i }).click();
  await expect(page.getByText(/still have/i)).toBeVisible();
  await page.getByRole('button', { name: /not sure/i }).click();
  await expect(page.locator('.night-rec-primary')).toBeVisible();
  await expect(page.getByText(/don't know what.s in your kitchen/i)).toBeVisible();
});

test('guest preferences persist after reload', async ({ page }) => {
  await onboard(page);
  await page.goto('/preferences');
  await page.getByRole('textbox', { name: 'Preferred name' }).fill('Ada');
  await page.getByLabel('Closing time').fill('18:30');
  await page.getByRole('textbox', { name: 'Foods or allergens to avoid' }).fill('groundnuts');
  await page.getByRole('button', { name: /save my preferences/i }).click();
  await expect(page.getByText(/all saved/i)).toBeVisible();
  await page.reload();
  await expect(page.getByRole('textbox', { name: 'Preferred name' })).toHaveValue('Ada');
  await expect(page.getByLabel('Closing time')).toHaveValue('18:30');
  await expect(page.getByRole('textbox', { name: 'Foods or allergens to avoid' })).toHaveValue('groundnuts');
});

for (const viewport of [{width:1440,height:900},{width:768,height:1024},{width:390,height:844}]) {
  test(`homepage fits ${viewport.width} × ${viewport.height}`, async ({ page }) => {
    await page.setViewportSize(viewport);
    await onboard(page);
    await expect(page.getByRole('link', { name: /sort my dinner/i })).toBeVisible();
    const metrics = await page.evaluate(() => ({ scrollWidth: document.documentElement.scrollWidth, viewportWidth: innerWidth }));
    expect(metrics.scrollWidth).toBeLessThanOrEqual(metrics.viewportWidth + 1);
  });
}

test('leftovers group folds away and opens on demand', async ({ page }) => {
  await onboard(page);
  await startCheckin(page);
  await expect(page.getByRole('button', { name: 'Cooked rice', exact: true })).toBeHidden();
  await page.locator('summary', { hasText: 'Leftovers' }).click();
  await page.getByRole('button', { name: 'Cooked rice', exact: true }).click();
  await page.getByRole('button', { name: 'Stew', exact: true }).click();
  await expect(page.getByText(/2 items confirmed/i)).toBeVisible();
  await page.getByRole('button', { name: /find my dinner/i }).click();
  await expect(page.locator('.night-rec-primary h1')).toHaveText(/rice/i);
});

test('the plate is built from what you ticked: spaghetti + stew, not a vendor', async ({ page }) => {
  await onboard(page);
  await page.getByRole('link', { name: /sort my dinner/i }).click();
  await page.getByRole('button', { name: /already home/i }).click();
  await page.getByRole('button', { name: /^next/i }).click();
  await page.getByRole('button', { name: /i can actually cook/i }).click();
  await page.getByRole('button', { name: /^next/i }).click();
  await page.getByLabel('Search or add an ingredient').fill('pasta');
  await page.getByRole('button', { name: 'Spaghetti', exact: true }).click();
  await page.getByRole('button', { name: 'Clear' }).click();
  await page.getByRole('button', { name: 'Stew', exact: true }).click();
  await page.getByRole('button', { name: /find my dinner/i }).click();
  await expect(page.locator('.night-rec-primary h1')).toHaveText(/spaghetti & stew/i);
  await expect(page.locator('.night-rec-primary')).not.toContainText(/vendor/i);
});
