import { formatKeySequence, getWordKeySequence } from "./bijoy.js";

export function renderTarget(targetText, targetCharacters, typedCharacters) {
  const documentRef = targetText.ownerDocument;
  const fragment = documentRef.createDocumentFragment();

  targetCharacters.forEach((character, index) => {
    const span = documentRef.createElement("span");
    span.textContent = character;

    if (index < typedCharacters.length) {
      span.className = typedCharacters[index] === character ? "correct" : "incorrect";
    } else if (index === typedCharacters.length) {
      span.className = "current";
    }

    fragment.append(span);
  });

  targetText.replaceChildren(fragment);

  const activeCharacter = targetText.querySelector(".current") || targetText.lastElementChild;
  if (!activeCharacter || targetText.scrollWidth <= targetText.clientWidth) return;

  const characterBounds = activeCharacter.getBoundingClientRect();
  const targetBounds = targetText.getBoundingClientRect();
  const padding = 12;

  if (characterBounds.left < targetBounds.left + padding) {
    targetText.scrollBy({
      left: characterBounds.left - targetBounds.left - padding,
      behavior: "smooth"
    });
  } else if (characterBounds.right > targetBounds.right - padding) {
    targetText.scrollBy({
      left: characterBounds.right - targetBounds.right + padding,
      behavior: "smooth"
    });
  }
}

export function renderWordContext(container, targetCharacters, previousWord, nextWord) {
  const documentRef = container.ownerDocument;
  const suggestions = [
    { label: "আগের শব্দ", range: previousWord },
    { label: "পরের শব্দ", range: nextWord }
  ];
  const cards = suggestions
    .filter(({ range }) => range)
    .map(({ label, range }) => {
      const card = documentRef.createElement("div");
      const wordLabel = documentRef.createElement("span");
      const wordValue = documentRef.createElement("span");
      const keyLabel = documentRef.createElement("span");
      const word = targetCharacters.slice(range.start, range.end).join("");
      const { strokes, hasUnmappedCharacter } = getWordKeySequence(targetCharacters, range);

      card.className = "word-context-card";
      wordLabel.className = "word-context-label";
      wordLabel.textContent = label;
      wordValue.className = "word-context-value";
      wordValue.textContent = word;
      keyLabel.className = "word-context-keys";
      keyLabel.textContent = hasUnmappedCharacter || strokes.length === 0
        ? "ম্যাপ নেই"
        : formatKeySequence(strokes, true);
      keyLabel.title = hasUnmappedCharacter || strokes.length === 0
        ? "এই শব্দের জন্য কী ম্যাপ নেই"
        : formatKeySequence(strokes);
      card.append(wordLabel, wordValue, keyLabel);
      return card;
    });

  container.replaceChildren(...cards);
}

export function setKeyboardDisplay(keyboardVisual, keyboardLayoutSwitch, mode) {
  const isBangla = mode === "bangla";
  const isBoth = mode === "both";

  keyboardVisual.classList.toggle("is-bangla", isBangla);
  keyboardVisual.classList.toggle("is-both", isBoth);
  keyboardLayoutSwitch.classList.toggle("is-bangla", isBangla);
  keyboardLayoutSwitch.classList.toggle("is-both", isBoth);
}

export function renderKeyHint(keyboardVisual, keyHint, targetLength, sequence, wordText = "", strokeIndex = 0) {
  const strokes = sequence ? sequence.strokes : [];
  const hasUnmappedCharacter = sequence ? sequence.hasUnmappedCharacter : false;
  const currentStrokeIndex = Math.min(Math.max(strokeIndex, 0), strokes.length);
  const activeKeys = new Set(hasUnmappedCharacter ? [] : strokes[currentStrokeIndex] || []);
  const followingKeys = new Set(hasUnmappedCharacter ? [] : strokes.slice(currentStrokeIndex + 1).flat());
  const keycaps = keyboardVisual.querySelectorAll("[data-key]");

  keycaps.forEach((keycap) => {
    const isActive = activeKeys.has(keycap.dataset.key);
    keycap.classList.toggle("is-current", isActive);
    keycap.classList.toggle("is-following", !isActive && followingKeys.has(keycap.dataset.key));
  });

  const activeKeycap = keyboardVisual.querySelector(".keycap.is-current");
  const keyboardViewport = keyboardVisual.parentElement;
  if (activeKeycap && keyboardViewport.scrollWidth > keyboardViewport.clientWidth) {
    const keyBounds = activeKeycap.getBoundingClientRect();
    const viewportBounds = keyboardViewport.getBoundingClientRect();
    const padding = 8;

    if (keyBounds.left < viewportBounds.left + padding) {
      keyboardViewport.scrollBy({
        left: keyBounds.left - viewportBounds.left - padding,
        behavior: "smooth"
      });
    } else if (keyBounds.right > viewportBounds.right - padding) {
      keyboardViewport.scrollBy({
        left: keyBounds.right - viewportBounds.right + padding,
        behavior: "smooth"
      });
    }
  }

  if (!sequence) {
    keyHint.textContent = targetLength === 0 ? "—" : "সম্পন্ন";
    keyHint.removeAttribute("aria-label");
  } else if (hasUnmappedCharacter || strokes.length === 0) {
    keyHint.textContent = "ম্যাপ নেই";
    keyHint.removeAttribute("aria-label");
  } else {
    const documentRef = keyHint.ownerDocument;
    const fragment = documentRef.createDocumentFragment();

    strokes.forEach((stroke, index) => {
      if (index > 0) {
        const separator = documentRef.createElement("span");
        separator.className = "key-sequence-arrow";
        separator.textContent = "→";
        fragment.append(separator);
      }

      const strokeLabel = documentRef.createElement("span");
      strokeLabel.className = "key-sequence-stroke";
      if (index === currentStrokeIndex) strokeLabel.classList.add("is-current");
      strokeLabel.textContent = formatKeySequence([stroke]);
      fragment.append(strokeLabel);
    });

    keyHint.classList.add("key-sequence");
    keyHint.replaceChildren(fragment);
    keyHint.setAttribute("aria-label", formatKeySequence(strokes));
  }

  const keyboardLabels = keyboardVisual.classList.contains("is-both")
    ? "English keys and Bangla legends"
    : keyboardVisual.classList.contains("is-bangla")
      ? "Bangla legends"
      : "English keys";
  const keyboardDescription = !sequence
    ? targetLength === 0
      ? `Bijoy keyboard with ${keyboardLabels}; waiting for a practice sentence`
      : `Bijoy keyboard with ${keyboardLabels}; practice complete`
    : hasUnmappedCharacter || strokes.length === 0
      ? `Bijoy keyboard with ${keyboardLabels}; no mapped key for the current word`
      : `Bijoy ${keyboardLabels} for ${wordText}: ${keyHint.textContent}`;
  keyboardVisual.setAttribute("aria-label", keyboardDescription);
}
