import { getWordKeySequence, splitGraphemes } from "./bijoy.js";
import { translateBijoyInput } from "./bijoy-input.js";
import {
  renderKeyHint,
  renderTarget,
  renderWordContext,
  setKeyboardDisplay
} from "./practice-ui.js";

const banglaDigits = new Intl.NumberFormat("bn-BD", { maximumFractionDigits: 0 });

function getWordRanges(targetCharacters) {
  const ranges = [];
  let start = 0;

  while (start < targetCharacters.length) {
    while (start < targetCharacters.length && /^\s+$/u.test(targetCharacters[start])) {
      start += 1;
    }

    if (start >= targetCharacters.length) break;

    let end = start;
    while (end < targetCharacters.length && !/^\s+$/u.test(targetCharacters[end])) {
      end += 1;
    }

    ranges.push({ start, end });
    start = end;
  }

  return ranges;
}

function getActiveWordRange(targetCharacters, typedCharacters, wordRanges) {
  for (const range of wordRanges) {
    const wordIsCorrect = typedCharacters.length >= range.end
      && targetCharacters
        .slice(range.start, range.end)
        .every((character, offset) => typedCharacters[range.start + offset] === character);

    if (!wordIsCorrect) return range;
  }

  return null;
}

export function initializePractice() {
  const sampleInput = document.querySelector("#sample-text");
  const practiceInput = document.querySelector("#practice-input");
  const targetText = document.querySelector("#target-text");
  const bijoyInputMode = document.querySelector("#bijoy-input-mode");
  const bijoyPracticeInput = document.querySelector("#bijoy-practice-input");
  const bijoyPreview = document.querySelector("#bijoy-preview");
  const bijoyOutput = document.querySelector("#bijoy-output");
  const bijoyHelp = document.querySelector("#bijoy-help");
  const nextCharacter = document.querySelector("#next-character");
  const keyHint = document.querySelector("#key-hint");
  const keyboardVisual = document.querySelector("#keyboard-visual");
  const keyboardGuide = document.querySelector(".keyboard-guide");
  const keyboardLayoutSwitch = document.querySelector(".keyboard-layout-switch");
  const keyboardStickyToggle = document.querySelector("#keyboard-sticky-toggle");
  const wordContextSuggestions = document.querySelector("#word-context-suggestions");
  const progressValue = document.querySelector("#progress-value");
  const accuracyValue = document.querySelector("#accuracy-value");
  const timeValue = document.querySelector("#time-value");
  const progressBar = document.querySelector("#progress-bar");
  const progressTrack = document.querySelector(".progress-track");
  const practiceMessage = document.querySelector("#practice-message");
  const startButton = document.querySelector("#start-button");
  const resetButton = document.querySelector("#reset-button");
  const changeSampleButton = document.querySelector("#change-sample-button");

  let targetCharacters = [];
  let targetKeySequence = { strokes: [], hasUnmappedCharacter: false };
  let practiceSamples = [];
  let selectedSampleIndex = -1;
  let timerStartedAt = null;
  let timerInterval = null;

  function formatDigits(value) {
    return banglaDigits.format(value);
  }

  function getElapsedTime() {
    const seconds = timerStartedAt === null
      ? 0
      : Math.floor((Date.now() - timerStartedAt) / 1000);
    const minutes = Math.floor(seconds / 60);
    const remainingSeconds = seconds % 60;
    return `${formatDigits(minutes).padStart(2, "০")}:${formatDigits(remainingSeconds).padStart(2, "০")}`;
  }

  function setElapsedTime() {
    timeValue.textContent = getElapsedTime();
  }

  function startTimer() {
    if (timerStartedAt !== null) return;
    timerStartedAt = Date.now();
    timerInterval = window.setInterval(setElapsedTime, 1000);
  }

  function stopTimer() {
    if (timerInterval !== null) {
      window.clearInterval(timerInterval);
      timerInterval = null;
    }
  }

  function getTypedText() {
    if (!bijoyInputMode.checked) return practiceInput.value;

    const translatedText = translateBijoyInput(bijoyPracticeInput.value);
    bijoyOutput.value = translatedText || "—";
    return translatedText;
  }

  function renderHints(typedCharacters) {
    const wordRanges = getWordRanges(targetCharacters);
    const activeWord = getActiveWordRange(targetCharacters, typedCharacters, wordRanges);
    const activeWordIndex = activeWord
      ? wordRanges.findIndex(({ start }) => start === activeWord.start)
      : -1;
    const previousWord = activeWordIndex > 0 ? wordRanges[activeWordIndex - 1] : null;
    const nextWord = activeWordIndex >= 0 ? wordRanges[activeWordIndex + 1] || null : null;
    const wordText = activeWord
      ? targetCharacters.slice(activeWord.start, activeWord.end).join("")
      : "";
    const wordSequence = activeWord
      ? getWordKeySequence(targetCharacters, activeWord)
      : null;
    const typedTargetIndex = Math.min(typedCharacters.length, targetCharacters.length);
    const isWaitingForSpace = activeWord
      && typedTargetIndex < activeWord.start
      && /^\s+$/u.test(targetCharacters[typedTargetIndex] || "");
    const keyHintSequence = isWaitingForSpace
      ? getWordKeySequence(targetCharacters, {
        start: typedTargetIndex,
        end: activeWord.start
      })
      : wordSequence;
    const keyHintLabel = isWaitingForSpace ? "Space" : wordText;
    const precedingKeyCount = activeWord
      ? getWordKeySequence(targetCharacters, {
        start: 0,
        end: isWaitingForSpace ? typedTargetIndex : activeWord.start
      }).strokes.length
      : 0;
    const typedKeyCount = Array.from(bijoyPracticeInput.value).length;
    let typedCharacterEnd = activeWord ? activeWord.start : 0;

    while (
      activeWord
      && typedCharacterEnd < activeWord.end
      && typedCharacterEnd < typedCharacters.length
      && typedCharacters[typedCharacterEnd] === targetCharacters[typedCharacterEnd]
    ) {
      typedCharacterEnd += 1;
    }

    const typedCharacterKeyCount = activeWord
      ? getWordKeySequence(targetCharacters, {
        start: activeWord.start,
        end: typedCharacterEnd
      }).strokes.length
      : 0;
    const currentStrokeIndex = bijoyInputMode.checked
      ? typedKeyCount - precedingKeyCount
      : isWaitingForSpace ? 0 : typedCharacterKeyCount;

    nextCharacter.textContent = activeWord
      ? wordText
      : targetCharacters.length === 0 ? "—" : "✓";
    renderKeyHint(keyboardVisual, keyHint, targetCharacters.length, keyHintSequence, keyHintLabel, currentStrokeIndex);
    renderWordContext(wordContextSuggestions, targetCharacters, previousWord, nextWord);
  }

  function updatePractice() {
    const typedCharacters = splitGraphemes(getTypedText());
    const comparedLength = Math.min(typedCharacters.length, targetCharacters.length);
    let correctCount = 0;

    for (let index = 0; index < comparedLength; index += 1) {
      if (typedCharacters[index] === targetCharacters[index]) correctCount += 1;
    }

    const usesBijoyKeyProgress = bijoyInputMode.checked
      && !targetKeySequence.hasUnmappedCharacter
      && targetKeySequence.strokes.length > 0;
    const progress = targetCharacters.length === 0
      ? 0
      : usesBijoyKeyProgress
        ? Math.min(100, Math.floor((Array.from(bijoyPracticeInput.value).length / targetKeySequence.strokes.length) * 100))
        : Math.min(100, Math.floor((typedCharacters.length / targetCharacters.length) * 100));
    const accuracy = typedCharacters.length === 0
      ? null
      : Math.round((correctCount / typedCharacters.length) * 100);

    progressValue.textContent = `${formatDigits(progress)}%`;
    accuracyValue.textContent = accuracy === null ? "—" : `${formatDigits(accuracy)}%`;
    progressBar.style.width = `${progress}%`;
    progressTrack.setAttribute("aria-valuenow", String(progress));
    renderTarget(targetText, targetCharacters, typedCharacters);
    renderHints(typedCharacters);

    if (typedCharacters.length > 0) startTimer();

    const isComplete = targetCharacters.length > 0
      && typedCharacters.length === targetCharacters.length
      && correctCount === targetCharacters.length;

    if (isComplete) {
      setElapsedTime();
      stopTimer();
      practiceMessage.textContent = `চমৎকার! সময় ${timeValue.textContent}। পরের বাক্য নিতে “নতুন বাক্য” চাপুন।`;
      practiceMessage.classList.add("is-complete");
      nextCharacter.textContent = "✓";
      renderKeyHint(keyboardVisual, keyHint, targetCharacters.length, null);
    } else {
      practiceMessage.classList.remove("is-complete");
      practiceMessage.textContent = typedCharacters.length > targetCharacters.length
        ? "নমুনার চেয়ে বেশি টাইপ হয়েছে — অতিরিক্ত অংশ মুছে আবার চেষ্টা করুন।"
        : bijoyInputMode.checked
          ? "Bijoy key দিয়ে টাইপ করুন; বাংলা আউটপুটের ভুলগুলো রঙে চিহ্নিত হবে।"
          : "বাংলা ইনপুট দিয়ে টাইপ করুন; ভুল অক্ষরগুলো রঙে চিহ্নিত হবে।";
    }
  }

  function resetPractice(focusPracticeInput = true) {
    targetCharacters = splitGraphemes(sampleInput.value.trim());
    targetKeySequence = getWordKeySequence(targetCharacters, { start: 0, end: targetCharacters.length });
    practiceInput.value = "";
    bijoyPracticeInput.value = "";
    bijoyOutput.value = "—";
    timerStartedAt = null;
    stopTimer();
    setElapsedTime();
    updatePractice();

    if (targetCharacters.length === 0) {
      practiceMessage.textContent = "অনুশীলন শুরু করতে একটি বাক্য লিখুন।";
      practiceMessage.classList.add("is-error");
      sampleInput.focus();
      return;
    }

    if (focusPracticeInput) practiceInput.focus();
  }

  async function loadPracticeSamples() {
    try {
      const response = await fetch(new URL("../data/practice-samples.json", import.meta.url));
      if (!response.ok) {
        throw new Error(`Practice samples request failed with status ${response.status}`);
      }

      const dataset = await response.json();
      const hasValidSamples = dataset
        && dataset.schemaVersion === 1
        && dataset.language === "bn"
        && Array.isArray(dataset.samples)
        && dataset.samples.length > 0
        && dataset.samples.every((sample) => sample
          && typeof sample.id === "string"
          && typeof sample.difficulty === "string"
          && typeof sample.topic === "string"
          && typeof sample.text === "string"
          && sample.text.trim().length > 0
          && Array.isArray(sample.focus));

      if (!hasValidSamples) {
        throw new Error("Practice samples dataset has an invalid format");
      }

      practiceSamples = dataset.samples;
      changeSampleButton.disabled = false;
    } catch (error) {
      console.error("Unable to load practice samples.", error);
      changeSampleButton.textContent = "নমুনা লোড হয়নি";
      changeSampleButton.title = "নমুনা লোড করা যায়নি। নিজের বাক্য লিখে অনুশীলন করুন।";
    }
  }

  startButton.addEventListener("click", () => resetPractice());
  resetButton.addEventListener("click", () => resetPractice());
  changeSampleButton.addEventListener("click", () => {
    if (practiceSamples.length === 0) return;

    selectedSampleIndex = (selectedSampleIndex + 1) % practiceSamples.length;
    sampleInput.value = practiceSamples[selectedSampleIndex].text;
    resetPractice(false);
  });
  bijoyInputMode.addEventListener("change", () => {
    const useBijoyInput = bijoyInputMode.checked;
    practiceInput.hidden = useBijoyInput;
    bijoyPreview.hidden = !useBijoyInput;
    bijoyHelp.hidden = !useBijoyInput;
    timerStartedAt = null;
    stopTimer();
    setElapsedTime();
    updatePractice();
    (useBijoyInput ? bijoyPracticeInput : practiceInput).focus();
  });
  practiceInput.addEventListener("input", updatePractice);
  bijoyPracticeInput.addEventListener("input", updatePractice);
  sampleInput.addEventListener("input", () => practiceMessage.classList.remove("is-error"));
  keyboardLayoutSwitch.addEventListener("change", (event) => {
    const selectedOption = event.target;
    if (selectedOption.name !== "keyboard-display" || !selectedOption.checked) return;

    setKeyboardDisplay(keyboardVisual, keyboardLayoutSwitch, selectedOption.value);
    updatePractice();
  });
  keyboardStickyToggle.addEventListener("change", () => {
    keyboardGuide.classList.toggle("is-sticky", keyboardStickyToggle.checked);
  });

  keyboardGuide.classList.toggle("is-sticky", keyboardStickyToggle.checked);
  resetPractice(false);
  loadPracticeSamples();
}
