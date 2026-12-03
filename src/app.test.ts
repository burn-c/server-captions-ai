import assert from "node:assert/strict";
import type { AddressInfo } from "node:net";
import { after, before, describe, it } from "node:test";

import { createApp } from "./app.js";
import type { TranslateFn } from "./models/api.js";

type Json = Record<string, unknown>;

describe("API de tradução", () => {
  let baseUrl = "";
  let close: () => Promise<void>;
  const calls: Array<{ text: string; srcLang?: string; tgtLang?: string }> = [];

  const fakeTranslate: TranslateFn = async (text, options) => {
    calls.push({ text, srcLang: options?.srcLang, tgtLang: options?.tgtLang });
    return [{ translation_text: `traduzido: ${text}` }];
  };

  before(async () => {
    const app = createApp({ translate: fakeTranslate });
    const server = app.listen(0);

    await new Promise<void>((resolve) => server.once("listening", resolve));

    const { port } = server.address() as AddressInfo;
    baseUrl = `http://127.0.0.1:${port}`;

    close = () =>
      new Promise<void>((resolve, reject) => {
        server.close((error) => (error ? reject(error) : resolve()));
      });
  });

  after(async () => {
    await close();
  });

  it("responde na rota raiz", async () => {
    const response = await fetch(`${baseUrl}/`);

    assert.equal(response.status, 200);
    assert.equal(await response.text(), "Olá!");
  });

  it("expõe um health check", async () => {
    const response = await fetch(`${baseUrl}/health`);
    const body = (await response.json()) as Json;

    assert.equal(response.status, 200);
    assert.equal(body.status, "ok");
  });

  it("traduz o texto recebido", async () => {
    const response = await fetch(`${baseUrl}/translate`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ text: "a cat" })
    });
    const body = (await response.json()) as Json[];

    assert.equal(response.status, 200);
    assert.deepEqual(body, [{ translation_text: "traduzido: a cat" }]);
  });

  it("repassa os idiomas opcionais", async () => {
    calls.length = 0;

    await fetch(`${baseUrl}/translate`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ text: "a dog", src_lang: "eng_Latn", tgt_lang: "spa_Latn" })
    });

    assert.deepEqual(calls, [{ text: "a dog", srcLang: "eng_Latn", tgtLang: "spa_Latn" }]);
  });

  it("rejeita requisição sem texto", async () => {
    const response = await fetch(`${baseUrl}/translate`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({})
    });

    assert.equal(response.status, 400);
    assert.ok((await response.json() as Json).error);
  });

  it("retorna 404 em rota desconhecida", async () => {
    const response = await fetch(`${baseUrl}/nao-existe`);

    assert.equal(response.status, 404);
  });

  it("retorna 500 quando o tradutor falha", async () => {
    const app = createApp({
      translate: async () => {
        throw new Error("falha simulada");
      }
    });
    const server = app.listen(0);
    await new Promise<void>((resolve) => server.once("listening", resolve));

    try {
      const { port } = server.address() as AddressInfo;
      const response = await fetch(`http://127.0.0.1:${port}/translate`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ text: "a cat" })
      });

      assert.equal(response.status, 500);
      assert.equal((await response.json() as Json).error, "falha simulada");
    } finally {
      await new Promise<void>((resolve, reject) => {
        server.close((error) => (error ? reject(error) : resolve()));
      });
    }
  });
});
