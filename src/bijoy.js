const bijoyKeyMap = {
  "!": [["SHIFT", "1"]],
  "\"": [["SHIFT", "'"]],
  "#": [["SHIFT", "3"]],
  "%": [["SHIFT", "5"]],
  "'": [["'"]],
  "(": [["SHIFT", "9"]],
  ")": [["SHIFT", "0"]],
  "+": [["SHIFT", "="]],
  ",": [[","]],
  "-": [["-"]],
  ".": [["."]],
  "/": [["/"]],
  ";": [[";"]],
  ":": [["SHIFT", ";"]],
  "<": [["SHIFT", ","]],
  "=": [["="]],
  ">": [["SHIFT", "."]],
  "?": [["SHIFT", "/"]],
  "@": [["SHIFT", "2"]],
  "[": [["["]],
  "]": [["]"]],
  "_": [["SHIFT", "-"]],
  "{": [["SHIFT", "["]],
  "}": [["SHIFT", "]"]],
  "~": [["SHIFT", "`"]],
  "÷": [["SHIFT", "6"]],
  "×": [["SHIFT", "8"]],
  "০": [["0"]],
  "১": [["1"]],
  "২": [["2"]],
  "৩": [["3"]],
  "৪": [["4"]],
  "৫": [["5"]],
  "৬": [["6"]],
  "৭": [["7"]],
  "৮": [["8"]],
  "৯": [["9"]],
  "অ": [["SHIFT", "F"]],
  "আ": [["G"], ["F"]],
  "ই": [["G"], ["D"]],
  "ঈ": [["G"], ["SHIFT", "D"]],
  "উ": [["G"], ["S"]],
  "ঊ": [["G"], ["SHIFT", "S"]],
  "ঋ": [["G"], ["A"]],
  "এ": [["G"], ["C"]],
  "ঐ": [["G"], ["SHIFT", "C"]],
  "ও": [["X"]],
  "ঔ": [["G"], ["SHIFT", "X"]],
  "া": [["F"]],
  "ি": [["D"]],
  "ী": [["SHIFT", "D"]],
  "ু": [["S"]],
  "ূ": [["SHIFT", "S"]],
  "ৃ": [["A"]],
  "ে": [["C"]],
  "ৈ": [["SHIFT", "C"]],
  "ো": [["C"], ["F"]],
  "ৌ": [["C"], ["SHIFT", "X"]],
  "ৗ": [["SHIFT", "X"]],
  "্": [["G"]],
  "ক": [["J"]],
  "খ": [["SHIFT", "J"]],
  "গ": [["O"]],
  "ঘ": [["SHIFT", "O"]],
  "ঙ": [["Q"]],
  "চ": [["Y"]],
  "ছ": [["SHIFT", "Y"]],
  "জ": [["U"]],
  "ঝ": [["SHIFT", "U"]],
  "ঞ": [["SHIFT", "I"]],
  "ট": [["T"]],
  "ঠ": [["SHIFT", "T"]],
  "ড": [["E"]],
  "ঢ": [["SHIFT", "E"]],
  "ণ": [["SHIFT", "B"]],
  "ত": [["K"]],
  "থ": [["SHIFT", "K"]],
  "দ": [["L"]],
  "ধ": [["SHIFT", "L"]],
  "ন": [["B"]],
  "প": [["R"]],
  "ফ": [["SHIFT", "R"]],
  "ব": [["H"]],
  "ভ": [["SHIFT", "H"]],
  "ম": [["M"]],
  "য": [["W"]],
  "র": [["V"]],
  "ল": [["SHIFT", "V"]],
  "শ": [["SHIFT", "M"]],
  "ষ": [["SHIFT", "N"]],
  "স": [["N"]],
  "হ": [["I"]],
  "৳": [["SHIFT", "4"]],
  "ৎ": [["BACKSLASH"]],
  "ং": [["SHIFT", "Q"]],
  "ঁ": [["SHIFT", "7"]],
  "ঃ": [["SHIFT", "BACKSLASH"]],
  "।": [["SHIFT", "G"]]
};

const bijoyGraphemeKeyMap = {
  "ড়": [["P"]],
  "ঢ়": [["SHIFT", "P"]],
  "য়": [["SHIFT", "W"]]
};

const segmenter = typeof Intl.Segmenter === "function"
  ? new Intl.Segmenter("bn", { granularity: "grapheme" })
  : null;

export function splitGraphemes(value) {
  const normalized = value.normalize("NFC");
  return segmenter
    ? Array.from(segmenter.segment(normalized), ({ segment }) => segment)
    : Array.from(normalized);
}

export function getKeySequence(character) {
  const leadingStrokes = [];
  const mainStrokes = [];
  const trailingStrokes = [];
  let hasUnmappedCharacter = false;
  const parts = Array.from((character || "").normalize("NFC"));

  for (let index = 0; index < parts.length; index += 1) {
    const part = parts[index];

    if (part === "ি" || part === "ে" || part === "ৈ") {
      leadingStrokes.push(...bijoyKeyMap[part]);
      continue;
    }

    if (part === "ো") {
      leadingStrokes.push(["C"]);
      trailingStrokes.push(["F"]);
      continue;
    }

    if (part === "ৌ") {
      leadingStrokes.push(["C"]);
      trailingStrokes.push(["SHIFT", "X"]);
      continue;
    }

    const graphemeStrokes = parts[index + 1]
      ? bijoyGraphemeKeyMap[part + parts[index + 1]]
      : null;
    if (graphemeStrokes) {
      mainStrokes.push(...graphemeStrokes);
      index += 1;
      continue;
    }

    const mappedStrokes = part === " "
      ? [["SPACE"]]
      : bijoyKeyMap[part];

    if (mappedStrokes) {
      mainStrokes.push(...mappedStrokes);
    } else {
      hasUnmappedCharacter = true;
    }
  }

  return {
    strokes: [...leadingStrokes, ...mainStrokes, ...trailingStrokes],
    hasUnmappedCharacter
  };
}

export function getWordKeySequence(targetCharacters, range) {
  const strokes = [];
  let hasUnmappedCharacter = false;

  for (let index = range.start; index < range.end; index += 1) {
    const characterSequence = getKeySequence(targetCharacters[index]);
    strokes.push(...characterSequence.strokes);
    hasUnmappedCharacter ||= characterSequence.hasUnmappedCharacter;
  }

  return { strokes, hasUnmappedCharacter };
}

export function getBijoyCharacterSequences() {
  const characters = new Set([
    ...Object.keys(bijoyKeyMap),
    ...Object.keys(bijoyGraphemeKeyMap)
  ]);

  return Array.from(characters, (character) => ({
    character,
    strokes: getKeySequence(character).strokes
  }));
}

export function formatKeySequence(strokes, compact = false) {
  const arrow = compact ? "→" : " → ";
  return strokes
    .map((stroke) => stroke.map((key) => {
      if (key === "SPACE") return "Space";
      if (key === "SHIFT") return "Shift";
      if (key === "BACKSLASH") return "\\";
      return key;
    }).join(" + "))
    .join(arrow);
}
