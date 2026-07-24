import { chromium } from 'playwright-core';
import { mkdir } from 'node:fs/promises';

const baseUrl = process.env.APP_URL ?? 'http://127.0.0.1:5173';
const executablePath = process.env.BROWSER_PATH ?? 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe';
const browser = await chromium.launch({ executablePath, headless: true });
const page = await browser.newPage({ viewport: { width: 1440, height: 1000 } });
const runtimeErrors = [];

page.on('pageerror', (error) => runtimeErrors.push(`pageerror: ${error.message}`));
page.on('console', (message) => {
  if (message.type() === 'error') runtimeErrors.push(`console: ${message.text()}`);
});

try {
  await page.goto(baseUrl, { waitUntil: 'networkidle' });
  await page.evaluate(() => localStorage.clear());
  await page.reload({ waitUntil: 'networkidle' });

  await page.getByRole('heading', { name: 'Step inside the show before you buy' }).waitFor();
  await page.getByText('Electric Aurora', { exact: true }).waitFor();
  await page.getByText('Midnight Coast', { exact: true }).waitFor();

  const search = page.getByPlaceholder('Search artists, events, genres...');
  await search.fill('Kairo');
  await page.getByText('Afterhours', { exact: true }).waitFor();
  if (await page.getByText('Electric Aurora', { exact: true }).isVisible()) {
    throw new Error('Search did not filter unrelated events.');
  }
  await search.fill('');

  await page.getByRole('button', { name: 'Electronic', exact: true }).click();
  await page.getByText('Electric Aurora', { exact: true }).waitFor();
  await page.getByRole('button', { name: 'All' }).click();

  await page.getByRole('button', { name: 'Get Started' }).click();
  await page.getByRole('heading', { name: 'Create account' }).waitFor();
  await page.getByPlaceholder('you@example.com').fill('demo@neonpulse.local');
  await page.getByPlaceholder('••••••••').fill('Demo123!');
  await page.getByRole('button', { name: 'Create Account' }).click();

  await page.getByRole('heading', { name: 'Favorite Genres' }).waitFor();
  await page.getByRole('button', { name: 'Electronic', exact: true }).click();
  await page.getByRole('button', { name: 'Next' }).click();
  await page.getByRole('heading', { name: 'Budget Range' }).waitFor();
  await page.getByRole('button', { name: 'Next' }).click();
  await page.getByRole('heading', { name: 'Your City' }).waitFor();
  await page.getByRole('button', { name: 'Enter Platform' }).click();
  await page.getByText('demo@neonpulse.local', { exact: true }).waitFor();

  await page.getByRole('button', { name: /Electric Aurora/ }).click();
  await page.getByRole('button', { name: 'Wayfinding' }).waitFor();
  await page.getByRole('button', { name: 'Wayfinding' }).click();
  await page.getByRole('heading', { name: 'Find Your Way' }).waitFor();
  await page.getByRole('button', { name: /Pulse Kitchen/ }).click();
  await page.getByRole('heading', { name: 'Pulse Kitchen' }).waitFor();
  await page.getByRole('button').filter({ has: page.locator('svg.lucide-plus') }).first().click();
  await page.getByRole('button', { name: /Place Order/ }).click();
  await page.getByRole('heading', { name: 'Order Placed!' }).waitFor();

  await mkdir('artifacts', { recursive: true });
  await page.screenshot({ path: 'artifacts/runtime-smoke.png', fullPage: true });

  const actionableErrors = runtimeErrors.filter((message) =>
    !message.includes('favicon.ico') &&
    !message.includes('WebGL') &&
    !message.includes('THREE.WebGLRenderer')
  );
  if (actionableErrors.length) {
    throw new Error(`Runtime errors detected:\n${actionableErrors.join('\n')}`);
  }

  console.log('Runtime smoke test passed: catalog, search, filters, signup, onboarding, 3D venue, wayfinding, and food order.');
} finally {
  await browser.close();
}
