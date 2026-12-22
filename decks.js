const starterDeck = [
  { question: "What does HTML stand for?", options: ["HyperText Markup Language", "HighTech Modern Language", "Home Tool Markup Language", "Hyperlink and Text Management"], correct: 0 },
  { question: "Which CSS property changes the text color of an element?", options: ["font-style", "background-color", "color", "text-align"], correct: 2 },
  { question: "What is the capital city of Zambia?", options: ["Ndola", "Livingstone", "Kitwe", "Lusaka"], correct: 3 },
  { question: "Which part of a computer is considered its 'brain'?", options: ["RAM", "CPU (Central Processing Unit)", "Hard Drive", "Monitor"], correct: 1 }
];

let decks = JSON.parse(localStorage.getItem("kabasoDecks")) || { "General Starter Deck": starterDeck };
let currentDeckName = localStorage.getItem("kabasoCurrentDeck") || Object.keys(decks)[0];
if (!decks[currentDeckName]) currentDeckName = Object.keys(decks)[0];

function saveDecks() {
  localStorage.setItem("kabasoDecks", JSON.stringify(decks));
  localStorage.setItem("kabasoCurrentDeck", currentDeckName);
}

function getStudyData() {
  return decks[currentDeckName] || [];
}

function renderDeckSelector() {
  const select = document.getElementById("deck-select");
  select.innerHTML = "";
  Object.keys(decks).forEach(name => {
    const opt = document.createElement("option");
    opt.value = name;
    opt.textContent = name + " (" + decks[name].length + ")";
    if (name === currentDeckName) opt.selected = true;
    select.appendChild(opt);
  });
}

function switchDeck(name) {
  currentDeckName = name;
  saveDecks();
  cardIndex = 0;
  showingAnswer = false;
  startQuiz();
  renderCard();
}

function createNewDeck() {
  const name = prompt("Enter a name for your new study deck (e.g., Grade 12 Biology):");
  if (!name || !name.trim()) return;
  const cleanName = name.trim();
  if (!decks[cleanName]) decks[cleanName] = [];
  currentDeckName = cleanName;
  saveDecks();
  renderDeckSelector();
  switchDeck(cleanName);
}

function deleteCurrentDeck() {
  const names = Object.keys(decks);
  if (names.length <= 1) {
    alert("You must keep at least one deck! Create another deck first before deleting this one.");
    return;
  }
  if (!confirm('Delete "' + currentDeckName + '" permanently?')) return;
  delete decks[currentDeckName];
  currentDeckName = Object.keys(decks)[0];
  saveDecks();
  renderDeckSelector();
  switchDeck(currentDeckName);
}
