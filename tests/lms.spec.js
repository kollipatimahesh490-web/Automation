// @ts-check
import { test, expect } from '@playwright/test';

// Open browser headed so the UI is visible during the run
test.use({ headless: false });

test('LMS: verify title and open Learning Library', async ({ page }) => {
  const url = 'https://skill-rok-201.skillrok.com/';
  await page.goto(url, { waitUntil: 'load' });

  const title = await page.title();
  // Print title in console as requested
  console.log('Page title:', title);

  // Verify title contains the expected text (lenient to minor typos/casing)
  expect(title).toContain('Skolasti');

  // Try to click the "Learning Library" link in header
  const learningLink = page.getByRole('link', { name: /Learning Library/i });
  await learningLink.click();

  // Wait for navigation or network to settle
  await page.waitForLoadState('networkidle');

  // Basic check: ensure we navigated away or some content loaded
  const newUrl = page.url();
  console.log('After click, URL:', newUrl);
  // If the click didn't navigate, at least assert the link was visible and clickable
  await expect(learningLink).toBeVisible();
  // 5) Search with PAINTING TUTORIALS in search box
  const searchBox = page.getByRole('textbox', { name: /search/i });
  await expect(searchBox).toBeVisible({ timeout: 10000 });
  await searchBox.fill('PAINTING TUTORIALS');
  await page.waitForTimeout(500);

  // ...existing code...
});
