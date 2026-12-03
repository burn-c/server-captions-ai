# Changelog

Todas as mudanças notáveis deste projeto são documentadas neste arquivo.

O formato é baseado em [Keep a Changelog](https://keepachangelog.com/pt-BR/1.1.0/)
e este projeto segue o [Versionamento Semântico](https://semver.org/lang/pt-BR/).
A versão do topo deve sempre corresponder ao campo `version` do `package.json`.

## [Não lançado]

### Alterado

- Porta padrão passa de `3000` para `3001` (`PORT`, Dockerfile, Compose e
  healthcheck), evitando conflito com outros serviços locais.

## [1.1.0] - 2026-12-02

### Alterado

- Modelo padrão passa a ser `Xenova/m2m100_418M` (`en` → `pt`), com pico de memória
  de ~700 MB e funcionamento na VM de 2 GB do Docker Desktop.
- Códigos de idioma padrão passam a ser `en` e `pt` (formato do m2m100). O NLLB-200
  continua disponível via `TRANSLATION_MODEL=Xenova/nllb-200-distilled-600M` com
  `SRC_LANG=eng_Latn` e `TGT_LANG=por_Latn` (requer 4 GB+ de RAM).
- Documentação atualizada com os requisitos de memória de cada modelo.

## [1.0.0] - 2026-12-02

### Adicionado

- Servidor HTTP em **TypeScript/ESM** com Express 5 e CORS configurável.
- Rota `POST /translate` com o contrato `{ "text": "..." }` → `[{ "translation_text": "..." }]`,
  consumido pelo front-end do Caption AI.
- Tradução EN → PT-BR com o modelo **NLLB-200 distilled 600M**
  (`Xenova/nllb-200-distilled-600M`, quantização `q8`) via Transformers.js.
- Idiomas opcionais por requisição (`src_lang`/`tgt_lang`) com padrões configuráveis.
- Carregamento único e lazy do pipeline, compartilhado entre requisições concorrentes,
  com nova tentativa automática em caso de falha.
- Rotas `GET /` e `GET /health` (status e uptime).
- Validação de entrada com respostas de erro em JSON (400, 404 e 500).
- Configuração por variáveis de ambiente com suporte opcional a `.env`
  (`PORT`, `CORS_ORIGIN`, `TRANSLATION_MODEL`, `TRANSLATION_DTYPE`, `SRC_LANG`,
  `TGT_LANG`, `WARMUP_MODEL`, `MODEL_CACHE_DIR`).
- Encerramento gracioso em `SIGINT`/`SIGTERM`.
- Testes das rotas com o Node Test Runner, usando um tradutor injetado (sem baixar o modelo).
- Imagem Docker multi-stage, `compose.yaml` com volume de cache do modelo e healthcheck.
- Scripts de desenvolvimento (`pnpm dev`), build (`pnpm build`), execução (`pnpm start`),
  checagem de tipos (`pnpm typecheck`) e testes (`pnpm test`).
- Documentação em `README.md` e este changelog.

### Alterado

- Migração do projeto `server_node` (JavaScript/CommonJS) para TypeScript com ES Modules.
- Modelo passou a ser carregado por um wrapper tipado (`Translator`) em vez de um
  módulo CommonJS exportado por `exports`.

### Corrigido

- Requisições sem `text` não derrubam mais o processo: agora retornam `400`.
- Falhas no carregamento/execução do modelo retornam `500` em JSON em vez de erro não tratado.
- Cache do modelo pode ser direcionado para um volume persistente no Docker
  (`MODEL_CACHE_DIR`), em vez de ficar dentro de `node_modules`.
- `compose.yaml` agora repassa `SRC_LANG`, `TGT_LANG` e `WARMUP_MODEL` ao container.

[1.1.0]: https://github.com/burn-c/captions-ai/releases/tag/server-v1.1.0
[1.0.0]: https://github.com/burn-c/captions-ai/releases/tag/server-v1.0.0
