/**
 * Configuração central do servidor.
 *
 * Todos os valores possuem um padrão equivalente ao projeto original,
 * então o servidor funciona sem nenhuma variável de ambiente definida.
 */

import { loadEnvFile } from "node:process";

// `.env` é opcional; variáveis já definidas no ambiente têm prioridade.
try {
  loadEnvFile();
} catch {
  // Arquivo ausente: segue com as variáveis do processo.
}

export type QuantizationDtype =
  | "fp32"
  | "fp16"
  | "q8"
  | "int8"
  | "uint8"
  | "q4"
  | "bnb4"
  | "q4f16";

export interface TranslationConfig {
  /** Modelo do Hugging Face usado pelo transformers.js. */
  model: string;
  /** Quantização aplicada aos pesos ao carregar o modelo. */
  dtype: QuantizationDtype;
  /** Idioma de origem padrão (código NLLB). */
  sourceLang: string;
  /** Idioma de destino padrão (código NLLB). */
  targetLang: string;
  /** Diretório de cache do modelo. `undefined` usa o padrão da biblioteca. */
  cacheDir?: string;
}

export interface AppConfig {
  port: number;
  host: string;
  /** Origens liberadas no CORS. `"*"` libera qualquer origem. */
  corsOrigins: string[] | "*";
  /** Carrega o modelo durante o boot em vez da primeira requisição. */
  warmupModel: boolean;
  translation: TranslationConfig;
}

function parsePort(value: string | undefined, fallback: number): number {
  if (!value) return fallback;

  const parsed = Number.parseInt(value, 10);
  return Number.isFinite(parsed) && parsed > 0 ? parsed : fallback;
}

function parseBoolean(value: string | undefined, fallback: boolean): boolean {
  if (value === undefined) return fallback;
  return ["1", "true", "yes", "on"].includes(value.trim().toLowerCase());
}

function parseCorsOrigins(value: string | undefined): string[] | "*" {
  const fallback = ["http://localhost:5173"];

  if (!value) return fallback;

  const origins = value
    .split(",")
    .map((origin) => origin.trim())
    .filter(Boolean);

  if (origins.length === 0) return fallback;
  if (origins.includes("*")) return "*";

  return origins;
}

export const config: AppConfig = {
  port: parsePort(process.env.PORT, 3000),
  host: process.env.HOST?.trim() || "0.0.0.0",
  corsOrigins: parseCorsOrigins(process.env.CORS_ORIGIN),
  warmupModel: parseBoolean(process.env.WARMUP_MODEL, false),
  translation: {
    model: process.env.TRANSLATION_MODEL?.trim() || "Xenova/nllb-200-distilled-600M",
    dtype: (process.env.TRANSLATION_DTYPE?.trim() as QuantizationDtype) || "q8",
    sourceLang: process.env.SRC_LANG?.trim() || "eng_Latn",
    targetLang: process.env.TGT_LANG?.trim() || "por_Latn",
    cacheDir: process.env.MODEL_CACHE_DIR?.trim() || undefined
  }
};
