import { getWordKeySequence, splitGraphemes } from "./bijoy.js";
import {
  renderKeyHint,
  renderTarget,
  renderUpcomingCharacters,
  setKeyboardDisplay
} from "./practice-ui.js";

const banglaDigits = new Intl.NumberFormat("bn-BD", { maximumFractionDigits: 0 });

function getActiveWordRange(targetCharacters, typedCharacters) {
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

    const wordIsCorrect = typedCharacters.length >= end
      && targetCharacters
        .slice(start, end)
        .every((character, offset) => typedCharacters[start + offset] === character);

    if (!wordIsCorrect) return { start, end };
    start = end;
  }

  return null;
}

export function initializePractice() {
  const sampleInput = document.querySelector("#sample-text");
  const practiceInput = document.querySelector("#practice-input");
  const targetText = document.querySelector("#target-text");
  const nextCharacter = document.querySelector("#next-character");
  const keyHint = document.querySelector("#key-hint");
  const keyboardVisual = document.querySelector("#keyboard-visual");
  const keyboardLayoutSwitch = document.querySelector(".keyboard-layout-switch");
  const upcomingCharacters = document.querySelector("#upcoming-characters");
  const progressValue = document.querySelector("#progress-value");
  const accuracyValue = document.querySelector("#accuracy-value");
  const timeValue = document.querySelector("#time-value");
  const progressBar = document.querySelector("#progress-bar");
  const progressTrack = document.querySelector(".progress-track");
  const practiceMessage = document.querySelector("#practice-message");
  const startButton = document.querySelector("#start-button");
  const resetButton = document.querySelector("#reset-button");

  let targetCharacters = [];
  let timerStartedAt = null;
  let timerInterval = null;

  function formatDigits(value) {
    return banglaDigits.format(value);
  }

  function setElapsedTime() {
    const seconds = timerStartedAt === null
      ? 0
      : Math.floor((Date.now() - timerStartedAt) / 1000);
    const minutes = Math.floor(seconds / 60);
    const remainingSeconds = seconds % 60;
    timeValue.textContent = `${formatDigits(minutes).padStart(2, "০")}:${formatDigits(remainingSeconds).padStart(2, "০")}`;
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

  function renderHints(typedCharacters) {
    const activeWord = getActiveWordRange(targetCharacters, typedCharacters);
    const wordText = activeWord
      ? targetCharacters.slice(activeWord.start, activeWord.end).join("")
      : "";
    const wordSequence = activeWord
      ? getWordKeySequence(targetCharacters, activeWord)
      : null;

    nextCharacter.textContent = activeWord
      ? wordText
      : targetCharacters.length === 0 ? "—" : "✓";
    renderKeyHint(keyboardVisual, keyHint, targetCharacters.length, wordSequence, wordText);

    let upcomingStart = activeWord ? activeWord.end : typedCharacters.length;
    while (upcomingStart < targetCharacters.length && /^\s+$/u.test(targetCharacters[upcomingStart])) {
      upcomingStart += 1;
    }

    renderUpcomingCharacters(
      upcomingCharacters,
      targetCharacters.slice(upcomingStart, upcomingStart + 6)
    );
  }

  function updatePractice() {
    const typedCharacters = splitGraphemes(practiceInput.value);
    const comparedLength = Math.min(typedCharacters.length, targetCharacters.length);
    let correctCount = 0;

    for (let index = 0; index < comparedLength; index += 1) {
      if (typedCharacters[index] === targetCharacters[index]) correctCount += 1;
    }

    const progress = targetCharacters.length === 0
      ? 0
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
      stopTimer();
      practiceMessage.textContent = "চমৎকার! বাক্যটি নির্ভুলভাবে শেষ করেছেন।";
      practiceMessage.classList.add("is-complete");
      nextCharacter.textContent = "✓";
      renderKeyHint(keyboardVisual, keyHint, targetCharacters.length, null);
      upcomingCharacters.replaceChildren();
    } else {
      practiceMessage.classList.remove("is-complete");
      practiceMessage.textContent = typedCharacters.length > targetCharacters.length
        ? "নমুনার চেয়ে বেশি টাইপ হয়েছে — অতিরিক্ত অংশ মুছে আবার চেষ্টা করুন।"
        : "বাংলা ইনপুট দিয়ে টাইপ করুন; ভুল অক্ষরগুলো রঙে চিহ্নিত হবে।";
    }
  }

  function resetPractice(focusPracticeInput = true) {
    targetCharacters = splitGraphemes(sampleInput.value.trim());
    practiceInput.value = "";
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

  startButton.addEventListener("click", () => resetPractice());
  resetButton.addEventListener("click", () => resetPractice());
  practiceInput.addEventListener("input", updatePractice);
  sampleInput.addEventListener("input", () => practiceMessage.classList.remove("is-error"));
  keyboardLayoutSwitch.addEventListener("change", (event) => {
    const selectedOption = event.target;
    if (selectedOption.name !== "keyboard-display" || !selectedOption.checked) return;

    setKeyboardDisplay(keyboardVisual, keyboardLayoutSwitch, selectedOption.value);
    updatePractice();
  });

  resetPractice(false);
}
