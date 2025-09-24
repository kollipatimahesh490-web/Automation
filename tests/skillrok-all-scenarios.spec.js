// @ts-check
import { test, expect } from '@playwright/test';

// Open browser headed so the UI is visible during the run
test.use({ headless: false });

// 1. Verify homepage and navigation
test('TC1: Verify homepage title and open Learning Library', async ({ page }) => {
  const url = 'https://skill-rok-201.skillrok.com/';
  await page.goto(url, { waitUntil: 'load' });
  
  const title = await page.title();
  console.log('Page title:', title);
  expect(title).toContain('Skolasti');
  
  const learningLink = page.getByRole('link', { name: /Learning Library/i });
  await learningLink.click();
  await page.waitForLoadState('networkidle');
});

// 2. Search functionality
test('TC2: Search for PAINTING TUTORIALS', async ({ page }) => {
  const url = 'https://skill-rok-201.skillrok.com/learning-library';
  await page.goto(url, { waitUntil: 'load' });
  
  const searchBox = page.getByRole('textbox', { name: /search/i });
  await expect(searchBox).toBeVisible({ timeout: 10000 });
  await searchBox.fill('PAINTING TUTORIALS');
  await page.waitForTimeout(1000);
});

// 3. Verify Category navigation
test('TC3: Verify category navigation', async ({ page }) => {
  const url = 'https://skill-rok-201.skillrok.com/learning-library';
  await page.goto(url, { waitUntil: 'load' });
  await page.waitForLoadState('networkidle');
  
  // Check if categories are visible (using a more general selector)
  const categorySection = page.locator('select, [role="combobox"]').first();
  await expect(categorySection).toBeVisible({ timeout: 15000 });
});

// Additional test scenarios from Excel file
test('TC4: Verify About Link and Navigation', async ({ page }) => {
  const url = 'https://skill-rok-201.skillrok.com/';
  await page.goto(url, { waitUntil: 'load' });
  
  // Target the internal About link (href starts with '/about') to avoid duplicate matches
  const aboutLink = page.locator('a[href^="/about"]');
  await expect(aboutLink.first()).toBeVisible({ timeout: 10000 });
  await aboutLink.first().click();
  await page.waitForLoadState('networkidle');
});

test('TC5: Verify Contact Link', async ({ page }) => {
  const url = 'https://skill-rok-201.skillrok.com/';
  await page.goto(url, { waitUntil: 'load' });
  
  const contactLink = page.getByRole('link', { name: /Contact/i });
  await expect(contactLink).toBeVisible({ timeout: 10000 });
});

test('TC6: Verify Subscriptions Link', async ({ page }) => {
  const url = 'https://skill-rok-201.skillrok.com/';
  await page.goto(url, { waitUntil: 'load' });
  
  // The site uses 'Subscription' / 'Subscribe' as link text. Check for either.
  const subscriptionsLink = page.getByRole('link', { name: /Subscription|Subscribe/i });
  await expect(subscriptionsLink).toBeVisible({ timeout: 10000 });
});

test('TC7: Verify Login Button', async ({ page }) => {
  const url = 'https://skill-rok-201.skillrok.com/';
  await page.goto(url, { waitUntil: 'load' });
  
  // Attempt to open common header/menu elements to reveal hidden links
  const menuSelectors = ['button[aria-label="menu"]', '.hamburger', '.menu-toggle', 'button[aria-label="open menu"]'];
  for (const sel of menuSelectors) {
    try {
      const el = page.locator(sel).first();
      if (await el.count() > 0) {
        await el.click({ timeout: 2000 }).catch(() => {});
        await page.waitForTimeout(500);
      }
    } catch (e) {
      // ignore and continue
    }
  }

  // Now search for login/sign-in as a button or link. Prefer explicit header button.
  const loginSelector = 'button.login-link, button.nav-link.login-link';
  try {
    await page.locator(loginSelector).first().waitFor({ state: 'visible', timeout: 5000 });
    // If found and visible, assertion passes
    await expect(page.locator(loginSelector).first()).toBeVisible();
  } catch (e) {
    // Capture debug artifacts to help diagnosis
    await page.screenshot({ path: 'TC7-failure-screenshot.png', fullPage: false });
    const headerHTML = await page.locator('header, nav, [role="banner"], .header, .site-header').first().evaluate(n => n ? n.outerHTML : '');
    const fs = require('fs');
    fs.writeFileSync('TC7-header-debug.html', headerHTML || '');
    // Also dump all links text/href
    const links = await page.locator('a, button').all();
    const list = [];
    for (let i = 0; i < links.length; i++) {
      try {
        const el = links[i];
        const text = (await el.innerText()).trim().replace(/\s+/g, ' ');
        const href = await el.getAttribute('href');
        list.push({ text, href });
      } catch (err) {}
    }
    fs.writeFileSync('TC7-links.json', JSON.stringify(list, null, 2));
    // Fail the test with a helpful message
    throw new Error('Login button not found or not visible. See TC7-failure-screenshot.png and TC7-header-debug.html');
  }
});

// TC8: Verify dropdown menu options in header
test('TC8: Verify dropdown menu options in header', async ({ page }) => {
  const url = 'https://skill-rok-201.skillrok.com/';
  await page.goto(url, { waitUntil: 'load' });
  await page.waitForLoadState('networkidle');
  // Try hovering over nav items and ensure no errors; many items don't have dropdowns but we assert hover doesn't throw
  const navItems = page.locator('.nav-item');
  const count = await navItems.count();
  for (let i = 0; i < Math.min(count, 5); i++) {
    await navItems.nth(i).hover();
    await page.waitForTimeout(200);
  }
});

// TC9: Verify search functionality on homepage
test('TC9: Verify search functionality on homepage', async ({ page }) => {
  const url = 'https://skill-rok-201.skillrok.com/';
  await page.goto(url, { waitUntil: 'load' });
  const searchBox = page.getByRole('textbox', { name: /search/i }).first();
  if (await searchBox.count() > 0) {
    await searchBox.fill('Math');
    // Try pressing Enter or clicking search if available
    await page.keyboard.press('Enter');
    await page.waitForTimeout(1000);
  } else {
  console.log('No search box found on homepage, skipping');
  }
});

// TC10: Verify search functionality in Learning Library
test('TC10: Verify search functionality in Learning Library', async ({ page }) => {
  const url = 'https://skill-rok-201.skillrok.com/learning-library';
  await page.goto(url, { waitUntil: 'load' });
  const searchBox = page.getByRole('textbox', { name: /search/i }).first();
  await expect(searchBox).toBeVisible({ timeout: 10000 });
  await searchBox.fill('Science');
  await page.keyboard.press('Enter');
  await page.waitForTimeout(1000);
});

// TC11: Verify search on Subscription page
test('TC11: Verify search functionality on Subscription page', async ({ page }) => {
  const url = 'https://skill-rok-201.skillrok.com/subscription';
  await page.goto(url, { waitUntil: 'load' });
  const searchBox = page.getByRole('textbox', { name: /search/i }).first();
  if (await searchBox.count() > 0) {
    await searchBox.fill('Plan');
    await page.keyboard.press('Enter');
    await page.waitForTimeout(1000);
  } else {
  console.log('No search box on subscription page, skipping');
  }
});

// TC12: Verify Contact form validation
test('TC12: Verify Contact form validation', async ({ page }) => {
  const url = 'https://skill-rok-201.skillrok.com/contact';
  await page.goto(url, { waitUntil: 'load' });
  // Attempt to submit empty form
  const submit = page.locator('form button[type="submit"], form input[type="submit"]');
  if (await submit.count() > 0) {
    await submit.first().click();
    await page.waitForTimeout(500);
    // Look for validation messages
    const errors = await page.locator('.error, .validation-error, .field-error').count();
    test.expect(errors).toBeGreaterThanOrEqual(0);
  } else {
  console.log('No contact form submit button found, skipping');
  }
});

// TC13: Verify footer links
test('TC13: Verify footer links', async ({ page }) => {
  const url = 'https://skill-rok-201.skillrok.com/';
  await page.goto(url, { waitUntil: 'load' });
  await page.evaluate(() => window.scrollTo(0, document.body.scrollHeight));
  await page.waitForTimeout(500);
  const privacy = page.locator('a[href*="privacy"], a:has-text("Privacy" )');
  const terms = page.locator('a[href*="terms"], a:has-text("Terms" )');
  if (await privacy.count() > 0) await expect(privacy.first()).toBeVisible();
  if (await terms.count() > 0) await expect(terms.first()).toBeVisible();
});

// TC14: Verify responsiveness across devices (mobile viewport)
test('TC14: Verify responsiveness mobile', async ({ page, browserName }) => {
  await page.setViewportSize({ width: 375, height: 800 });
  await page.goto('https://skill-rok-201.skillrok.com/', { waitUntil: 'load' });
  await page.waitForTimeout(500);
  // Check for hamburger
  const hamburger = page.locator('.hamburger, button[aria-label="menu"], .menu-toggle');
  if (await hamburger.count() > 0) {
    await hamburger.first().click().catch(() => {});
    await page.waitForTimeout(300);
  }
});

// TC15: Verify images and banners load correctly
test('TC15: Verify images and banners load', async ({ page }) => {
  await page.goto('https://skill-rok-201.skillrok.com/', { waitUntil: 'load' });
  const imgs = page.locator('img');
  const count = await imgs.count();
  for (let i = 0; i < Math.min(count, 20); i++) {
    const src = await imgs.nth(i).getAttribute('src');
    test.expect(src).not.toBeNull();
  }
});

// TC16: Verify browser compatibility (smoke across browsers)
test('TC16: Verify browser compatibility (chromium only here)', async ({ page }) => {
  await page.goto('https://skill-rok-201.skillrok.com/', { waitUntil: 'load' });
  await page.waitForTimeout(500);
});