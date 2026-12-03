import type { Server } from "node:http";

import { createApp } from "./app.js";
import { config } from "./config.js";
import { Translator } from "./models/Translator.js";

const app = createApp();

const server: Server = app.listen(config.port, config.host, () => {
  console.log(`Servidor ouvindo na porta ${config.port}`);
});

if (config.warmupModel) {
  Translator.warmup().catch((error: unknown) => {
    console.error("Falha ao pré-carregar o modelo de tradução:", error);
  });
}

function shutdown(signal: string): void {
  console.log(`Recebido ${signal}. Encerrando o servidor...`);

  const timeout = setTimeout(() => {
    console.error("Encerramento forçado após 10s.");
    process.exit(1);
  }, 10_000);

  timeout.unref();

  server.close((error) => {
    if (error) {
      console.error("Erro ao encerrar o servidor:", error);
      process.exit(1);
    }

    process.exit(0);
  });
}

process.on("SIGINT", () => shutdown("SIGINT"));
process.on("SIGTERM", () => shutdown("SIGTERM"));
