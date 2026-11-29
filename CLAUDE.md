# peetzweg.com

## Photos and privacy

The repo is public and the site serves images byte for byte, so a photo's metadata (GPS, capture
time, phone model) is public too. Strip it before committing: `pnpm images:strip <file…>`
(keeps the colour profile). The pre-commit hook in `.githooks` does this for staged images
(`pnpm install` enables it), and the Docker build fails if anything under `apps/www` still
carries metadata. Needs `exiftool` (`brew install exiftool`).
