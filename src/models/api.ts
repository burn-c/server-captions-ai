import {
  Translator,
  type TranslateOptions,
  type TranslationResult
} from "./Translator.js";

export type { TranslateOptions, TranslationResult };

/** Assinatura usada pelas rotas, facilitando testes com um tradutor falso. */
export type TranslateFn = (
  text: string,
  options?: TranslateOptions
) => Promise<TranslationResult[]>;

/**
 * Traduz um texto. Mantém a mesma API do projeto original
 * (`translate(text) => [{ translation_text }]`).
 */
export async function translate(
  textENG: string,
  options: TranslateOptions = {}
): Promise<TranslationResult[]> {
  return Translator.translate(textENG, options);
}
