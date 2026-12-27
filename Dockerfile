FROM oven/bun:1-slim AS base
WORKDIR /app

FROM base AS install 
RUN mkdir -p /temp/dev
COPY package.json bun.lock /temp/dev/
WORKDIR /temp/dev
RUN bun install --frozen-lockfile

RUN mkdir -p /temp/prod
COPY package.json bun.lock /temp/prod/
WORKDIR /temp/prod
RUN bun install --frozen-lockfile --production

FROM base AS prerelease
COPY --from=install /temp/dev/node_modules node_modules
COPY . .

ENV NODE_ENV=production
RUN bun test:unit && bun ts:check

FROM base AS development
COPY --from=install /temp/dev/node_modules node_modules
COPY --from=prerelease /app .
USER bun
EXPOSE 3000/tcp
ENTRYPOINT [ "bun", "dev" ]

FROM base AS production
COPY --from=install /temp/prod/node_modules node_modules
COPY --from=prerelease /app/index.ts .
COPY --from=prerelease /app/src ./src
COPY --from=prerelease /app/package.json .

USER bun
EXPOSE 3000/tcp
ENTRYPOINT [ "bun", "start" ]


