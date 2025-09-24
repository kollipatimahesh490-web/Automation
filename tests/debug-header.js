const { chromium } = require('playwright');
const fs = require('fs');

(async () => {
  const browser = await chromium.launch({ headless: true });
  const page = await browser.newPage({ viewport: { width: 1280, height: 800 } });
  const url = 'https://skill-rok-201.skillrok.com/';
  console.log('Opening', url);
  await page.goto(url, { waitUntil: 'load' });
  await page.waitForLoadState('networkidle');

  // Capture header/nav outerHTML if present
  const headerHandles = await page.$$('header, nav, [role="banner"], .header, .site-header');
  if (headerHandles.length === 0) {
    console.log('No header element found by common selectors. Dumping body snippet...');
    const bodyHTML = await page.locator('body').innerHTML();
    fs.writeFileSync('debug-body-snippet.html', bodyHTML.slice(0, 20000));
    console.log('Wrote debug-body-snippet.html (first 20k chars)');
  } else {
    for (let i = 0; i < headerHandles.length; i++) {
      const outer = await headerHandles[i].evaluate(node => node.outerHTML);
      fs.writeFileSync(`debug-header-${i}.html`, outer);
      console.log(`Wrote debug-header-${i}.html`);
    }
  }

  // List links/buttons in header area
  const headerScope = headerHandles.length > 0 ? headerHandles[0] : page;
  const links = await headerScope.$$('a, button');
  console.log('\nLinks and buttons in header area:');
  for (let i = 0; i < links.length; i++) {
    try {
      const el = links[i];
      const text = (await el.innerText()).trim().replace(/\s+/g, ' ');
      const href = await el.getAttribute('href');
      const role = await el.getAttribute('role');
      console.log(` - [${i}] text='${text}' href='${href}' role='${role}'`);
    } catch (e) {
      // ignore
    }
  }

  // Take a screenshot of the header area
  const headerBox = await page.locator('header, nav, [role="banner"], .header, .site-header').first().boundingBox().catch(() => null);
  if (headerBox) {
    await page.screenshot({ path: 'header-screenshot.png', clip: headerBox });
    console.log('Saved header-screenshot.png');
  } else {
    await page.screenshot({ path: 'page-screenshot.png', fullPage: true });
    console.log('Saved full page screenshot as page-screenshot.png');
  }

  await browser.close();
})();