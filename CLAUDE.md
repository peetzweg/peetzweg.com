# peetzweg.com

## Photos and privacy

The repo is public and the site serves images byte for byte, so a photo's metadata (GPS, capture
time, phone model) is public too. Strip it before committing: `pnpm images:strip <file…>`
(keeps the colour profile). The pre-commit hook in `.githooks` does this for staged images
(`pnpm install` enables it), and the Docker build fails if anything under `apps/www` still
carries metadata. Needs `exiftool` (`brew install exiftool`).

## Layout checks

Never push a visual change without looking at it rendered. `pnpm --filter www test:layout` builds
the site and checks it in Chrome, light and dark, desktop and phone: the featured cards keep their
icon-left layout, and no sentence anywhere wraps to roughly one word per line. It saves screenshots
to `apps/www/test-results/`; look at them. The pre-push hook in `.githooks` runs it whenever pushed
commits touch `apps/www`. Add a page to `PAGES` in `apps/www/tests/layout.spec.ts` when you change it.
