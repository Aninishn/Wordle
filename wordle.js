// ===== WORDLE.JS – FINAL VERSION =====

var height = 6; // number of guesses
var width = 5;  // word length

var row = 0;
var col = 0;
var gameOver = false;

// These will be loaded dynamically
let ANSWERS = [];
let ALL_GUESSES_SET = new Set();
let word = "";

// Load word lists before game starts
window.onload = async function () {
  await loadWordLists();
  initialize();
};

// Load answers from words.js and guesses from allowed-guesses.txt
async function loadWordLists() {
  // Load answers from words.js
  ANSWERS = (wordList || [])
    .map(w => String(w).toLowerCase().trim())
    .filter(w => /^[a-z]{5}$/.test(w));

  // Load allowed guesses from file
  try {
    const res = await fetch("allowed-guesses.txt");
    const text = await res.text();

    const guessesFromFile = text
      .split(/\r?\n/)
      .map(w => w.toLowerCase().trim())
      .filter(w => /^[a-z]{5}$/.test(w));

    // All answers must also be valid guesses
    ALL_GUESSES_SET = new Set([...guessesFromFile, ...ANSWERS]);

    console.log("Loaded answers:", ANSWERS.length);
    console.log("Loaded allowed guesses:", ALL_GUESSES_SET.size);

  } catch (err) {
    console.error("Could not load allowed-guesses.txt", err);
    alert("Run this project using Live Server so fetch() can load files.");
  }

  // Pick secret word AFTER lists are ready
  word = ANSWERS[Math.floor(Math.random() * ANSWERS.length)].toUpperCase();
  console.log("Secret word:", word);
}

// ===== GAME INITIALIZATION =====

function initialize() {
  buildBoard();
  buildKeyboard();

  // Listen for physical keyboard input
  window.addEventListener("keydown", processInput);
}

// Create empty board tiles
function buildBoard() {
  const board = document.getElementById("board");
  board.innerHTML = "";

  for (let r = 0; r < height; r++) {
    for (let c = 0; c < width; c++) {
      const tile = document.createElement("span");
      tile.id = `${r}-${c}`;
      tile.classList.add("tile");
      tile.innerText = "";
      board.appendChild(tile);
    }
  }
}

// Build on-screen keyboard
function buildKeyboard() {
  const keyboard = [
    ["Q","W","E","R","T","Y","U","I","O","P"],
    ["A","S","D","F","G","H","J","K","L"],
    ["Enter","Z","X","C","V","B","N","M","⌫"],
  ];

  const keyboardContainer = document.getElementById("keyboard");
  keyboardContainer.innerHTML = "";

  for (let i = 0; i < keyboard.length; i++) {
    const currRow = keyboard[i];
    const keyboardRow = document.createElement("div");
    keyboardRow.classList.add("keyboard-row");

    for (let j = 0; j < currRow.length; j++) {
      const keyTile = document.createElement("div");
      const key = currRow[j];
      keyTile.innerText = key;

      if (key === "Enter") {
        keyTile.id = "Enter";
        keyTile.classList.add("key", "wide");
      } else if (key === "⌫") {
        keyTile.id = "Backspace";
        keyTile.classList.add("key", "wide");
      } else {
        keyTile.id = "Key" + key;
        keyTile.classList.add("key");
      }

      keyTile.addEventListener("click", function () {
        processInput({ code: this.id });
      });

      keyboardRow.appendChild(keyTile);
    }

    keyboardContainer.appendChild(keyboardRow);
  }
}

// ===== INPUT HANDLING =====

function processInput(e) {
  if (gameOver) return;

  const code = e.code;

  // Letter input
  if (code >= "KeyA" && code <= "KeyZ") {
    if (col < width) {
      const currTile = document.getElementById(`${row}-${col}`);
      if (currTile.innerText === "") {
        currTile.innerText = code[3]; // A-Z
        col++;
      }
    }
    return;
  }

  // Backspace
  if (code === "Backspace") {
    if (col > 0) {
      col--;
      const currTile = document.getElementById(`${row}-${col}`);
      currTile.innerText = "";
    }
    return;
  }

  // Enter
  if (code === "Enter") {
    if (col < width) {
      setMessage("Not enough letters");
      shakeRow(row);
      return;
    }
    update();
  }
}

// ===== UI HELPERS =====

function setMessage(text) {
  const el = document.getElementById("answer");
  if (!el) return;

  el.innerText = text;

  if (text === "Not enough letters" || text === "Not in word list") {
    setTimeout(() => {
      if (el.innerText === text) el.innerText = "";
    }, 1200);
  }
}

function getRowGuess(r) {
  let guess = "";
  for (let c = 0; c < width; c++) {
    guess += document.getElementById(`${r}-${c}`).innerText;
  }
  return guess.toLowerCase();
}

function clearRow(r) {
  for (let c = 0; c < width; c++) {
    const tile = document.getElementById(`${r}-${c}`);
    tile.innerText = "";
    tile.classList.remove("correct", "present", "absent", "flipped");
  }
  col = 0;
}

function shakeRow(r) {
  for (let c = 0; c < width; c++) {
    const tile = document.getElementById(`${r}-${c}`);
    tile.classList.add("invalid-guess-shake");
    setTimeout(() => tile.classList.remove("invalid-guess-shake"), 600);
  }
}

// ===== MAIN GAME LOGIC =====

function update() {
  setMessage("");

  const guess = getRowGuess(row);

  // Strict Wordle rule: must be in allowed guesses
  if (!ALL_GUESSES_SET.has(guess)) {
    setMessage("Not in word list");
    shakeRow(row);
    clearRow(row);
    return;
  }

  const guessUpper = guess.toUpperCase();

  // Get tiles for this row
  const guessTiles = [];
  for (let c = 0; c < width; c++) {
    guessTiles.push(document.getElementById(`${row}-${c}`));
  }

  // Build letter counts for secret word
  const letterCount = {};
  for (let i = 0; i < word.length; i++) {
    const ch = word[i];
    letterCount[ch] = (letterCount[ch] || 0) + 1;
  }

  let correct = 0;

  // PASS 1: Green letters
  for (let c = 0; c < width; c++) {
    const tile = guessTiles[c];
    const letter = tile.innerText;

    if (word[c] === letter) {
      tile.classList.add("correct");
      setKeyColor(letter, "correct");
      letterCount[letter]--;
      correct++;
    }
  }

  // PASS 2: Yellow and gray letters
  for (let c = 0; c < width; c++) {
    const tile = guessTiles[c];
    const letter = tile.innerText;

    if (tile.classList.contains("correct")) continue;

    if (letterCount[letter] > 0) {
      tile.classList.add("present");
      setKeyColor(letter, "present");
      letterCount[letter]--;
    } else {
      tile.classList.add("absent");
      setKeyColor(letter, "absent");
    }
  }

  // Flip animation
  for (let c = 0; c < width; c++) {
    setTimeout(() => {
      guessTiles[c].classList.remove("flipped");
      void guessTiles[c].offsetWidth;
      guessTiles[c].classList.add("flipped");
    }, c * 150);
  }

  row++;
  col = 0;

  if (correct === width) {
    gameOver = true;
    setMessage("You Win! 🎉");
    return;
  }

  if (row === height) {
    gameOver = true;
    setMessage(`Game Over! Word: ${word}`);
  }
}

// ===== KEYBOARD COLORING =====

function setKeyColor(letter, status) {
  const keyTile = document.getElementById("Key" + letter);
  if (!keyTile) return;

  if (status === "correct") {
    keyTile.classList.remove("present", "absent");
    keyTile.classList.add("correct");
    return;
  }

  if (status === "present") {
    if (!keyTile.classList.contains("correct")) {
      keyTile.classList.remove("absent");
      keyTile.classList.add("present");
    }
    return;
  }

  if (status === "absent") {
    if (
      !keyTile.classList.contains("correct") &&
      !keyTile.classList.contains("present")
    ) {
      keyTile.classList.add("absent");
    }
  }
}