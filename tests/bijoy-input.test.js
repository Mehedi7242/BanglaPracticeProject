import assert from "node:assert/strict";
import test from "node:test";
import { translateBijoyInput } from "../src/bijoy-input.js";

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
