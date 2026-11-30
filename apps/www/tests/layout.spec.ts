import { expect, test, type Page } from '@playwright/test';

/** Pages to check. Add any page whose layout you touch. */
const PAGES = ['/', '/hardware'];

/**
 * Text squeezed into a column too narrow for it: a sentence of four or more words averaging fewer
 * than 1.5 words per line, i.e. close to one word per line. Catches broken grids and flex rows
 * anywhere on the page.
 */
async function squeezedText(page: Page) {
  return page.evaluate(() => {
    const found: string[] = [];
    const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
    for (let node = walker.nextNode(); node; node = walker.nextNode()) {
      const text = node.textContent?.trim() ?? '';
      const words = text.split(/\s+/).filter(Boolean).length;
      const parent = node.parentElement;
      if (words < 4 || !parent || parent.closest('[hidden], [aria-hidden="true"], pre, code')) continue;
      const range = document.createRange();
      range.selectNodeContents(node);
      const lines = new Set([...range.getClientRects()].filter((r) => r.width > 0).map((r) => Math.round(r.top)));
      if (lines.size > 1 && words / lines.size < 1.5) found.push(`"${text.slice(0, 60)}" wraps onto ${lines.size} lines`);
    }
    return found;
  });
}

for (const path of PAGES) {
  test(`no squeezed text on ${path}`, async ({ page }, info) => {
    await page.goto(path);
    await page.screenshot({ path: info.outputPath(`${path.replace(/\W/g, '') || 'home'}.png`), fullPage: false });
    expect(await squeezedText(page)).toEqual([]);
  });
}

test('featured projects: icon left, name and tagline beside it', async ({ page }, info) => {
  await page.goto('/');
  const featured = page.locator('.tl-featured');
  await featured.scrollIntoViewIfNeeded();
  await featured.screenshot({ path: info.outputPath('featured.png') });

  const cards = await page.locator('.tl-featured a').evaluateAll((links) =>
    links.map((link) => {
      const box = (selector: string) => link.querySelector(selector)!.getBoundingClientRect();
      const img = link.querySelector('img')!;
      return {
        title: link.querySelector('.tl-featured-name')?.textContent ?? '?',
        icon: box('img'),
        name: box('.tl-featured-name'),
        line: box('.tl-featured-line'),
        card: link.getBoundingClientRect(),
        loaded: img.complete && img.naturalWidth > 0,
      };
    }),
  );
  expect(cards.length).toBeGreaterThan(0);

  for (const { title, icon, name, line, card } of cards) {
    const where = `${title} (${info.project.name})`;
    expect(Math.round(icon.width), `${where}: icon width`).toBe(40);
    expect(Math.round(icon.height), `${where}: icon height`).toBe(40);
    expect(icon.left - card.left, `${where}: icon sits at the card's left edge`).toBeLessThan(16);
    expect(name.left, `${where}: name right of the icon`).toBeGreaterThanOrEqual(icon.right);
    expect(line.left, `${where}: tagline right of the icon`).toBeGreaterThanOrEqual(icon.right);
    expect(Math.abs(line.left - name.left), `${where}: name and tagline aligned`).toBeLessThan(1);
    expect(line.top, `${where}: tagline below the name`).toBeGreaterThanOrEqual(name.bottom - 1);
    expect(line.width, `${where}: tagline has room`).toBeGreaterThan(card.width / 2);
  }

  // Every card is laid out the same way: same icon offset, same text column.
  const offsets = new Set(cards.map(({ icon, card }) => Math.round(icon.left - card.left)));
  expect([...offsets], 'icon offset is the same on every card').toHaveLength(1);
  const textOffsets = new Set(cards.map(({ name, card }) => Math.round(name.left - card.left)));
  expect([...textOffsets], 'text starts at the same offset on every card').toHaveLength(1);

  for (const { title } of cards.filter((card) => !card.loaded)) {
    await page.locator('.tl-featured a', { hasText: title }).scrollIntoViewIfNeeded();
  }
  const broken = await page
    .locator('.tl-featured img')
    .evaluateAll((imgs) => imgs.filter((img) => !(img as HTMLImageElement).naturalWidth).length);
  expect(broken, 'featured icons that failed to load').toBe(0);
});
