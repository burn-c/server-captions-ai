# syntax=docker/dockerfile:1

ARG NODE_VERSION=23.9.0

# --- Base com pnpm habilitado ------------------------------------------------
FROM node:${NODE_VERSION}-bookworm-slim AS base
ENV PNPM_HOME="/pnpm"
ENV PATH="$PNPM_HOME:$PATH"
ENV npm_config_store_dir="/pnpm/store"
# O corepack embutido no Node 23 não consegue preparar o pnpm 12; instalamos via npm.
RUN npm install -g pnpm@12.25.1
WORKDIR /usr/src/app

# --- Dependências (camada cacheável) -----------------------------------------
FROM base AS deps
COPY package.json pnpm-lock.yaml pnpm-workspace.yaml ./
RUN --mount=type=cache,target=/pnpm/store \
    pnpm install --frozen-lockfile

# --- Build TypeScript ---------------------------------------------------------
FROM deps AS build
COPY tsconfig.json tsconfig.build.json ./
COPY src ./src
RUN pnpm run build \
    && pnpm prune --prod

# --- Imagem final (somente runtime) ------------------------------------------
FROM node:${NODE_VERSION}-bookworm-slim AS runtime
ENV NODE_ENV=production
ENV HF_HOME=/home/node/.cache/huggingface
ENV MODEL_CACHE_DIR=/home/node/.cache/huggingface
WORKDIR /usr/src/app

COPY --from=build --chown=node:node /usr/src/app/package.json ./
COPY --from=build --chown=node:node /usr/src/app/node_modules ./node_modules
COPY --from=build --chown=node:node /usr/src/app/dist ./dist

RUN mkdir -p "$HF_HOME" && chown -R node:node "$HF_HOME"

USER node

EXPOSE 3000

HEALTHCHECK --interval=30s --timeout=5s --start-period=10s --retries=3 \
    CMD node -e "fetch('http://127.0.0.1:'+(process.env.PORT||3000)+'/health').then(r=>process.exit(r.ok?0:1)).catch(()=>process.exit(1))"

CMD ["node", "dist/index.js"]
