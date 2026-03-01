let currentIndex = 0;
let score = 0;
let answered = false;

function loadQuestion() {
    if (currentIndex >= questions.length) { showResult(); return; }

    answered = false;
    const q = questions[currentIndex];
    document.getElementById("question").innerText = (currentIndex + 1) + ". " + q.q;
    document.getElementById("progress").innerText = "Question " + (currentIndex + 1) + " of " + questions.length;
    document.getElementById("score-display").innerText = "⭐ Score: " + score;
    document.getElementById("feedback").innerText = "";

    const optionsDiv = document.getElementById("options");
    optionsDiv.innerHTML = "";

    q.options.forEach(option => {
        const btn = document.createElement("button");
        btn.innerText = option;
        btn.classList.add("option-btn");
        btn.onclick = function () {
            if (answered) return;
            answered = true;

            document.querySelectorAll(".option-btn").forEach(b => {
                b.disabled = true;
                if (b.innerText === q.answer) {
                    b.classList.add("correct");
                } else if (b.innerText === option && option !== q.answer) {
                    b.classList.add("wrong");
                }
            });

            if (option === q.answer) {
                score++;
                document.getElementById("feedback").innerText = "✅ Correct! Well done!";
                document.getElementById("feedback").style.color = "#2ecc71";
            } else {
                document.getElementById("feedback").innerText = "❌ Wrong! Answer: " + q.answer;
                document.getElementById("feedback").style.color = "#e74c3c";
            }

            document.getElementById("score-display").innerText = "⭐ Score: " + score;
            setTimeout(() => { currentIndex++; loadQuestion(); }, 1500);
        };
        optionsDiv.appendChild(btn);
    });
}

function showResult() {
    document.querySelector(".quiz-box").classList.add("hidden");
    document.getElementById("result-box").classList.remove("hidden");

    const total = questions.length;
    const percent = Math.round((score / total) * 100);

    let emoji = "💪", msg = "Keep practicing!";
    if (percent === 100)     { emoji = "🏆"; msg = "Perfect Score! You are a STAR!"; }
    else if (percent >= 75)  { emoji = "🌟"; msg = "Great job! Almost perfect!"; }
    else if (percent >= 50)  { emoji = "👍"; msg = "Good effort! Keep it up!"; }

    document.getElementById("result-emoji").innerText = emoji;
    document.getElementById("result-text").innerText  = msg;
    document.getElementById("result-score").innerText = score + " / " + total + " (" + percent + "%)";
}

function restartQuiz() {
    currentIndex = 0; score = 0; answered = false;
    document.getElementById("feedback").innerText = "";
    document.querySelector(".quiz-box").classList.remove("hidden");
    document.getElementById("result-box").classList.add("hidden");
    loadQuestion();
}

window.onload = loadQuestion;