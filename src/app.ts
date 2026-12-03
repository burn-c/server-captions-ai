import cors from "cors";
import express, { type Express, type NextFunction, type Request, type Response } from "express";

import { config, type AppConfig } from "./config.js";
import { translate as defaultTranslate, type TranslateFn } from "./models/api.js";

export interface CreateAppOptions {
  translate?: TranslateFn;
  corsOrigins?: AppConfig["corsOrigins"];
}

interface TranslateRequestBody {
  text?: unknown;
  src_lang?: unknown;
  tgt_lang?: unknown;
}

function readOptionalString(value: unknown): string | undefined {
  return typeof value === "string" && value.trim() !== "" ? value.trim() : undefined;
}

/**
 * Cria a aplicação Express. Recebe o tradutor por injeção para permitir
 * testes sem carregar o modelo NLLB.
 */
export function createApp({
  translate = defaultTranslate,
  corsOrigins = config.corsOrigins
}: CreateAppOptions = {}): Express {
  const app = express();

  app.use(express.json({ limit: "1mb" }));
  app.use(cors({ origin: corsOrigins }));

  app.get("/", (_req: Request, res: Response) => {
    res.send("Olá!");
  });

  app.get("/health", (_req: Request, res: Response) => {
    res.json({
      status: "ok",
      uptime: Math.round(process.uptime())
    });
  });

  app.post("/translate", async (req: Request, res: Response) => {
    const body = (req.body ?? {}) as TranslateRequestBody;
    const text = readOptionalString(body.text);

    console.log("Nova requisição!");

    if (!text) {
      res.status(400).json({ error: 'O campo "text" é obrigatório e deve ser uma string não vazia.' });
      return;
    }

    console.log("Texto para traduzir: " + text);

    const result = await translate(text, {
      srcLang: readOptionalString(body.src_lang),
      tgtLang: readOptionalString(body.tgt_lang)
    });

    console.log("Texto traduzido: " + (result[0]?.translation_text ?? ""));

    res.json(result);
  });

  app.use((_req: Request, res: Response) => {
    res.status(404).json({ error: "Rota não encontrada." });
  });

  app.use((error: unknown, _req: Request, res: Response, _next: NextFunction) => {
    console.error("Erro ao processar a requisição:", error);

    if (res.headersSent) {
      return;
    }

    const message = error instanceof Error ? error.message : "Erro interno do servidor.";
    res.status(500).json({ error: message });
  });

  return app;
}
