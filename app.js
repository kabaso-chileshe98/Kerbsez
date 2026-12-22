window.addEventListener("DOMContentLoaded", () => {
  renderDeckSelector();

  const pdfScript = document.createElement("script");
  pdfScript.src = ["https://", "cdnjs.cloudflare.", "com/ajax/libs/pdf.js/3.11.174/pdf.min.js"].join("");
  pdfScript.onload = () => {
    pdfjsLib.GlobalWorkerOptions.workerSrc = ["https://", "cdnjs.cloudflare.", "com/ajax/libs/pdf.js/3.11.174/pdf.worker.min.js"].join("");
  };
  document.head.appendChild(pdfScript);

  const mammothScript = document.createElement("script");
  mammothScript.src = ["https://", "cdnjs.cloudflare.", "com/ajax/libs/mammoth/1.6.0/mammoth.browser.min.js"].join("");
  document.head.appendChild(mammothScript);
});

function switchTab(tabId, btn) {
  document.querySelectorAll(".section").forEach(sec => sec.classList.remove("active"));
  document.querySelectorAll(".tab-btn").forEach(b => b.classList.remove("active"));
  document.getElementById(tabId).classList.add("active");
  btn.classList.add("active");
  if (tabId === "flashcards") renderCard();
  if (tabId === "quiz") startQuiz();
}

let currentQ = 0, score = 0, answered = false;

function startQuiz() {
  currentQ = 0;
  score = 0;
  showQuestion();
}

function showQuestion() {
  answered = false;
  const container = document.getElementById("quiz-container");
  const data = getStudyData();
  if (data.length === 0) {
    container.innerHTML = '<div class="score-box"><h2>This deck is empty!</h2><p>Use <strong>Generate with AI</strong> or <strong>+ Add Manual</strong> to add questions to <strong>' + currentDeckName + '</strong>.</p></div>';
    return;
  }
  const item = data[currentQ];
  container.innerHTML =
    '<div class="quiz-progress">Question ' + (currentQ + 1) + ' of ' + data.length + ' | Score: ' + score + '</div>' +
    '<h2 class="quiz-question">' + item.question + '</h2>' +
    '<div class="options-list" id="options-list"></div>' +
    '<div style="margin-top: 20px; text-align: right;">' +
    '<button class="btn" id="next-btn" onclick="nextQuestion()" style="display: none;">Next Question &rarr;</button></div>';

  const optionsList = document.getElementById("options-list");
  item.options.forEach((optText, index) => {
    const btn = document.createElement("button");
    btn.className = "option-btn";
    btn.textContent = optText;
    btn.onclick = () => checkAnswer(index, btn);
    optionsList.appendChild(btn);
  });
}

function checkAnswer(selectedIndex, clickedBtn) {
  if (answered) return;
  answered = true;
  const correctIndex = getStudyData()[currentQ].correct;
  document.querySelectorAll(".option-btn").forEach((btn, idx) => {
    btn.disabled = true;
    if (idx === correctIndex) btn.classList.add("correct");
  });
  if (selectedIndex === correctIndex) score++;
  else clickedBtn.classList.add("wrong");
  document.getElementById("next-btn").style.display = "inline-block";
}

function nextQuestion() {
  currentQ++;
  if (currentQ < getStudyData().length) showQuestion();
  else showResults();
}

function showResults() {
  const total = getStudyData().length;
  const percent = Math.round((score / total) * 100);
  const message = percent >= 70 ? "Great job! You know this material well." : "Keep practicing with the flashcards and try again!";
  document.getElementById("quiz-container").innerHTML =
    '<div class="score-box"><h2>Quiz Complete!</h2>' +
    '<div class="score-big">' + score + ' / ' + total + ' (' + percent + '%)</div>' +
    '<p>' + message + '</p>' +
    '<button class="btn" onclick="startQuiz()" style="margin-top: 15px;">Restart Quiz</button></div>';
}

let cardIndex = 0, showingAnswer = false;

function renderCard() {
  const data = getStudyData();
  if (data.length === 0) {
    document.getElementById("card-side-label").textContent = "Empty Deck";
    document.getElementById("card-text").textContent = "Add questions to this deck first!";
    document.getElementById("card-counter").textContent = "0 / 0";
    return;
  }
  const item = data[cardIndex];
  document.getElementById("card-side-label").textContent = showingAnswer ? "Answer" : "Question";
  document.getElementById("card-text").textContent = showingAnswer ? item.options[item.correct] : item.question;
  document.getElementById("card-counter").textContent = (cardIndex + 1) + " / " + data.length;
}

function flipCard() { if (getStudyData().length > 0) { showingAnswer = !showingAnswer; renderCard(); } }
function nextCard() { const len = getStudyData().length; if (len > 0) { cardIndex = (cardIndex + 1) % len; showingAnswer = false; renderCard(); } }
function prevCard() { const len = getStudyData().length; if (len > 0) { cardIndex = (cardIndex - 1 + len) % len; showingAnswer = false; renderCard(); } }

function addCustomQuestion(e) {
  e.preventDefault();
  decks[currentDeckName].push({
    question: document.getElementById("new-q").value,
    options: [document.getElementById("opt-0").value, document.getElementById("opt-1").value, document.getElementById("opt-2").value, document.getElementById("opt-3").value],
    correct: parseInt(document.getElementById("correct-opt").value)
  });
  saveDecks();
  renderDeckSelector();
  e.target.reset();
  alert('Added to "' + currentDeckName + '"!');
}

async function handleFileUpload(e) {
  const file = e.target.files[0];
  if (!file) return;
  const fileStatus = document.getElementById("file-status");
  const notesBox = document.getElementById("study-notes");
  const deckNameBox = document.getElementById("ai-deck-name");
  const fileName = file.name.toLowerCase();
  fileStatus.textContent = "Reading " + file.name + "...";

  if (!deckNameBox.value.trim()) deckNameBox.value = file.name.replace(/\.[^/.]+$/, "");

  try {
    let extractedText = "";
    if (fileName.endsWith(".txt")) {
      extractedText = await file.text();
    } else if (fileName.endsWith(".pdf")) {
      if (!window.pdfjsLib) throw new Error("PDF reader is still loading—please wait 2 seconds and try again.");
      const arrayBuffer = await file.arrayBuffer();
      const pdf = await pdfjsLib.getDocument({ data: arrayBuffer }).promise;
      for (let i = 1; i <= pdf.numPages; i++) {
        const page = await pdf.getPage(i);
        const content = await page.getTextContent();
        extractedText += content.items.map(item => item.str).join(" ") + "\n\n";
      }
    } else if (fileName.endsWith(".docx")) {
      if (!window.mammoth) throw new Error("Word reader is still loading—please wait 2 seconds and try again.");
      const arrayBuffer = await file.arrayBuffer();
      const result = await mammoth.extractRawText({ arrayBuffer: arrayBuffer });
      extractedText = result.value;
    } else {
      throw new Error("Unsupported file type. Please upload .pdf, .docx, or .txt");
    }

    extractedText = extractedText.trim();
    if (!extractedText) throw new Error("No readable text found in this file.");
        window.fullExtractedText = extractedText;
    if (extractedText.length > 12000) {
      fileStatus.textContent = "Loaded full document (" + extractedText.length + " characters) from " + file.name + ". Ready!";
      notesBox.value = extractedText.slice(0, 12000);
    } else {
      fileStatus.textContent = "Successfully extracted text from " + file.name + "!";
      notesBox.value = extractedText;
    }
      extractedText = extractedText.slice(0, 12000);
      fileStatus.textContent = "Loaded first 12,000 characters from " + file.name + ". Ready!";
    } else {
      fileStatus.textContent = "Successfully extracted text from " + file.name + "!";
    }
    notesBox.value = extractedText;
  } catch (err) {
    fileStatus.textContent = "File error: " + err.message;
  }
}

async function generateWithAI(e) {
  e.preventDefault();
  let notes = document.getElementById("study-notes").value.trim();
  const topic = document.getElementById("ai-topic").value.trim();
  const count = document.getElementById("num-questions").value;
  const mode = document.getElementById("deck-mode").value;
  const customDeck = document.getElementById("ai-deck-name").value.trim();
  const statusEl = document.getElementById("ai-status");
  const btn = document.getElementById("ai-btn");

  if (!notes && !topic) {
    statusEl.textContent = "Please upload/paste notes OR enter a specific topic!";
    return;
  }

  // If a full PDF was uploaded and a topic is given, jump to where that topic appears
  if (window.fullExtractedText && topic) {
    const idx = window.fullExtractedText.toLowerCase().indexOf(topic.toLowerCase());
    if (idx !== -1) {
      const start = Math.max(0, idx - 500);
      notes = window.fullExtractedText.slice(start, start + 6000);
    }
  }

  btn.disabled = true;
  statusEl.textContent = "Generating " + count + " questions" + (topic ? " on " + topic : "") + "...";

  try {
    const response = await fetch("/api/generate", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ notes: notes, topic: topic, count: count })
    });

    const rawText = await response.text();
    if (!rawText) {
      throw new Error("Empty response from server (Status " + response.status + ")");
    }

    let data;
    try {
      data = JSON.parse(rawText);
    } catch (parseErr) {
      throw new Error("Server returned non-JSON (Status " + response.status + "): " + rawText.slice(0, 120));
    }

    if (!response.ok) {
      throw new Error(data.error || "Failed to generate questions (Status " + response.status + ")");
    }

    if (customDeck) {
      currentDeckName = customDeck;
      if (!decks[currentDeckName]) decks[currentDeckName] = [];
    }

    decks[currentDeckName] = mode === "replace" ? data : decks[currentDeckName].concat(data);
    saveDecks();
    renderDeckSelector();
    cardIndex = 0;
    showingAnswer = false;
    statusEl.textContent = "Saved " + data.length + ' questions to "' + currentDeckName + '"!';
    switchTab("quiz", document.querySelector(".tab-btn"));
  } catch (err) {
    statusEl.textContent = "Error: " + err.message;
  } finally {
    btn.disabled = false;
  }
}


startQuiz();
