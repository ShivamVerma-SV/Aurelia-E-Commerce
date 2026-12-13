import { randomUUID } from 'node:crypto';
import { mkdir } from 'node:fs/promises';
import { join } from 'node:path';
import { expect, Page, test } from '@playwright/test';

async function capture(page: Page, name: string) {
  const directory = process.env['AURELIA_SCREENSHOTS'];
  if (!directory) return;
  await mkdir(directory, { recursive: true });
  const dismiss = page.getByRole('button', { name: 'Dismiss notification' });
  if (await dismiss.isVisible()) await dismiss.click();
  await page.evaluate(async () => {
    await document.fonts.ready;
    await Promise.all([...document.images].map(async image => {
      image.loading = 'eager';
      await image.decode();
    }));
  });
  await page.screenshot({ path: join(directory, name + '.png'), fullPage: true, animations: 'disabled' });
}

test('guest catalogue, responsive layout and account guard', async ({ page }) => {
  await page.goto('/');
  await expect(page.getByRole('heading', { name: 'Carry well.' })).toBeVisible();
  await expect(page.getByRole('heading', { name: 'Transit Pack' })).toBeVisible();
  await capture(page, 'storefront');

  await page.setViewportSize({ width: 390, height: 844 });
  await expect(page.getByRole('heading', { name: 'Carry well.' })).toBeVisible();
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(390);
  await capture(page, 'storefront-mobile');
  await page.getByRole('link', { name: 'Explore the collection' }).click();
  await page.getByLabel('Category').selectOption({ label: 'Bags' });
  await page.getByLabel('Sort by').selectOption('price-asc');
  await expect(page.getByText('2 products')).toBeVisible();
  await expect(page.locator('.product-card h3').first()).toHaveText('Utility Pouch');
  await page.getByRole('link', { name: 'Bag 0' }).click();
  await expect(page).toHaveURL(/\/login\?next=%2Fcart/);
});

test('customer checks out with GST and an admin manages the order and inventory', async ({ page }) => {
  const adminEmail = process.env['ADMIN_EMAIL'];
  const adminPassword = process.env['ADMIN_PASSWORD'];
  if (!adminEmail || !adminPassword) throw new Error('Set ADMIN_EMAIL and ADMIN_PASSWORD for the local test instance.');
  const suffix = randomUUID().slice(0, 8);
  await page.goto('/register');
  await page.getByRole('button', { name: 'Create account' }).click();
  await expect(page.getByText('Enter a valid email address.')).toBeVisible();
  await page.getByLabel('Name', { exact: true }).fill('Aurelia Demo Customer');
  await page.getByLabel('Email').fill(`aurelia-qa-${suffix}@example.test`);
  await page.getByLabel('Password').fill(randomUUID());
  await page.getByRole('button', { name: 'Create account' }).click();
  await expect(page.getByRole('heading', { name: 'Shop the collection' })).toBeVisible();

  await page.getByRole('link', { name: 'View Field Bottle' }).click();
  await page.getByRole('button', { name: 'Add to bag' }).click();
  await expect(page.getByRole('link', { name: 'Bag 1' })).toBeVisible();
  await page.getByRole('link', { name: 'Bag 1' }).click();
  const quantity = page.getByRole('spinbutton', { name: 'Quantity for Field Bottle' });
  await quantity.fill('2');
  await quantity.press('Tab');
  await expect(page.getByRole('link', { name: 'Bag 2' })).toBeVisible();
  const breakdown = page.getByText('GST (18%)', { exact: true });
  await expect(breakdown).toBeVisible();
  await expect(page.getByText('₹464.40')).toBeVisible();
  await expect(page.getByText('₹3,044.40')).toBeVisible();
  await capture(page, 'shopping-bag');

  await page.getByRole('link', { name: 'Checkout' }).click();
  await page.getByLabel('Phone').fill('9876543210');
  await page.getByLabel('Street address').fill('Demo apartment, 10 Sample Lane');
  await page.getByLabel('City').fill('New Delhi');
  await page.getByLabel('State').fill('Delhi');
  await page.getByLabel('PIN code').fill('110001');
  await page.getByRole('button', { name: 'Place order' }).click();
  await expect(page.getByRole('heading', { name: 'Order placed' })).toBeVisible();
  await expect(page.getByText('Pending', { exact: true })).toBeVisible();
  await capture(page, 'order-confirmation');
  const orderId = new URL(page.url()).pathname.split('/')[2];
  await page.getByRole('link', { name: 'Your orders', exact: false }).click();
  await expect(page.getByRole('link', { name: 'View order ' + orderId })).toBeVisible();

  await page.getByRole('button', { name: 'Sign out' }).click();
  await page.getByRole('link', { name: 'Sign in' }).click();
  await page.getByLabel('Email').fill(adminEmail);
  await page.getByLabel('Password').fill(adminPassword);
  await page.getByRole('button', { name: 'Sign in' }).click();
  await expect(page.getByRole('heading', { name: 'Store overview' })).toBeVisible();
  await expect(page.getByText('Low-stock products')).toBeVisible();
  await capture(page, 'admin-dashboard');

  await page.getByRole('link', { name: 'Orders', exact: true }).click();
  await page.getByRole('link', { name: 'View order ' + orderId, exact: true }).click();
  await page.getByRole('button', { name: 'Confirm order' }).click();
  await expect(page.getByText('Confirmed', { exact: true })).toBeVisible();

  await page.goto('/admin/categories');
  const category = `QA Travel ${suffix}`;
  await page.getByLabel('New category name').fill(category);
  await page.getByRole('button', { name: 'Add category' }).click();
  await expect(page.getByRole('cell', { name: category })).toBeVisible();

  await page.goto('/admin/products/new');
  const product = `QA Organizer ${suffix}`;
  await page.getByLabel('Product name').fill(product);
  await page.getByLabel('Category', { exact: true }).selectOption({ label: category });
  await page.getByLabel('Description').fill('A product created by the browser test.');
  await page.getByLabel('Image URL').fill('/images/utility-pouch.webp');
  await page.getByLabel('Price (INR)').fill('500');
  await page.getByLabel('Stock quantity').fill('4');
  await page.getByRole('button', { name: 'Save product' }).click();
  await expect(page.getByRole('heading', { name: 'Products', exact: true })).toBeVisible();

  await page.goto('/admin/inventory');
  await page.getByLabel('Search products').fill(product);
  await page.getByRole('button', { name: 'Search' }).click();
  const row = page.getByRole('row').filter({ hasText: product });
  await expect(row.getByText('Low', { exact: true })).toBeVisible();
  await row.getByRole('link', { name: 'Edit' }).click();
  await page.getByLabel('Stock quantity').fill('9');
  await page.getByRole('button', { name: 'Save product' }).click();
  await expect(page.getByRole('heading', { name: 'Inventory' })).toBeVisible();
  await page.getByLabel('Search products').fill(product);
  await page.getByRole('button', { name: 'Search' }).click();
  await expect(row.getByRole('cell', { name: '9', exact: true })).toBeVisible();
  page.once('dialog', dialog => dialog.accept());
  await row.getByRole('button', { name: 'Deactivate' }).click();
  await expect(row.getByRole('cell', { name: 'Inactive', exact: true })).toBeVisible();
});
