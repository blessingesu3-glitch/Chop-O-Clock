/** Live Next.js brand review. Run on a machine with npm dependencies and Playwright Chromium installed.
 *  npx playwright test tests/e2e/screenshot-brand.spec.ts --project=desktop-chrome
 */
import {test, expect} from '@playwright/test';
import {mkdir} from 'node:fs/promises';
import path from 'node:path';

test('capture the Butter & Deep Green user journey across screen sizes', async ({page}, testInfo) => {
  const folder=path.join('brand-review-screenshots',testInfo.project.name);
  await mkdir(folder,{recursive:true});
  const capture=async(name:string)=>page.screenshot({path:path.join(folder,`${name}.png`),fullPage:true,animations:'disabled'});
  await page.setViewportSize({width:1440,height:900});
  await page.goto('/');
  await expect(page.getByRole('button',{name:/oya, let.s start/i})).toBeVisible();
  await page.getByRole('button',{name:/oya, let.s start/i}).click();
  await page.getByRole('button',{name:/skip optional preferences/i}).click();
  await expect(page).toHaveURL(/\/home$/);
  await capture('01-home-desktop-1440x900');
  await page.setViewportSize({width:768,height:1024});
  await capture('02-home-tablet-768x1024');
  await page.setViewportSize({width:390,height:844});
  await capture('03-home-mobile-390x844');
  await page.getByRole('link',{name:/sort my dinner/i}).click();
  await capture('04-check-in-situation');
  await page.getByRole('button',{name:/already home/i}).click();
  await page.getByRole('button',{name:/^next/i}).click();
  await capture('05-check-in-energy');
  await page.getByRole('button',{name:/no strength abeg/i}).click();
  await page.getByRole('button',{name:/^next/i}).click();
  await page.getByRole('button',{name:/bread/i}).click();
  await page.getByRole('button',{name:/eggs/i}).click();
  await capture('06-ingredients');
  await page.getByRole('button',{name:/find my dinner/i}).click();
  await expect(page.locator('.night-rec-primary')).toBeVisible();
  await capture('07-recommendation');
  await page.getByRole('link',{name:/give me another idea/i}).click();
  await capture('08-alternatives');
  await page.getByRole('button',{name:/choose this meal/i}).first().click();
  await capture('09-dinner-sorted');
  await page.goto('/history');
  await capture('10-history');
  await page.goto('/preferences');
  await capture('11-settings');
  // A failed screenshot is useful evidence; don't silently mask the failure.
});
