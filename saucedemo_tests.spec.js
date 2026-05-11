const { test, expect } = require('@playwright/test');

const BASE_URL = 'https://www.saucedemo.com/';

async function login(page, username = 'standard_user', password = 'secret_sauce') {
  await page.goto(BASE_URL);
  await page.locator('#user-name').fill(username);
  await page.locator('#password').fill(password);
  await page.locator('#login-button').click();
  await expect(page).toHaveURL(/\/inventory\.html$/);
}

async function addFirstProductToCart(page) {
  await page.locator('.inventory_item .btn_inventory').first().click();
}

async function goToCart(page) {
  await page.locator('.shopping_cart_link').click();
}

test.describe('Sauce Demo tests', () => {
  test('TC_LOGIN_001: Valid Login', async ({ page }) => {
    await page.goto(BASE_URL);
    await page.locator('#user-name').fill('standard_user');
    await page.locator('#password').fill('secret_sauce');
    await page.locator('#login-button').click();
    await expect(page).toHaveURL(/\/inventory\.html$/);
    await expect(page.locator('.inventory_list')).toBeVisible();
  });

  test('TC_LOGIN_002: Invalid Login', async ({ page }) => {
    await page.goto(BASE_URL);
    await page.locator('#user-name').fill('standard_user');
    await page.locator('#password').fill('wrong_pass');
    await page.locator('#login-button').click();
    await expect(page.locator('[data-test="error"]')).toHaveText(/Username and password do not match any user in this service/);
  });

  test('TC_PRODUCT_001: Verify Product Count', async ({ page }) => {
    await login(page);
    await expect(page.locator('.inventory_item')).toHaveCount(6);
  });

  test('TC_PRODUCT_002: Sort Price Low to High', async ({ page }) => {
    await login(page);
    await page.locator('.product_sort_container').selectOption('lohi');
    const prices = await page.locator('.inventory_item_price').allTextContents();
    const numericPrices = prices.map(price => parseFloat(price.replace('$', '')));
    const sortedPrices = [...numericPrices].sort((a, b) => a - b);
    expect(numericPrices).toEqual(sortedPrices);
  });

  test('TC_CART_001: Add to Cart', async ({ page }) => {
    await login(page);
    await addFirstProductToCart(page);
    await expect(page.locator('.shopping_cart_badge')).toHaveText('1');
  });

  test('TC_CART_002: Remove from Cart', async ({ page }) => {
    await login(page);
    await addFirstProductToCart(page);
    await page.locator('.btn_secondary').first().click();
    await expect(page.locator('.shopping_cart_badge')).toHaveCount(0);
    await expect(page.locator('.btn_inventory').first()).toHaveText('Add to cart');
  });

  test('TC_CHECKOUT_001: Successful Checkout', async ({ page }) => {
    await login(page);
    await addFirstProductToCart(page);
    await goToCart(page);
    await expect(page).toHaveURL(/cart\.html$/);
    await page.locator('#checkout').click();
    await expect(page).toHaveURL(/checkout-step-one\.html$/);
    await page.locator('#first-name').fill('John');
    await page.locator('#last-name').fill('Doe');
    await page.locator('#postal-code').fill('560001');
    await page.locator('#continue').click();
    await expect(page).toHaveURL(/checkout-step-two\.html$/);
    await expect(page.locator('.summary_info')).toBeVisible();
    await page.locator('#finish').click();
    await expect(page).toHaveURL(/checkout-complete\.html$/);
    await expect(page.locator('.complete-header')).toHaveText(/thank you for your order!/i);
  });

  test('TC_CHECKOUT_002: Missing First Name', async ({ page }) => {
    await login(page);
    await addFirstProductToCart(page);
    await goToCart(page);
    await page.locator('#checkout').click();
    await page.locator('#last-name').fill('Doe');
    await page.locator('#postal-code').fill('560001');
    await page.locator('#continue').click();
    await expect(page.locator('[data-test="error"]')).toHaveText(/First Name is required/);
  });
});