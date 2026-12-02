import { readFile } from 'node:fs/promises';
import { expect, test } from '@playwright/test';

test('the correction receipt ties both page revisions to the same source commit', async ({ page }, info) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('/local-demo.html');
  const receipt = page.getByRole('region', { name: 'Payments runbook correction receipt' });
  await expect(receipt).toHaveCount(0);
  await page.getByRole('button', { name: 'Apply route correction' }).click();
  await expect(receipt).toContainText('Before · Page version 1');
  await expect(receipt).toContainText('POST /v1/charge · Contradicted');
  await expect(receipt).toContainText('After · Page version 2');
  await expect(receipt).toContainText('POST /v2/payments · Verified');
  const sha = '44c8112e1bc0f3be63fe45fbcb70bfaf6bfb03a5';
  await expect(receipt.getByRole('link', { name: sha })).toHaveAttribute('href',
    `https://github.com/himanshu748/payments-api-demo/commit/${sha}`);
  await expect(receipt.getByRole('link', { name: /declared route/ })).toHaveAttribute('href',
    `https://github.com/himanshu748/payments-api-demo/blob/${sha}/src/routes.ts#L88`);
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
  await receipt.screenshot({ path: process.env.FEATURE_SCREENSHOTS
    ? `${process.env.FEATURE_SCREENSHOTS}/the-page-is-lying-correction-receipt.png`
    : info.outputPath('correction-receipt.png') });
  await page.getByRole('button', { name: 'Restore original runbook' }).click();
  await expect(receipt).toHaveCount(0);
});

for (const width of [1280, 390]) {
  test(`one public commit groups multiple affected runbooks at ${width}px`, async ({ page }, info) => {
    await page.setViewportSize({ width, height: 880 });
    await page.goto('/local-demo.html');
    const replay = page.getByRole('region', { name: 'One commit, multiple runbooks' });
    await replay.getByRole('button', { name: 'Compare runbooks' }).click();
    await expect(replay).toContainText('2 of 3 runbooks need review.');
    await expect(replay.getByRole('heading', { name: 'GET /favicon.ico' })).toBeVisible();
    await expect(replay).toContainText('Browser smoke test');
    await expect(replay).toContainText('Edge cache runbook');
    await expect(replay).toContainText('Unchanged: Homepage availability check.');
    await expect(replay.getByRole('link', { name: 'src/app.ts:133' })).toHaveAttribute('href',
      'https://github.com/typicode/json-server/blob/959edc8059279a19cb9bf19ce53e85af9f81e47f/src/app.ts#L133');
    const link = replay.getByRole('link', {name: 'Download the review packet'});
    expect(await link.getAttribute('download')).toBe('runbook-review-packet.json');
    const downloadPromise = page.waitForEvent('download');
    await link.click();
    const download = await downloadPromise;
    const path = await download.path();
    const packet = JSON.parse(await readFile(path, 'utf8'));
    expect(packet.parent).toBe('9efcee25097f56e41516526cbc6d382caaded089');
    expect(packet.head).toBe('959edc8059279a19cb9bf19ce53e85af9f81e47f');
    expect(packet.changed).toHaveLength(1);
    expect(packet.changed[0].review.map((item: {title: string}) => item.title)).toEqual(['Browser smoke test', 'Edge cache runbook']);
    expect(packet.changed[0].evidence).toContain('/src/app.ts#L133');
    expect(packet.unchanged).toEqual(['Homepage availability check']);
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
    await replay.screenshot({ path: process.env.FEATURE_SCREENSHOTS
      ? `${process.env.FEATURE_SCREENSHOTS}/page-review-packet-${width}.png`
      : info.outputPath('drift.png') });
  });
}

test('the local demo checks the bundled code and changes only the corrected route', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('/local-demo.html');
  const resources = page.getByRole('navigation', { name: 'Forge demo resources' });
  await expect(resources.getByRole('link', { name: 'Set up in Confluence' })).toHaveAttribute('href',
    'https://github.com/himanshu748/the-page-is-lying/blob/main/docs/setup.md#judge-setup');
  await expect(resources.getByRole('link', { name: 'Watch the Forge and Rovo demo' })).toHaveAttribute('href',
    'https://www.youtube.com/watch?v=GAsxA1YAr-4');
  const counts = page.getByRole('list', { name: 'Claims by status' });
  const route = page.getByRole('listitem').filter({ has: page.getByRole('heading', { name: 'POST /v1/charge' }) });
  await expect(counts.getByRole('listitem')).toHaveText(['2 Verified', '3 Contradicted', '1 No evidence']);
  await expect(route).toContainText('src/routes.ts:88');
  await expect(route).toContainText("router.post('/v2/payments', createPayment);");

  await page.getByRole('button', { name: 'Apply route correction' }).click();
  await expect(counts.getByRole('listitem')).toHaveText(['3 Verified', '2 Contradicted', '1 No evidence']);
  const corrected = page.getByRole('listitem').filter({ has: page.getByRole('heading', { name: 'POST /v2/payments' }) });
  await expect(corrected).toContainText('Verified');
  await expect(corrected).toContainText('src/routes.ts:88');

  await page.getByRole('button', { name: 'Restore original runbook' }).click();
  await expect(route).toContainText('Contradicted');
  expect(await page.locator('.local-demo').evaluate((el) => el.scrollWidth <= el.clientWidth)).toBe(true);
});

test('the local demo distinguishes a frontend fallback from a declared API route', async ({ page }) => {
  await page.goto('/local-demo.html');
  await page.getByLabel('Runbook example').selectOption('catch-all');
  const results = page.getByRole('listitem');
  const removed = results.filter({ has: page.getByRole('heading', { name: 'GET /v1/refunds/123' }) });
  const declared = results.filter({ has: page.getByRole('heading', { name: 'GET /v2/refunds/{id}' }) });
  await expect(removed).toContainText('No evidence');
  await expect(removed).toContainText('a catch-all route matches the path');
  await expect(removed).toContainText('server.js:5');
  await expect(removed.getByRole('link', { name: 'server.js:5' })).toHaveAttribute('href',
    'https://github.com/himanshu748/the-page-is-lying/blob/49f12f23d6455f6243fac5980db1f034cf502eea/demo/fixtures/catch-all/server.js#L5');
  await expect(declared).toContainText('Verified');
  await expect(declared).toContainText('server.js:4');
});

test('a judge can submit an independent claim and follow its citation', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('/local-demo.html');
  const check = page.getByRole('region', { name: 'Check your own claim' });
  const claim = check.getByLabel('Claim from a runbook');
  const submit = check.getByRole('button', { name: 'Check claim' });
  await expect(submit).toBeDisabled();
  await claim.fill('GET /health');
  await claim.press('Enter');
  await expect(check.getByRole('listitem')).toContainText('Verified');
  await expect(check.getByRole('link', { name: 'src/routes.ts:84' })).toHaveAttribute('href',
    'https://github.com/himanshu748/payments-api-demo/blob/44c8112e1bc0f3be63fe45fbcb70bfaf6bfb03a5/src/routes.ts#L84');

  await claim.fill('POST /v1/charge');
  await expect(check.getByRole('listitem')).toHaveCount(0);
  await expect(check.getByRole('link', { name: 'src/routes.ts:84' })).toHaveCount(0);
  await submit.click();
  await expect(check.getByRole('listitem')).toContainText('Contradicted');
  await expect(check.getByRole('link', { name: 'src/routes.ts:88' })).toBeVisible();

  await claim.fill('Can you tell me a story?');
  await submit.click();
  await expect(check).toContainText('No checkable claim found.');
  await expect(check.getByRole('listitem')).toHaveCount(0);
});

test('switching examples clears the prior result without discarding the claim', async ({ page }) => {
  await page.goto('/local-demo.html');
  const check = page.getByRole('region', { name: 'Check your own claim' });
  const claim = check.getByLabel('Claim from a runbook');
  await claim.fill('GET /health');
  await claim.press('Enter');
  await expect(check.getByRole('link', { name: 'src/routes.ts:84' })).toBeVisible();
  await page.getByLabel('Runbook example').selectOption('catch-all');
  await expect(claim).toHaveValue('GET /health');
  await expect(check.getByRole('listitem')).toHaveCount(0);
  await expect(check).toContainText('Check the claim again');
  await claim.press('Enter');
  await expect(check.getByRole('listitem')).toContainText('No evidence');
  await expect(check).not.toContainText('Check the claim again');
});
