const { chromium } = require('playwright');

(async () => {
  const browser = await chromium.launch({ headless: true });
  const page = await browser.newPage();
  const urls = [
    'https://skill-rok-201.skillrok.com/',
    'https://skill-rok-201.skillrok.com/learning-library'
  ];

  for (const url of urls) {
    console.log('\n--- URL:', url, '---');
    await page.goto(url, { waitUntil: 'load' });
    await page.waitForLoadState('networkidle');

    // Get all link texts (role=link)
    const links = await page.locator('a').all();
    const texts = [];
    for (let i = 0; i < links.length; i++) {
      try {
        const el = links[i];
        const text = (await el.innerText()).trim();
        const href = await el.getAttribute('href');
        if (text) texts.push(`${text} -> ${href}`);
      } catch (e) {
        // ignore
      }
    }

    console.log('Links found (text -> href):');
    texts.forEach(t => console.log(' -', t));

    // Also list elements with role=button or role=link via aria
    const roleLinks = await page.locator('[role="link"], [role="button"]').allTextContents();
    console.log('\nRole-based link/button texts:');
    roleLinks.forEach(t => console.log(' -', t));
  }

  await browser.close();
})();