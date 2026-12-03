import type { TranslationPipeline } from "@huggingface/transformers";

import { config, type TranslationConfig } from "../config.js";

export interface TranslateOptions {
  /** Código de idioma de origem do modelo (ex.: `en`; NLLB usa `eng_Latn`). */
  srcLang?: string;
  /** Código de idioma de destino do modelo (ex.: `pt`; NLLB usa `por_Latn`). */
  tgtLang?: string;
}

export interface TranslationResult {
  translation_text: string;
}

/**
 * O tipo oficial do callback do pipeline declara apenas `GenerationConfig`,
 * embora a implementação aceite `src_lang`/`tgt_lang` (ver docs do
 * transformers.js). Este alias documenta o contrato real que usamos.
 */
type TranslationRunner = (
  text: string,
  options: { src_lang: string; tgt_lang: string }
) => Promise<TranslationResult[]>;

/**
 * Envolve o pipeline de tradução do transformers.js.
 *
 * O modelo é carregado uma única vez (inclusive sob requisições concorrentes)
 * e reaproveitado nas chamadas seguintes. Se o carregamento falhar, a próxima
 * chamada tenta novamente em vez de manter o erro em cache.
 */
export class Translator {
  private static pipelinePromise: Promise<TranslationPipeline> | null = null;

  constructor(private readonly options: TranslationConfig = config.translation) {}

  static getTranslator(
    options: TranslationConfig = config.translation
  ): Promise<TranslationPipeline> {
    if (Translator.pipelinePromise === null) {
      const promise = Translator.loadPipeline(options);

      promise.catch(() => {
        // Permite nova tentativa na próxima requisição.
        if (Translator.pipelinePromise === promise) {
          Translator.pipelinePromise = null;
        }
      });

      Translator.pipelinePromise = promise;
    }

    return Translator.pipelinePromise;
  }

  private static async loadPipeline(
    options: TranslationConfig
  ): Promise<TranslationPipeline> {
    const { env, pipeline } = await import("@huggingface/transformers");

    if (options.cacheDir) {
      env.cacheDir = options.cacheDir;
      console.log(`Cache do modelo em "${options.cacheDir}".`);
    }

    console.log(`Carregando modelo de tradução "${options.model}" (${options.dtype})...`);

    const translator = await pipeline("translation", options.model, {
      dtype: options.dtype
    });

    console.log("Modelo de tradução carregado.");

    return translator;
  }

  /** Pré-carrega o modelo para tirar o custo da primeira requisição. */
  static async warmup(options: TranslationConfig = config.translation): Promise<void> {
    await Translator.getTranslator(options);
  }

  static async translate(
    text: string,
    translateOptions: TranslateOptions = {},
    options: TranslationConfig = config.translation
  ): Promise<TranslationResult[]> {
    const translator = await Translator.getTranslator(options);

    const run = translator as unknown as TranslationRunner;

    const output = await run(text, {
      src_lang: translateOptions.srcLang ?? options.sourceLang,
      tgt_lang: translateOptions.tgtLang ?? options.targetLang
    });

    // Normaliza a saída para o contrato consumido pelo frontend.
    return output.map((item) => ({
      translation_text: item.translation_text
    }));
  }

  /** Instância de conveniência sobre o pipeline compartilhado. */
  translate(
    text: string,
    translateOptions: TranslateOptions = {}
  ): Promise<TranslationResult[]> {
    return Translator.translate(text, translateOptions, this.options);
  }
}
