# peetzweg.com on Coolify: "Dockerfile" build pack, base directory "/", port 3000.
# Builds only apps/www (the rest of the workspace isn't part of the site) as a Node server
# and runs Nitro's bundled output, which needs no node_modules at runtime.

FROM node:24.22.1-alpine AS build
RUN corepack enable
RUN apk add --no-cache exiftool
WORKDIR /repo
# apps/www/tsconfig.json extends tsconfig.base.json, so the type check needs it too.
COPY package.json pnpm-lock.yaml pnpm-workspace.yaml tsconfig.base.json ./
COPY apps/www/package.json apps/www/
# The root postinstall builds libs/*, which the site doesn't use.
RUN pnpm install --frozen-lockfile --filter www... --ignore-scripts
COPY apps/www apps/www
# Refuse to ship photos that still say where and when they were taken (see scripts/image-metadata.sh).
COPY scripts/image-metadata.sh scripts/
RUN sh scripts/image-metadata.sh check apps/www
RUN pnpm --filter www build

FROM node:24.22.1-alpine
ENV NODE_ENV=production
ENV PORT=3000
WORKDIR /app
COPY --from=build /repo/apps/www/.output ./.output
USER node
EXPOSE 3000
CMD ["node", ".output/server/index.mjs"]
