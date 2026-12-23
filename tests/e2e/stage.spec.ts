import { expect, test, type Page } from '@playwright/test';

const go = async (page: Page, id: string) => {
  await page.evaluate((hash) => {
    location.hash = '';
    location.hash = hash;
  }, id);
  await expect(page.locator(`#${id}`)).toHaveClass(/settled/, { timeout: 30_000 });
};

test.describe('with motion', () => {
  test.slow();

  test('the chess board asks for a move and answers one', async ({ page }) => {
    await page.goto('/');
    await go(page, 'work');
    const choices = page.locator('[data-picks="chess"] button');
    await expect(choices).toHaveCount(3);
    await expect(page.locator('#work')).not.toContainText(/first choice|second|third/i);

    await choices.nth(2).click();
    await expect(choices.nth(2)).toHaveAttribute('aria-pressed', 'true');
    await expect(page.locator('#chess-answer')).toContainText('Develops a minor piece');
  });

  test('clicking the board plays a highlighted piece or points at the choices', async ({
    page,
  }) => {
    await page.goto('/');
    await go(page, 'work');
    const board = page.locator('#board');
    const size = (await board.boundingBox())!.width / 8;

    await board.click({ position: { x: size * 4.5, y: size * 2.5 } });
    await expect(page.locator('[data-picks="chess"]')).toHaveClass(/look/);

    await board.click({ position: { x: size * 1.5, y: size * 7.5 } });
    await expect(page.locator('[data-picks="chess"] [data-id="Nc3"]')).toHaveAttribute(
      'aria-pressed',
      'true',
    );
  });

  test('the valley judges the buttons and a click on the land', async ({ page }) => {
    await page.goto('/');
    await go(page, 'valley');
    await page.locator('[data-picks="valley"] [data-id="floor"]').click();
    await expect(page.locator('#valley-answer')).toContainText('Accepted');
    await page.locator('[data-picks="valley"] [data-id="ravine"]').click();
    await expect(page.locator('#valley-answer')).toContainText('Rejected');

    await page.locator('#land').click();
    await expect(page.locator('[data-picks="valley"] [aria-pressed="true"]')).toHaveCount(0);
  });

  test('the router moves the questions when a wrong answer costs more', async ({ page }) => {
    await page.goto('/');
    await go(page, 'router');
    await page.locator('[data-picks="route"] [data-id="ten"]').click();
    await expect(page.locator('#route-answer')).toContainText('68.2% right for $144');
    await expect(page.locator('#route-names')).toContainText('GPT-5');
    await page.locator('[data-picks="route"] [data-id="cent"]').click();
    await expect(page.locator('#route-answer')).toContainText('49.3% right for $4');
    await expect(page.locator('#route-names')).not.toContainText('GPT-5');
  });

  test('any judgment can be looked up', async ({ page }) => {
    await page.goto('/');
    await go(page, 'legal');
    await page.locator('[data-picks="legal"] [data-id="2011_I_16"]').click();
    await expect(page.locator('#legal-answer')).toContainText('Prevention of Corruption Act');

    // Dowry deaths: not one of the three choices, so it has to be found on the graph.
    await page.locator('#legal circle[data-id="2012_S_270"]').click({ force: true });
    await expect(page.locator('#legal-answer')).toContainText('Sections 498A and 304B');
    await expect(page.locator('#legal svg .hot.judgment')).toHaveCount(3);
    await expect(page.locator('[data-picks="legal"] [aria-pressed="true"]')).toHaveCount(0);
  });

  test('nothing from the stage covers what comes after it', async ({ page }) => {
    await page.goto('/');
    await go(page, 'legal');
    const heading = page.locator('#experience-title');
    // Walk the heading up the screen: it has to be on top wherever it is.
    for (const share of [0.85, 0.5, 0.15]) {
      await heading.evaluate((el, at) => {
        const top = el.getBoundingClientRect().top + scrollY;
        scrollTo(0, top - innerHeight * at);
      }, share);
      await page.waitForTimeout(400);
      const onTop = await heading.evaluate((el) => {
        const box = el.getBoundingClientRect();
        return document.elementFromPoint(box.left + 20, box.top + 12) === el;
      });
      expect(onTop, `Experience is covered at ${share} of the screen`).toBe(true);
    }
  });

  test('tabbing into a later screen brings it into place', async ({ page }) => {
    await page.goto('/');
    await expect(page.locator('#top')).toHaveClass(/settled/, { timeout: 30_000 });
    await page.locator('[data-picks="valley"] button').first().focus();
    await expect(page.locator('#valley')).toHaveClass(/settled/, { timeout: 30_000 });
  });
});

test.describe('reduced motion', () => {
  test.use({ contextOptions: { reducedMotion: 'reduce' } });

  test('gets every screen as a still page that still works', async ({ page }) => {
    await page.goto('/');
    await expect(page.locator('html')).not.toHaveClass(/live/);
    await expect(page.locator('#board')).toBeVisible();
    await expect(page.locator('#chess-answer')).toContainText('Strengthens control');

    await page.locator('[data-picks="valley"] [data-id="hill"]').click();
    await expect(page.locator('#valley-answer')).toContainText('Rejected');

    await page.locator('[data-picks="route"] [data-id="dollar"]').click();
    await expect(page.locator('#route-answer')).toContainText('65.8% right for $101');
    await expect(page.locator('#route-names')).toContainText('GPT-5');
    await page.locator('[data-picks="legal"] [data-id="2011_S_308"]').click();
    await expect(page.locator('#legal-answer')).toContainText('Land Acquisition Act');
  });
});

test.describe('without JavaScript', () => {
  test.use({ javaScriptEnabled: false });

  test('everything can be read', async ({ page }) => {
    await page.goto('/');
    for (const id of ['work', 'valley', 'router', 'legal', 'experience', 'about', 'contact'])
      await expect(page.locator(`#${id}`)).toBeVisible();
    await expect(page.locator('#board')).toBeVisible();
  });
});
