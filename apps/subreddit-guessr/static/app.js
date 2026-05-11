const $ = id => document.getElementById(id);

const state = {
  score: 0,
  total: 0,
  streak: 0,
  round: 1,
  answered: false,
};

function updateScorebar() {
  $("round-num").textContent = state.round;
  $("score").textContent = state.score;
  $("total").textContent = state.total;
  $("streak").textContent = state.streak;
}

async function loadRound() {
  state.answered = false;
  $("loading").classList.remove("hidden");
  $("game").classList.add("hidden");
  $("error-msg").classList.add("hidden");
  $("result").classList.add("hidden");
  updateScorebar();

  let data;
  try {
    const resp = await fetch("/api/round");
    if (!resp.ok) throw new Error(await resp.text());
    data = await resp.json();
  } catch (err) {
    $("loading").classList.add("hidden");
    $("error-msg").textContent = "Failed to load round: " + err.message;
    $("error-msg").classList.remove("hidden");
    return;
  }

  $("loading").classList.add("hidden");
  renderRound(data);
  $("game").classList.remove("hidden");
}

function renderRound({ images, options, correct }) {
  // Images
  const grid = $("image-grid");
  grid.innerHTML = "";
  images.forEach(src => {
    const img = document.createElement("img");
    img.src = src;
    img.alt = "Reddit post";
    img.loading = "lazy";
    img.onerror = () => img.style.display = "none";
    grid.appendChild(img);
  });

  // Option buttons
  const optionsEl = $("options");
  optionsEl.innerHTML = "";
  const labels = ["A", "B", "C", "D"];
  options.forEach((sub, i) => {
    const btn = document.createElement("button");
    btn.className = "option-btn";
    btn.innerHTML = `<span class="prefix">${labels[i]}.</span> r/${sub}`;
    btn.dataset.sub = sub;
    btn.addEventListener("click", () => handleGuess(sub, correct, options));
    optionsEl.appendChild(btn);
  });
}

function handleGuess(chosen, correct, options) {
  if (state.answered) return;
  state.answered = true;
  state.total++;

  const isCorrect = chosen === correct;
  if (isCorrect) {
    state.score++;
    state.streak++;
  } else {
    state.streak = 0;
  }

  // Highlight buttons
  document.querySelectorAll(".option-btn").forEach(btn => {
    btn.disabled = true;
    if (btn.dataset.sub === correct) btn.classList.add("correct");
    else if (btn.dataset.sub === chosen) btn.classList.add("wrong");
  });

  // Result panel
  $("result-icon").textContent = isCorrect ? "🎉" : "😅";
  $("result-text").textContent = isCorrect ? "Correct!" : "Wrong!";
  $("result-sub").textContent = isCorrect
    ? `Yes, these were from r/${correct}`
    : `These were from r/${correct}`;
  $("result").classList.remove("hidden");

  updateScorebar();
}

$("next-btn").addEventListener("click", () => {
  state.round++;
  loadRound();
});

// Keyboard shortcuts: 1-4 for options, Enter/Space for next
document.addEventListener("keydown", e => {
  if (["1", "2", "3", "4"].includes(e.key) && !state.answered) {
    const idx = parseInt(e.key) - 1;
    const btns = document.querySelectorAll(".option-btn");
    if (btns[idx]) btns[idx].click();
  }
  if ((e.key === "Enter" || e.key === " ") && state.answered) {
    $("next-btn").click();
  }
});

loadRound();
