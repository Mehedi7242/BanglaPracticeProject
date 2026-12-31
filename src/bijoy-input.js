import { getBijoyCharacterSequences } from "./bijoy.js";

const directStrokeCharacters = new Map();
const multiStrokeCharacters = [];
const independentVowels = new Set(["আ", "ই", "ঈ", "উ", "ঊ", "ঋ", "এ", "ঐ", "ঔ"]);
const prebaseVowelSigns = new Set(["ি", "ে", "ৈ"]);
const postbaseSigns = new Set(["া", "ী", "ু", "ূ", "ৃ", "ৗ", "ং", "ঁ", "ঃ"]);
const consonants = new Set([
  "ক", "খ", "গ", "ঘ", "ঙ", "চ", "ছ", "জ", "ঝ", "ঞ",
  "ট", "ঠ", "ড", "ঢ", "ণ", "ত", "থ", "দ", "ধ", "ন",
  "প", "ফ", "ব", "ভ", "ম", "য", "র", "ল", "শ", "ষ",
  "স", "হ", "ড়", "ঢ়", "য়"
]);

for (const { character, strokes } of getBijoyCharacterSequences()) {
  const keys = strokes.map((stroke) => stroke.join("+"));

  if (keys.length === 1) {
    directStrokeCharacters.set(keys[0], character);
  } else {
    multiStrokeCharacters.push({ character, keys });
  }
}

multiStrokeCharacters.sort((left, right) => right.keys.length - left.keys.length);

const shiftedPunctuation = new Map([
  ["!", "SHIFT+1"],
  ["@", "SHIFT+2"],
  ["#", "SHIFT+3"],
  ["$", "SHIFT+4"],
  ["%", "SHIFT+5"],
  ["^", "SHIFT+6"],
  ["&", "SHIFT+7"],
  ["*", "SHIFT+8"],
  ["(", "SHIFT+9"],
  [")", "SHIFT+0"],
  ["_", "SHIFT+-"],
  ["+", "SHIFT+="],
  ["{", "SHIFT+["],
  ["}", "SHIFT+]"],
  [":", "SHIFT+;"],
  ["\"", "SHIFT+'"],
  ["<", "SHIFT+,"],
  [">", "SHIFT+."],
  ["?", "SHIFT+/"],
  ["|", "SHIFT+BACKSLASH"],
  ["~", "SHIFT+`"]
]);

function tokenizeBijoyInput(value) {
  return Array.from(value, (character) => {
    if (character === " ") return { key: "SPACE", literal: character };
    if (character === "\\") return { key: "BACKSLASH", literal: character };
    if (shiftedPunctuation.has(character)) {
      return { key: shiftedPunctuation.get(character), literal: character };
    }

    if (/^[A-Z]$/u.test(character)) {
      return { key: `SHIFT+${character}`, literal: character };
    }

    if (/^[a-z]$/u.test(character)) {
      return { key: character.toUpperCase(), literal: character };
    }

    if (/^[0-9]$/u.test(character)) {
      return { key: character, literal: character };
    }

    return { key: null, literal: character };
  });
}

function getMappedCharacter(token) {
  return token && token.key ? directStrokeCharacters.get(token.key) : undefined;
}

function findMultiStrokeCharacter(tokens, start) {
  return multiStrokeCharacters.find(({ keys }) => keys.every(
    (key, offset) => tokens[start + offset] && tokens[start + offset].key === key
  ));
}

function isIndependentVowelSequence(tokens, start) {
  const sequence = findMultiStrokeCharacter(tokens, start);
  return sequence && independentVowels.has(sequence.character);
}

function readConsonantCluster(tokens, start) {
  const firstConsonant = getMappedCharacter(tokens[start]);
  if (!consonants.has(firstConsonant)) return null;

  let text = firstConsonant;
  let nextIndex = start + 1;

  while (tokens[nextIndex] && tokens[nextIndex].key === "G") {
    const followingConsonant = getMappedCharacter(tokens[nextIndex + 1]);

    if (consonants.has(followingConsonant)) {
      text += `্${followingConsonant}`;
      nextIndex += 2;
    } else if (isIndependentVowelSequence(tokens, nextIndex)) {
      break;
    } else {
      text += "্";
      nextIndex += 1;
    }
  }

  return { text, nextIndex };
}

function appendPostbaseSigns(tokens, start, text) {
  let nextIndex = start;
  let result = text;

  while (tokens[nextIndex]) {
    const character = getMappedCharacter(tokens[nextIndex]);
    if (!postbaseSigns.has(character)) break;

    result += character;
    nextIndex += 1;
  }

  return { text: result, nextIndex };
}

export function translateBijoyInput(value) {
  const tokens = tokenizeBijoyInput(value);
  let output = "";
  let index = 0;

  while (index < tokens.length) {
    const sequence = findMultiStrokeCharacter(tokens, index);
    if (sequence) {
      output += sequence.character;
      index += sequence.keys.length;
      continue;
    }

    const mappedCharacter = getMappedCharacter(tokens[index]);

    if (prebaseVowelSigns.has(mappedCharacter)) {
      const signs = [];
      while (tokens[index] && prebaseVowelSigns.has(getMappedCharacter(tokens[index]))) {
        signs.push(getMappedCharacter(tokens[index]));
        index += 1;
      }

      const cluster = readConsonantCluster(tokens, index);
      if (!cluster) {
        output += signs.join("");
        continue;
      }

      index = cluster.nextIndex;
      const finalSign = signs.length - 1;
      if (signs[finalSign] === "ে" && tokens[index]) {
        if (tokens[index].key === "F") {
          signs[finalSign] = "ো";
          index += 1;
        } else if (tokens[index].key === "SHIFT+X") {
          signs[finalSign] = "ৌ";
          index += 1;
        }
      }

      const withPostbaseSigns = appendPostbaseSigns(tokens, index, cluster.text + signs.join(""));
      output += withPostbaseSigns.text;
      index = withPostbaseSigns.nextIndex;
      continue;
    }

    const cluster = readConsonantCluster(tokens, index);
    if (cluster) {
      const withPostbaseSigns = appendPostbaseSigns(tokens, cluster.nextIndex, cluster.text);
      output += withPostbaseSigns.text;
      index = withPostbaseSigns.nextIndex;
      continue;
    }

    output += mappedCharacter || tokens[index].literal;
    index += 1;
  }

  return output;
}
