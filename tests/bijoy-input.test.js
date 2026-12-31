import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import { translateBijoyInput } from "../src/bijoy-input.js";
import { getKeySequence } from "../src/bijoy.js";

test("translates direct and shifted Bijoy keys", () => {
  assert.equal(translateBijoyInput("j"), "ক");
  assert.equal(translateBijoyInput("J"), "খ");
});

test("composes independent vowels and prebase vowel signs", () => {
  assert.equal(translateBijoyInput("gfdm"), "আমি");
  assert.equal(translateBijoyInput("jfcVv"), "কালের");
});

test("composes conjuncts and o-kar vowel signs", () => {
  assert.equal(translateBijoyInput("dNgt"), "ষ্টি");
  assert.equal(translateBijoyInput("cjf"), "কো");
  assert.equal(translateBijoyInput("cjX"), "কৌ");
});

test("translates special shifted keys and preserves spaces", () => {
  assert.equal(translateBijoyInput("&\\$"), "ঁৎ৳");
  assert.equal(translateBijoyInput("j jf"), "ক কা");
});

test("maps every visible Bangla keyboard legend to its physical key", () => {
  const html = readFileSync(new URL("../index.html", import.meta.url), "utf8");
  const decodeEntities = (value) => value
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&amp;/g, "&");

  for (const [, attributes, body] of html.matchAll(/<kbd\b([^>]*)>([\s\S]*?)<\/kbd>/g)) {
    const key = attributes.match(/data-key="([^"]+)"/u)?.[1];
    const legendMarkup = body.match(/<span class="keycap-bangla-legend">([\s\S]*?)<\/span>/u);
    if (!key || !legendMarkup) continue;

    const legend = decodeEntities(legendMarkup[1]);
    if (legend === "—" || legend === "Shift") continue;

    const characters = legend === "ফাঁকা"
      ? [" "]
      : legend.split(" / ");

    characters.forEach((character, index) => {
      const { strokes, hasUnmappedCharacter } = getKeySequence(character);
      const expectedStroke = index === 0 ? [key] : ["SHIFT", key];

      assert.equal(hasUnmappedCharacter, false, `${JSON.stringify(character)} should be mapped`);
      assert.deepEqual(strokes, [expectedStroke], `${JSON.stringify(character)} should match ${key}`);
    });
  }
});

test("translates number-row and punctuation legends", () => {
  assert.equal(translateBijoyInput("!@#%^*()_+{}:\"<>?"), "!@#%÷×()_+{}:\"<>?");
  assert.equal(translateBijoyInput("~"), "~");
  assert.deepEqual(getKeySequence("~"), {
    strokes: [["SHIFT", "`"]],
    hasUnmappedCharacter: false
  });
});
