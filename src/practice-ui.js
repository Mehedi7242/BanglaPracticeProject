import { formatKeySequence, getKeySequence } from "./bijoy.js";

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
}

export function renderUpcomingCharacters(container, characters) {
  const documentRef = container.ownerDocument;
  const items = characters.map((character) => {
    const item = documentRef.createElement("div");
    const characterLabel = documentRef.createElement("span");
    const keyLabel = documentRef.createElement("span");
    const { strokes, hasUnmappedCharacter } = getKeySequence(character);

    item.className = "upcoming-key-card";
    characterLabel.className = "upcoming-character-value";
    characterLabel.textContent = character;
    keyLabel.className = "upcoming-key-value";
    keyLabel.textContent = hasUnmappedCharacter || strokes.length === 0
      ? "ম্যাপ নেই"
      : formatKeySequence(strokes, true);
    keyLabel.title = hasUnmappedCharacter || strokes.length === 0
      ? "এই অক্ষরের জন্য কী ম্যাপ নেই"
      : formatKeySequence(strokes);
    item.append(characterLabel, keyLabel);
    return item;
  });

  container.replaceChildren(...items);
}

export function setKeyboardDisplay(keyboardVisual, keyboardLayoutSwitch, mode) {
  const isBangla = mode === "bangla";
  const isBoth = mode === "both";

  keyboardVisual.classList.toggle("is-bangla", isBangla);
  keyboardVisual.classList.toggle("is-both", isBoth);
  keyboardLayoutSwitch.classList.toggle("is-bangla", isBangla);
  keyboardLayoutSwitch.classList.toggle("is-both", isBoth);
}

export function renderKeyHint(keyboardVisual, keyHint, targetLength, sequence, wordText = "") {
  const strokes = sequence ? sequence.strokes : [];
  const hasUnmappedCharacter = sequence ? sequence.hasUnmappedCharacter : false;
  const activeKeys = new Set(hasUnmappedCharacter ? [] : strokes[0] || []);
  const followingKeys = new Set(hasUnmappedCharacter ? [] : strokes.slice(1).flat());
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
  } else if (hasUnmappedCharacter || strokes.length === 0) {
    keyHint.textContent = "ম্যাপ নেই";
  } else {
    keyHint.textContent = formatKeySequence(strokes);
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
