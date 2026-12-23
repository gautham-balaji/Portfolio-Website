import { expect, test } from '@playwright/test';
import { PROJECTS } from '../../src/data/projects';

for (const [i, project] of PROJECTS.entries()) {
  test(`${project.name} has a case study that leads to the next one`, async ({ page }) => {
    await page.goto(`/projects/${project.slug}`);
    await expect(page.locator('main h1')).toHaveText(project.headline);
    const next = PROJECTS[(i + 1) % PROJECTS.length]!;
    await expect(page.locator('.after a').first()).toHaveAttribute(
      'href',
      `/projects/${next.slug}`,
    );
    const wide = await page.evaluate(
      () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
    );
    expect(wide).toBeLessThanOrEqual(0);
  });
}

test('the homepage links to every case study', async ({ page }) => {
  await page.goto('/');
  for (const { slug } of PROJECTS)
    await expect(page.locator(`main a[href="/projects/${slug}"]`).first()).toBeAttached();
});

test('old VERA links land on the work section', async ({ page }) => {
  await page.goto('/projects/vera');
  await expect(page).toHaveURL(/\/#work$/);
});

test('the dam pictures can be compared from the keyboard', async ({ page }) => {
  await page.goto('/projects/geocounterfactual');
  const slider = page.getByRole('slider');
  await slider.focus();
  await page.keyboard.press('End');
  await expect(page.locator('.compare')).toHaveAttribute('style', /--at:\s*100%/);
});

test('an unknown address offers a way back', async ({ page }) => {
  await page.goto('/nowhere');
  await expect(page.locator('main a[href="/"]')).toBeVisible();
});
