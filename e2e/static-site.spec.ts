import { expect, test, type Page } from '@playwright/test';

function trackRuntimeErrors(page: Page) {
  const errors: string[] = [];
  page.on('pageerror', (err) => errors.push(`pageerror: ${err.message}`));
  page.on('console', (msg) => {
    if (msg.type() === 'error') {
      errors.push(`console.error: ${msg.text()}`);
    }
  });
  page.on('response', (res) => {
    if (res.status() >= 400 && !res.url().includes('favicon.ico')) {
      errors.push(`HTTP ${res.status()}: ${res.url()}`);
    }
  });
  return errors;
}

test.describe('Static export under /learn-orangeagent/', () => {
  test('root redirects to /zh/ and serves favicon and brand logo', async ({ page }) => {
    const errors = trackRuntimeErrors(page);

    await page.goto('/learn-orangeagent/');
    await page.waitForURL('**/learn-orangeagent/zh/');

    await expect(page.locator('header')).toContainText('Learn OrangeAgent');
    const iconHref = await page.locator('link[rel="icon"]').first().getAttribute('href');
    expect(iconHref).toContain('/learn-orangeagent/icon.svg');

    expect(errors).toEqual([]);
  });

  test('lesson navigation and execution simulator stepper work on desktop', async ({ page }) => {
    const errors = trackRuntimeErrors(page);
    await page.setViewportSize({ width: 1280, height: 800 });

    await page.goto('/learn-orangeagent/zh/lessons/s01/');
    await expect(page.getByText('Step 1 /')).toBeVisible();

    await page.getByRole('button', { name: 'Next step' }).click();
    await expect(page.getByText('Step 2 /')).toBeVisible();

    await page.locator('aside a[href*="/zh/lessons/s02/"]').click();
    await page.waitForURL('**/learn-orangeagent/zh/lessons/s02/');
    await expect(page.locator('main')).toContainText('Tool Use');

    expect(errors).toEqual([]);
  });

  test('compare page loads snapshot JSON files under basePath and renders diff', async ({ page }) => {
    const errors = trackRuntimeErrors(page);
    const snapshotResponses: Array<{ url: string; status: number }> = [];

    page.on('response', (res) => {
      if (res.url().includes('/data/snapshots/')) {
        snapshotResponses.push({ url: res.url(), status: res.status() });
      }
    });

    await page.goto('/learn-orangeagent/zh/compare/');

    await expect
      .poll(() => snapshotResponses.filter((r) => r.status === 200).length)
      .toBeGreaterThanOrEqual(2);

    expect(snapshotResponses.some((r) => r.url.includes('/learn-orangeagent/data/snapshots/s01.json') && r.status === 200)).toBe(true);
    expect(snapshotResponses.some((r) => r.url.includes('/learn-orangeagent/data/snapshots/s02.json') && r.status === 200)).toBe(true);

    await expect(page.locator('main')).not.toContainText('快照加载失败');
    expect(errors).toEqual([]);
  });

  test('theme toggle updates dark class on <html> and persists across reload', async ({ page }) => {
    const errors = trackRuntimeErrors(page);

    await page.goto('/learn-orangeagent/zh/');
    const toggleBtn = page.getByRole('button', { name: '切换明暗主题' });

    const beforeDark = await page.evaluate(() => document.documentElement.classList.contains('dark'));
    await toggleBtn.click();

    await expect
      .poll(() => page.evaluate(() => document.documentElement.classList.contains('dark')))
      .toBe(!beforeDark);

    await page.reload();
    const afterReloadDark = await page.evaluate(() => document.documentElement.classList.contains('dark'));
    expect(afterReloadDark).toBe(!beforeDark);

    expect(errors).toEqual([]);
  });

  test('mobile nav menu and lesson sidebar drawer open cleanly on 390x844', async ({ page }) => {
    const errors = trackRuntimeErrors(page);
    await page.setViewportSize({ width: 390, height: 844 });

    await page.goto('/learn-orangeagent/zh/');
    await page.getByRole('button', { name: 'Toggle navigation menu' }).click();
    await expect(page.locator('header a[href="/learn-orangeagent/zh/timeline/"]').last()).toBeVisible();

    await page.goto('/learn-orangeagent/zh/lessons/s01/');
    const drawerToggle = page.getByRole('button', { name: /课程目录（s01 \/ 13 课）/ });
    await drawerToggle.click();
    await expect(page.locator('a[href*="/zh/lessons/s02/"]').first()).toBeVisible();

    expect(errors).toEqual([]);
  });

  test('language switcher navigates between /zh/ and /en/ and /en/ pages render cleanly', async ({ page }) => {
    const errors = trackRuntimeErrors(page);
    await page.setViewportSize({ width: 1280, height: 800 });

    await page.goto('/learn-orangeagent/zh/');
    await page.getByRole('link', { name: 'EN', exact: true }).click();
    await page.waitForURL('**/learn-orangeagent/en/');
    await expect(page.locator('main')).toContainText('Every Coding Agent Beats to a Single Loop');

    await page.goto('/learn-orangeagent/en/lessons/s01/');
    await expect(page.locator('main')).toContainText('Key Insight:');

    await page.goto('/learn-orangeagent/en/compare/');
    await expect(page.locator('main')).toContainText('Commit Diff Comparator');

    await page.goto('/learn-orangeagent/en/eval/');
    await expect(page.locator('main')).toContainText('Measured Before / After KPIs');
    await page.getByRole('link', { name: '中文', exact: true }).click();
    await page.waitForURL('**/learn-orangeagent/zh/eval/');

    expect(errors).toEqual([]);
  });

  test('evolution module overview, detail tabs, compare ?file= deep-link, and lesson backlink work', async ({ page }) => {
    const errors = trackRuntimeErrors(page);
    await page.setViewportSize({ width: 1280, height: 800 });

    await page.goto('/learn-orangeagent/zh/evolution/');
    await expect(page.locator('main')).toContainText('Agent Harness 演进模块');
    await page.locator('a[href*="/zh/evolution/e03/"]').first().click();
    await page.waitForURL('**/learn-orangeagent/zh/evolution/e03/');

    await expect(page.getByText('Step 1 /')).toBeVisible();
    await page.getByRole('button', { name: 'Next step' }).click();
    await expect(page.getByText('Step 2 /')).toBeVisible();

    await page.getByRole('button', { name: /Source/ }).click();
    await expect(page.locator('main')).toContainText('compaction.rs');

    await page.getByRole('button', { name: /Verification/ }).click();
    await expect(page.locator('main')).toContainText('100.0%');

    await page.locator('main a[href*="/zh/compare/"]').first().click();
    await page.waitForURL('**/learn-orangeagent/zh/compare/**');
    expect(page.url()).toContain('from=s08');
    expect(page.url()).toContain('to=s18');
    await expect(page.locator('main')).not.toContainText('快照加载失败');
    await expect(page.locator('main')).toContainText('crates/orangeagent-context/src/compaction.rs');

    await page.goto('/learn-orangeagent/en/evolution/e03/');
    await expect(page.locator('main')).toContainText('Prompt Cache & Context Compaction');

    await page.goto('/learn-orangeagent/zh/lessons/s07/');
    await expect(page.locator('main')).toContainText('该模块的后续生产演进');
    await expect(page.locator('main a[href*="/zh/evolution/e03/"]')).toBeVisible();

    expect(errors).toEqual([]);
  });
});
