<h1 align="center">🎬 Caption AI — Server</h1>

<h3 align="center">
Da legenda em inglês à legenda em português — com m2m100.
</h3>
<h5 align="center">
  Feito com Node.js | TypeScript | Express | Transformers.js
</h5>

<p align="center">
  <img alt="Node.js" src="https://img.shields.io/badge/Node.js-22+-339933?logo=nodedotjs&logoColor=white">
  <img alt="TypeScript" src="https://img.shields.io/badge/TypeScript-5-3178C6?logo=typescript&logoColor=white">
  <img alt="Express" src="https://img.shields.io/badge/Express-5-000000?logo=express&logoColor=white">
  <img alt="Transformers.js" src="https://img.shields.io/badge/Transformers.js-3-FFD21E?logo=huggingface&logoColor=0b0e14">
  <img alt="Docker" src="https://img.shields.io/badge/Docker-ready-2496ED?logo=docker&logoColor=white">
  <img alt="Version" src="https://img.shields.io/badge/version-1.1.0-10B981">
  <a href="https://www.linkedin.com/in/carlosoliveiradev/">
    <img alt="Made by Carlos Oliveira" src="https://img.shields.io/badge/made%20by-carlos%20oliveira-10B981">
  </a>
</p>

<p align="center">
  <a href="#-sobre">Sobre</a>&nbsp;&nbsp;&nbsp;|&nbsp;&nbsp;&nbsp;
  <a href="#-ecossistema-caption-ai">Ecossistema</a>&nbsp;&nbsp;&nbsp;|&nbsp;&nbsp;&nbsp;
  <a href="#-funcionalidades">Funcionalidades</a>&nbsp;&nbsp;&nbsp;|&nbsp;&nbsp;&nbsp;
  <a href="#-como-funciona">Como funciona</a>&nbsp;&nbsp;&nbsp;|&nbsp;&nbsp;&nbsp;
  <a href="#-como-executar">Como executar</a>&nbsp;&nbsp;&nbsp;|&nbsp;&nbsp;&nbsp;
  <a href="#-api">API</a>&nbsp;&nbsp;&nbsp;|&nbsp;&nbsp;&nbsp;
  <a href="#-docker">Docker</a>&nbsp;&nbsp;&nbsp;|&nbsp;&nbsp;&nbsp;
  <a href="#-tecnologias">Tecnologias</a>&nbsp;&nbsp;&nbsp;|&nbsp;&nbsp;&nbsp;
  <a href="#-changelog">Changelog</a>
</p>

---

## 💡 Sobre

**Caption AI Server** é o serviço de tradução do ecossistema [Caption AI](https://github.com/burn-c/front-captions-ai). Ele recebe o texto de uma legenda em inglês e devolve a versão em português, usando o modelo multilíngue **m2m100 418M** rodando em Node.js via **Transformers.js**.

No fluxo completo da aplicação:

1. O front-end gera a legenda em inglês **direto no navegador**;
2. Envia apenas o texto para este servidor em `POST /translate`;
3. O servidor traduz com m2m100 e devolve `[{ "translation_text": "..." }]`;
4. O front-end segue para o serviço de **text-to-speech** e reproduz o áudio.

A ideia é manter o back-end pequeno e previsível: **uma rota de tradução**, um modelo carregado uma única vez e um contrato JSON estável que o front-end já consome.

## 🌐 Ecossistema Caption AI

O projeto completo é dividido em três repositórios independentes:

| Repositório | Responsabilidade | Porta | Stack |
|---|---|---|---|
| [`front-captions-ai`](https://github.com/burn-c/front-captions-ai) | Interface web e legenda da imagem (image-to-text no navegador) | `5173` | React · TypeScript · Vite · Transformers.js |
| [`server-captions-ai`](https://github.com/burn-c/server-captions-ai) **· este repositório** | Tradução EN → PT-BR | `3001` | Node.js · Express · Transformers.js |
| [`server-audio-captions-ai`](https://github.com/burn-c/server-audio-captions-ai) | Text-to-speech (narração) | `5001` | Python · Flask · Bark |

```text
front-captions-ai (:5173)  ──texto EN──▶  server-captions-ai (:3001)
        ▲                                          │
        │                                   texto PT-BR
        │                                          ▼
        └──────── WAV ◀──  server-audio-captions-ai (:5001)
```

> Cada repositório roda sozinho, mas o fluxo completo (imagem → legenda → tradução →
> áudio) precisa dos três serviços no ar. Veja
> [Rodando o ecossistema completo](#rodando-o-ecossistema-completo-3-serviços).

## 🧭 Portas do ecossistema

Os três projetos usam portas fixas para não conflitarem entre si:

| Projeto | Porta padrão |
|---|---|
| `front-captions-ai` | `5173` |
| `server-captions-ai` (este) | `3001` |
| `server-audio-captions-ai` | `5001` |

> A porta `5000` é evitada de propósito: no macOS ela é ocupada pelo **AirPlay Receiver**.

## 🔥 Funcionalidades

- 🌐 **Tradução EN → PT-BR** - Legenda traduzida com m2m100 418M
- 🧠 **Modelo local (server-side)** - Inferência com `onnxruntime-node`, sem depender de API externa
- ⚡ **Carregamento único** - O pipeline é criado uma vez e compartilhado entre requisições concorrentes
- 🔁 **Retry automático** - Se o download/carregamento falhar, a próxima requisição tenta de novo
- 🌍 **Idiomas configuráveis** - `src_lang`/`tgt_lang` por requisição, com padrão `en` → `pt`
- 🩺 **Health check** - `GET /health` com status e uptime (usado pelo Docker)
- 🛟 **Erros claros** - JSON `{ "error": "..." }` para 400, 404 e 500
- 🔒 **CORS configurável** - Padrão liberado para o Vite em `http://localhost:5173`
- 🐳 **Docker pronto** - Imagem multi-stage com cache persistente do modelo
- 🧪 **Testes sem modelo** - Rotas testadas com um tradutor injetado (nenhum download necessário)

## 🧠 Como funciona

```text
Front-end (browser)
      │  POST /translate  { "text": "a cat sitting on a couch" }
      ▼
┌──────────────────────────────────┐
│ Express (Node.js)                │
│ valida → chama Translator        │
└──────────────┬───────────────────┘
               │
               ▼
┌──────────────────────────────────┐
│ Transformers.js                  │
│ pipeline("translation",          │
│   "Xenova/m2m100_418M", q8)      │
│ src_lang: en → tgt_lang: pt      │
└──────────────┬───────────────────┘
               │ "um gato sentado em um sofá"
               ▼
[{ "translation_text": "um gato sentado em um sofá" }]
```

O modelo é carregado de forma **lazy** na classe `Translator`: a primeira tradução baixa os pesos (uma única vez) e mantém o pipeline em memória. Requisições simultâneas aguardam o mesmo carregamento — não há downloads duplicados.

## 🚀 Como executar

### Pré-requisitos

- [Node.js](https://nodejs.org/) **22+**
- [pnpm](https://pnpm.io/) **12+** (o projeto usa `pnpm-lock.yaml`)
- Para o fluxo completo: front-end e serviço de áudio rodando (veja [Rodando o ecossistema completo](#rodando-o-ecossistema-completo-3-serviços))

### Rodando o ecossistema completo (3 serviços)

O jeito mais simples é clonar os três repositórios lado a lado:

```bash
mkdir captions-ai && cd captions-ai
git clone https://github.com/burn-c/front-captions-ai.git
git clone https://github.com/burn-c/server-captions-ai.git
git clone https://github.com/burn-c/server-audio-captions-ai.git
```

Depois, em **três terminais separados**:

#### 1) Tradução — `server-captions-ai` (`:3001`, este repositório)

```bash
cd server-captions-ai
pnpm install
cp .env.example .env
pnpm dev
```

#### 2) Áudio — `server-audio-captions-ai` (`:5001`)

```bash
cd server-audio-captions-ai
uv sync
cp .env.example .env
uv run server-audio-captions-ai
```

#### 3) Front-end — `front-captions-ai` (`:5173`)

```bash
cd front-captions-ai
pnpm install
cp .env.example .env
pnpm dev
```

Abra [http://localhost:5173](http://localhost:5173), cole a URL de uma imagem e clique em **Generate**.

#### Verificação rápida

```bash
# Backends no ar?
curl -s http://localhost:3001/health
curl -s http://localhost:5001/health

# Tradução respondendo?
curl -s -X POST http://localhost:3001/translate \
  -H "Content-Type: application/json" \
  -d '{"text":"a cat sitting on a couch"}'
```

> Os backends baixam os pesos dos modelos na primeira chamada (tradução ~450 MB,
> áudio ~2 GB) e depois ficam em cache. Os dois também podem subir via Docker com
> `docker compose up --build` dentro de cada pasta.

### Rodando apenas este serviço

1. Clone o repositório:

```bash
git clone https://github.com/burn-c/server-captions-ai.git
cd server-captions-ai
```

2. Instale as dependências:

```bash
pnpm install
```

3. Copie o arquivo de exemplo de variáveis de ambiente:

```bash
cp .env.example .env
```

4. Execute o servidor de desenvolvimento:

```bash
pnpm dev
```

5. Teste a tradução:

```bash
curl -X POST http://localhost:3001/translate \
  -H "Content-Type: application/json" \
  -d '{"text":"a cat sitting on a couch"}'
```

> Na primeira requisição, o download do modelo (~600 MB na quantização `q8`) pode levar alguns minutos. Ele fica em cache para as próximas execuções.

Para rodar o build de produção:

```bash
pnpm build
pnpm start
```

## 🔌 API

| Método | Rota | Descrição |
|---|---|---|
| `GET` | `/` | Mensagem de boas-vindas (`Olá!`) |
| `GET` | `/health` | Health check: `{ "status": "ok", "uptime": 42 }` |
| `POST` | `/translate` | Traduz o texto enviado |

### `POST /translate`

Corpo da requisição:

```json
{
  "text": "a cat sitting on a couch",
  "src_lang": "en",
  "tgt_lang": "pt"
}
```

`src_lang` e `tgt_lang` são **opcionais** e usam os códigos de idioma aceitos pelo modelo (o padrão `m2m100` usa códigos curtos como `en`, `pt`, `es`; se trocar para o NLLB-200, use `eng_Latn`, `por_Latn`, ...). Sem eles, o servidor usa `SRC_LANG` e `TGT_LANG` do ambiente.

Resposta `200`:

```json
[
  {
    "translation_text": "um gato sentado em um sofá"
  }
]
```

Erros retornam JSON no formato `{ "error": "..." }`:

| Status | Quando |
|---|---|
| `400` | `text` ausente, vazio ou não é string |
| `404` | Rota inexistente |
| `500` | Falha ao carregar ou executar o modelo |

### Exemplos

```bash
# Tradução padrão (EN → PT-BR)
curl -X POST http://localhost:3001/translate \
  -H "Content-Type: application/json" \
  -d '{"text":"the dog is running in the park"}'

# Escolhendo outro par de idiomas
curl -X POST http://localhost:3001/translate \
  -H "Content-Type: application/json" \
  -d '{"text":"hello world","src_lang":"en","tgt_lang":"es"}'
```

> ⚠️ O CORS precisa liberar a origem do front-end (padrão: `http://localhost:5173`).

## ⚙️ Variáveis de ambiente

Ajuste o `.env` criado no passo 3 conforme necessário:

| Variável | Padrão | Descrição |
|---|---|---|
| `PORT` | `3001` | Porta HTTP do servidor |
| `HOST` | `0.0.0.0` | Interface de escuta |
| `CORS_ORIGIN` | `http://localhost:5173` | Origens permitidas, separadas por vírgula (`*` libera todas) |
| `TRANSLATION_MODEL` | `Xenova/m2m100_418M` | Modelo do Hugging Face usado na tradução |
| `TRANSLATION_DTYPE` | `q8` | Quantização dos pesos (`fp32`, `fp16`, `q8`, `q4`, ...) |
| `SRC_LANG` | `en` | Idioma de origem padrão (código do modelo) |
| `TGT_LANG` | `pt` | Idioma de destino padrão (código do modelo) |
| `WARMUP_MODEL` | `false` | Baixa o modelo no boot em vez da primeira requisição |
| `MODEL_CACHE_DIR` | _(padrão da lib)_ | Diretório de cache do modelo |

> O `.env` é local e ignorado pelo Git; o `.env.example` é o modelo versionado. Variáveis já definidas no ambiente têm prioridade sobre o arquivo.

## 🐳 Docker

O projeto inclui `Dockerfile` multi-stage (build TypeScript + runtime enxuto) e `compose.yaml`:

```bash
docker compose up --build
```

A aplicação fica disponível em [http://localhost:3001](http://localhost:3001). O volume `model-cache` persiste os pesos do modelo entre reinícios do container, e o `healthcheck` consulta `GET /health`.

> 💡 **Memória:** o `m2m100_418M` em `q8` usa cerca de **700 MB** durante a inferência, rodando bem na VM padrão de 2 GB do Docker Desktop. Se quiser a qualidade superior do NLLB-200 (`TRANSLATION_MODEL=Xenova/nllb-200-distilled-600M` com `SRC_LANG=eng_Latn`/`TGT_LANG=por_Latn`), aumente a memória da VM para **4 GB ou mais**: o NLLB passa de 1,7 GB e pode ser encerrado por `SIGKILL` (exit 137) em 2 GB.

Para construir e rodar a imagem manualmente:

```bash
docker build -t captions-ai-server .
docker run --rm -p 3001:3001 -v captions-model-cache:/home/node/.cache/huggingface captions-ai-server
```

## 🛠 Tecnologias

- [Node.js 22+](https://nodejs.org/) com ES Modules
- [TypeScript](https://www.typescriptlang.org/)
- [Express 5](https://expressjs.com/)
- [Transformers.js](https://huggingface.co/docs/transformers.js) (`Xenova/m2m100_418M`, quantizado `q8`)
- [ONNX Runtime](https://onnxruntime.ai/) (inferência nativa via `onnxruntime-node`)
- [tsx](https://tsx.is/) (execução de TypeScript em desenvolvimento)
- [Node Test Runner](https://nodejs.org/api/test.html)
- [Docker](https://www.docker.com/) / Docker Compose

## 📁 Estrutura do projeto

```text
.
├── .dockerignore
├── .env.example
├── CHANGELOG.md
├── compose.yaml
├── Dockerfile
├── package.json
├── pnpm-lock.yaml
├── pnpm-workspace.yaml        # allowBuilds das dependências nativas
├── README.md
├── tsconfig.json
├── tsconfig.build.json        # build sem os testes
└── src/
    ├── index.ts               # Bootstrap, porta e shutdown gracioso
    ├── app.ts                 # Criação do Express, rotas e tratamento de erros
    ├── config.ts              # Configuração via variáveis de ambiente
    ├── app.test.ts            # Testes das rotas com tradutor injetado
    └── models/
        ├── Translator.ts      # Pipeline de tradução (singleton lazy)
        └── api.ts             # Fachada translate(text)
```

## 📜 Scripts

| Comando | Descrição |
|---|---|
| `pnpm dev` | Inicia o servidor em modo watch (`tsx watch`) |
| `pnpm build` | Limpa `dist/` e compila o TypeScript |
| `pnpm start` | Executa o build de produção (`dist/index.js`) |
| `pnpm typecheck` | Checagem de tipos sem gerar arquivos |
| `pnpm test` | Executa os testes das rotas com o Node Test Runner |

## 📝 Changelog

O histórico de mudanças está documentado em [CHANGELOG.md](./CHANGELOG.md), seguindo o
formato [Keep a Changelog](https://keepachangelog.com/pt-BR/1.1.0/). A versão atual é
**1.1.0**, a mesma declarada no `package.json`.

## ⚠️ Observações e limitações

- **Primeiro uso**: o download inicial dos pesos (~450 MB) é feito via Hugging Face e pode demorar em conexões lentas.
- **Memória**: o `m2m100_418M` quantizado usa ~700 MB durante a inferência, rodando bem em 2 GB. O NLLB-200 opcional passa de 1,7 GB e pode ser morto em Docker Desktop com 2 GB — use 4 GB+ para esse modelo.
- **CPU**: a inferência roda em CPU. Textos muito longos não são divididos em chunks — a rota é pensada para legendas curtas.
- **Códigos de idioma**: `src_lang`/`tgt_lang` precisam ser válidos para o modelo em uso (o padrão `m2m100` usa `en`, `pt`, `es`, ...; o NLLB-200 usa `eng_Latn`, `por_Latn`, ...); valores inválidos resultam em erro do modelo.
- **CORS**: se o front-end rodar em outra origem/porta, ajuste `CORS_ORIGIN`.

---

**Nota:** este serviço é o backend de tradução do Caption AI. O fluxo completo (legenda → tradução → áudio) depende também do front-end e do serviço de text-to-speech.

Made with 🔥 by Carlos Oliveira (BurN) - [My linkedin!](https://www.linkedin.com/in/carlosoliveiradev/)
