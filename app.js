(function () {
  "use strict";

  const STORAGE_KEY = "mathDrillForTwo.v1";
  const QUESTION_COUNT = 10;

  const units = {
    "1": {
      label: "小学1年",
      units: {
        add10: { label: "10までのたし算", generator: () => makeAdd(0, 10, false) },
        sub10: { label: "10までのひき算", generator: () => makeSub(0, 10) },
        add20: { label: "20までのたし算", generator: () => makeAdd(0, 20, false) }
      }
    },
    "2": {
      label: "小学2年",
      units: {
        add100: { label: "100までのたし算", generator: () => makeAdd(10, 99, false) },
        sub100: { label: "100までのひき算", generator: () => makeSub(10, 99) },
        kuku: { label: "九九", generator: makeMultiplicationTable }
      }
    },
    "3": {
      label: "小学3年",
      units: {
        multi: { label: "2けた×1けた", generator: () => makeMul(10, 99, 2, 9) },
        division: { label: "わり算", generator: () => makeDivision(2, 9, 2, 12) },
        mixed: { label: "たし算・ひき算・かけ算", generator: makeGrade3Mixed }
      }
    },
    "4": {
      label: "小学4年",
      units: {
        bigMul: { label: "2けた×2けた", generator: () => makeMul(11, 49, 11, 49) },
        divRemainder: { label: "あまりのあるわり算", generator: makeDivisionWithRemainder },
        decimals: { label: "小数のたし算", generator: makeDecimalAdd }
      }
    },
    "5": {
      label: "小学5年",
      units: {
        fractions: { label: "同分母の分数", generator: makeFractionAdd },
        decimalMul: { label: "小数×整数", generator: makeDecimalMultiply },
        area: { label: "面積", generator: makeArea }
      }
    },
    "6": {
      label: "小学6年",
      units: {
        ratio: { label: "比", generator: makeRatio },
        speed: { label: "速さ", generator: makeSpeed },
        percent: { label: "割合・百分率", generator: makePercent }
      }
    },
    "7": {
      label: "中学1年",
      units: {
        negatives: { label: "正負の数", generator: makeNegativeCalc },
        linear: { label: "一次方程式", generator: makeLinearEquation },
        expressions: { label: "文字式の計算", generator: makeExpression }
      }
    },
    "8": {
      label: "中学2年",
      units: {
        simultaneous: { label: "連立方程式", generator: makeSimultaneous },
        linearFunction: { label: "一次関数", generator: makeLinearFunction },
        probability: { label: "確率", generator: makeProbability }
      }
    },
    "9": {
      label: "中学3年",
      units: {
        squareRoot: { label: "平方根", generator: makeSquareRoot },
        quadratic: { label: "二次方程式", generator: makeQuadratic },
        factor: { label: "因数分解", generator: makeFactor }
      }
    }
  };

  const state = {
    data: loadData(),
    selectedChildId: null,
    currentGrade: "1",
    currentUnit: "add10",
    quiz: null,
    parentUnlocked: false
  };

  const els = {
    setupPanel: document.querySelector("#setup-panel"),
    quizPanel: document.querySelector("#quiz-panel"),
    resultPanel: document.querySelector("#result-panel"),
    child1: document.querySelector("#child-1"),
    child2: document.querySelector("#child-2"),
    kidsForm: document.querySelector("#kids-form"),
    childOptions: document.querySelector("#child-options"),
    gradeSelect: document.querySelector("#grade-select"),
    unitSelect: document.querySelector("#unit-select"),
    startQuiz: document.querySelector("#start-quiz"),
    quizOwner: document.querySelector("#quiz-owner"),
    quizTitle: document.querySelector("#quiz-title"),
    quizProgress: document.querySelector("#quiz-progress"),
    questionText: document.querySelector("#question-text"),
    answerForm: document.querySelector("#answer-form"),
    answerInput: document.querySelector("#answer-input"),
    feedback: document.querySelector("#feedback"),
    resultTitle: document.querySelector("#result-title"),
    scoreBadge: document.querySelector("#score-badge"),
    correctCount: document.querySelector("#correct-count"),
    wrongCount: document.querySelector("#wrong-count"),
    wrongReview: document.querySelector("#wrong-review"),
    retrySame: document.querySelector("#retry-same"),
    backHome: document.querySelector("#back-home"),
    openParent: document.querySelector("#open-parent"),
    closeParent: document.querySelector("#close-parent"),
    parentModal: document.querySelector("#parent-modal"),
    passwordView: document.querySelector("#password-view"),
    parentView: document.querySelector("#parent-view"),
    passwordForm: document.querySelector("#password-form"),
    passwordInput: document.querySelector("#password-input"),
    lockParent: document.querySelector("#lock-parent"),
    parentChildSelect: document.querySelector("#parent-child-select"),
    passwordChangeForm: document.querySelector("#password-change-form"),
    newPassword: document.querySelector("#new-password"),
    resetHistory: document.querySelector("#reset-history"),
    statsGrid: document.querySelector("#stats-grid"),
    unitStats: document.querySelector("#unit-stats"),
    historyList: document.querySelector("#history-list"),
    mistakeList: document.querySelector("#mistake-list")
  };

  init();

  function init() {
    ensureChildren();
    state.selectedChildId = state.data.children[0].id;
    els.child1.value = state.data.children[0].name;
    els.child2.value = state.data.children[1].name;
    renderGrades();
    renderUnits();
    renderChildren();
    bindEvents();
  }

  function bindEvents() {
    els.kidsForm.addEventListener("submit", saveChildren);
    els.gradeSelect.addEventListener("change", () => {
      state.currentGrade = els.gradeSelect.value;
      state.currentUnit = Object.keys(units[state.currentGrade].units)[0];
      renderUnits();
    });
    els.unitSelect.addEventListener("change", () => {
      state.currentUnit = els.unitSelect.value;
    });
    els.startQuiz.addEventListener("click", startQuiz);
    els.answerForm.addEventListener("submit", submitAnswer);
    els.retrySame.addEventListener("click", startQuiz);
    els.backHome.addEventListener("click", showSetup);
    els.openParent.addEventListener("click", openParent);
    els.closeParent.addEventListener("click", closeParent);
    els.passwordForm.addEventListener("submit", unlockParent);
    els.lockParent.addEventListener("click", lockParent);
    els.parentChildSelect.addEventListener("change", renderParentReport);
    els.passwordChangeForm.addEventListener("submit", changePassword);
    els.resetHistory.addEventListener("click", resetHistory);
    els.parentModal.addEventListener("click", (event) => {
      if (event.target === els.parentModal) closeParent();
    });
  }

  function loadData() {
    const fallback = {
      children: [
        { id: "child1", name: "1人目" },
        { id: "child2", name: "2人目" }
      ],
      password: "1234",
      histories: []
    };

    try {
      const parsed = JSON.parse(localStorage.getItem(STORAGE_KEY));
      return parsed && Array.isArray(parsed.children) ? { ...fallback, ...parsed } : fallback;
    } catch (error) {
      return fallback;
    }
  }

  function saveData() {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state.data));
  }

  function ensureChildren() {
    while (state.data.children.length < 2) {
      state.data.children.push({ id: `child${state.data.children.length + 1}`, name: `${state.data.children.length + 1}人目` });
    }
    state.data.children = state.data.children.slice(0, 2);
    saveData();
  }

  function saveChildren(event) {
    event.preventDefault();
    state.data.children[0].name = cleanName(els.child1.value, "1人目");
    state.data.children[1].name = cleanName(els.child2.value, "2人目");
    saveData();
    renderChildren();
    renderParentChildOptions();
    toast(els.setupPanel, "名前を保存しました。");
  }

  function cleanName(value, fallback) {
    const trimmed = value.trim();
    return trimmed.length ? trimmed : fallback;
  }

  function renderGrades() {
    els.gradeSelect.innerHTML = Object.entries(units)
      .map(([id, grade]) => `<option value="${id}">${grade.label}</option>`)
      .join("");
    els.gradeSelect.value = state.currentGrade;
  }

  function renderUnits() {
    const unitList = units[state.currentGrade].units;
    els.unitSelect.innerHTML = Object.entries(unitList)
      .map(([id, unit]) => `<option value="${id}">${unit.label}</option>`)
      .join("");
    els.unitSelect.value = state.currentUnit;
  }

  function renderChildren() {
    els.childOptions.innerHTML = "";
    state.data.children.forEach((child) => {
      const button = document.createElement("button");
      button.type = "button";
      button.className = "choice-card";
      button.textContent = child.name;
      button.setAttribute("aria-pressed", String(child.id === state.selectedChildId));
      button.addEventListener("click", () => {
        state.selectedChildId = child.id;
        renderChildren();
      });
      els.childOptions.appendChild(button);
    });
  }

  function startQuiz() {
    const child = getSelectedChild();
    const grade = units[state.currentGrade];
    const unit = grade.units[state.currentUnit];
    const questions = Array.from({ length: QUESTION_COUNT }, () => unit.generator());

    state.quiz = {
      childId: child.id,
      childName: child.name,
      gradeId: state.currentGrade,
      gradeLabel: grade.label,
      unitId: state.currentUnit,
      unitLabel: unit.label,
      questions,
      answers: [],
      index: 0
    };

    els.setupPanel.classList.add("hidden");
    els.resultPanel.classList.add("hidden");
    els.quizPanel.classList.remove("hidden");
    els.quizOwner.textContent = `${child.name} さん`;
    els.quizTitle.textContent = `${grade.label}・${unit.label}`;
    els.feedback.classList.add("hidden");
    renderQuestion();
  }

  function renderQuestion() {
    const quiz = state.quiz;
    const question = quiz.questions[quiz.index];
    els.quizProgress.textContent = `${quiz.index + 1} / ${QUESTION_COUNT}`;
    els.questionText.textContent = question.text;
    els.answerInput.value = "";
    els.answerInput.focus();
  }

  function submitAnswer(event) {
    event.preventDefault();
    const quiz = state.quiz;
    const question = quiz.questions[quiz.index];
    const rawAnswer = els.answerInput.value.trim();

    if (!rawAnswer) {
      showFeedback("答えを入れてね。", false);
      return;
    }

    const correct = isAnswerCorrect(rawAnswer, question.answer);
    quiz.answers.push({
      question: question.text,
      answer: question.answer,
      userAnswer: rawAnswer,
      correct
    });

    showFeedback(correct ? "正解！いい調子です。" : `おしい！正解は ${question.answer} です。`, correct);

    window.setTimeout(() => {
      quiz.index += 1;
      if (quiz.index >= QUESTION_COUNT) {
        finishQuiz();
      } else {
        els.feedback.classList.add("hidden");
        renderQuestion();
      }
    }, 650);
  }

  function isAnswerCorrect(raw, expected) {
    const normalize = (value) => String(value).replace(/\s+/g, "").replace(/[＝=]/g, "").toLowerCase();
    const rawNumber = Number(raw);
    const expectedNumber = Number(expected);
    if (!Number.isNaN(rawNumber) && !Number.isNaN(expectedNumber)) {
      return Math.abs(rawNumber - expectedNumber) < 0.001;
    }
    return normalize(raw) === normalize(expected);
  }

  function showFeedback(message, correct) {
    els.feedback.textContent = message;
    els.feedback.className = `feedback ${correct ? "correct" : "wrong"}`;
  }

  function finishQuiz() {
    const quiz = state.quiz;
    const correct = quiz.answers.filter((answer) => answer.correct).length;
    const score = correct * 10;
    const record = {
      id: `history-${Date.now()}`,
      childId: quiz.childId,
      childName: quiz.childName,
      gradeId: quiz.gradeId,
      gradeLabel: quiz.gradeLabel,
      unitId: quiz.unitId,
      unitLabel: quiz.unitLabel,
      score,
      correct,
      total: QUESTION_COUNT,
      wrongs: quiz.answers.filter((answer) => !answer.correct),
      answers: quiz.answers,
      createdAt: new Date().toISOString()
    };

    state.data.histories.unshift(record);
    saveData();
    renderResult(record);
  }

  function renderResult(record) {
    els.quizPanel.classList.add("hidden");
    els.resultPanel.classList.remove("hidden");
    els.resultTitle.textContent = `${record.childName} さんの点数`;
    els.scoreBadge.textContent = `${record.score}点`;
    els.correctCount.textContent = `${record.correct} / ${record.total}`;
    els.wrongCount.textContent = `${record.wrongs.length}問`;
    els.wrongReview.innerHTML = record.wrongs.length
      ? record.wrongs.map((wrong) => `
          <div class="review-item">
            <strong>${escapeHtml(wrong.question)}</strong>
            <span>答えた内容: ${escapeHtml(wrong.userAnswer)} ／ 正解: ${escapeHtml(wrong.answer)}</span>
          </div>
        `).join("")
      : `<p class="empty-note">全問正解です。すばらしい！</p>`;
  }

  function showSetup() {
    els.resultPanel.classList.add("hidden");
    els.quizPanel.classList.add("hidden");
    els.setupPanel.classList.remove("hidden");
  }

  function openParent() {
    els.parentModal.classList.remove("hidden");
    els.parentModal.setAttribute("aria-hidden", "false");
    if (state.parentUnlocked) {
      showParentView();
    } else {
      els.passwordView.classList.remove("hidden");
      els.parentView.classList.add("hidden");
      els.passwordInput.value = "";
      els.passwordInput.focus();
    }
  }

  function closeParent() {
    els.parentModal.classList.add("hidden");
    els.parentModal.setAttribute("aria-hidden", "true");
  }

  function unlockParent(event) {
    event.preventDefault();
    if (els.passwordInput.value === state.data.password) {
      state.parentUnlocked = true;
      showParentView();
    } else {
      els.passwordInput.value = "";
      els.passwordInput.placeholder = "パスワードが違います";
    }
  }

  function lockParent() {
    state.parentUnlocked = false;
    els.parentView.classList.add("hidden");
    els.passwordView.classList.remove("hidden");
    els.passwordInput.focus();
  }

  function showParentView() {
    els.passwordView.classList.add("hidden");
    els.parentView.classList.remove("hidden");
    renderParentChildOptions();
    renderParentReport();
  }

  function renderParentChildOptions() {
    els.parentChildSelect.innerHTML = state.data.children
      .map((child) => `<option value="${child.id}">${escapeHtml(child.name)}</option>`)
      .join("");
  }

  function changePassword(event) {
    event.preventDefault();
    const next = els.newPassword.value.trim();
    if (!next) return;
    state.data.password = next;
    els.newPassword.value = "";
    saveData();
    toast(els.parentView, "パスワードを変更しました。");
  }

  function resetHistory() {
    const ok = window.confirm("今までの学習データをすべてリセットします。元に戻せません。よろしいですか？");
    if (!ok) return;

    state.data.histories = [];
    saveData();
    renderParentReport();
    toast(els.parentView, "学習データをリセットしました。");
  }

  function renderParentReport() {
    const childId = els.parentChildSelect.value || state.data.children[0].id;
    const histories = state.data.histories.filter((history) => history.childId === childId);
    const totalQuestions = sum(histories, "total");
    const learningCount = histories.length;
    const averageScore = learningCount ? Math.round(sum(histories, "score") / learningCount) : 0;
    const totalCorrect = sum(histories, "correct");

    els.statsGrid.innerHTML = `
      <div><span>合計で解いた問題</span><strong>${totalQuestions}問</strong></div>
      <div><span>平均点</span><strong>${averageScore}点</strong></div>
      <div><span>学習回数</span><strong>${learningCount}回</strong></div>
    `;

    renderUnitStats(histories);
    renderHistoryList(histories);
    renderMistakeList(histories);

    if (!histories.length) {
      els.statsGrid.innerHTML += `<div><span>全体正答率</span><strong>0%</strong></div>`;
    } else {
      const rate = Math.round((totalCorrect / totalQuestions) * 100);
      els.statsGrid.innerHTML += `<div><span>全体正答率</span><strong>${rate}%</strong></div>`;
    }
  }

  function renderUnitStats(histories) {
    const grouped = {};
    histories.forEach((history) => {
      const key = `${history.gradeLabel}・${history.unitLabel}`;
      if (!grouped[key]) grouped[key] = { correct: 0, total: 0 };
      grouped[key].correct += history.correct;
      grouped[key].total += history.total;
    });

    const entries = Object.entries(grouped);
    els.unitStats.innerHTML = entries.length
      ? entries.map(([label, stat]) => {
          const rate = Math.round((stat.correct / stat.total) * 100);
          return `
            <div class="unit-item">
              <strong>${escapeHtml(label)}</strong>
              <span>${stat.correct} / ${stat.total} 正解（${rate}%）</span>
              <div class="bar" aria-hidden="true"><span style="width:${rate}%"></span></div>
            </div>
          `;
        }).join("")
      : `<p class="empty-note">まだ記録がありません。</p>`;
  }

  function renderHistoryList(histories) {
    els.historyList.innerHTML = histories.length
      ? histories.map((history) => `
          <div class="history-item">
            <strong>${formatDate(history.createdAt)}　${escapeHtml(history.gradeLabel)}・${escapeHtml(history.unitLabel)}</strong>
            <span>${history.score}点 ／ ${history.correct}問正解 ／ 間違い ${history.wrongs.length}問</span>
          </div>
        `).join("")
      : `<p class="empty-note">まだ履歴がありません。</p>`;
  }

  function renderMistakeList(histories) {
    const mistakes = histories.flatMap((history) =>
      history.wrongs.map((wrong) => ({ ...wrong, date: history.createdAt, unit: `${history.gradeLabel}・${history.unitLabel}` }))
    );

    els.mistakeList.innerHTML = mistakes.length
      ? mistakes.map((wrong) => `
          <div class="mistake-item">
            <strong>${formatDate(wrong.date)}　${escapeHtml(wrong.unit)}</strong>
            <span>${escapeHtml(wrong.question)} ／ 答えた内容: ${escapeHtml(wrong.userAnswer)} ／ 正解: ${escapeHtml(wrong.answer)}</span>
          </div>
        `).join("")
      : `<p class="empty-note">間違えた問題はまだありません。</p>`;
  }

  function getSelectedChild() {
    return state.data.children.find((child) => child.id === state.selectedChildId) || state.data.children[0];
  }

  function sum(items, key) {
    return items.reduce((total, item) => total + Number(item[key] || 0), 0);
  }

  function formatDate(value) {
    return new Intl.DateTimeFormat("ja-JP", {
      year: "numeric",
      month: "2-digit",
      day: "2-digit",
      hour: "2-digit",
      minute: "2-digit"
    }).format(new Date(value));
  }

  function toast(container, message) {
    const note = document.createElement("p");
    note.className = "small-note";
    note.textContent = message;
    container.appendChild(note);
    window.setTimeout(() => note.remove(), 1800);
  }

  function escapeHtml(value) {
    return String(value)
      .replaceAll("&", "&amp;")
      .replaceAll("<", "&lt;")
      .replaceAll(">", "&gt;")
      .replaceAll('"', "&quot;")
      .replaceAll("'", "&#039;");
  }

  function randomInt(min, max) {
    return Math.floor(Math.random() * (max - min + 1)) + min;
  }

  function makeAdd(min, max, allowOver) {
    let a = randomInt(min, max);
    let b = randomInt(min, max);
    if (!allowOver && a + b > max) b = randomInt(0, Math.max(0, max - a));
    return { text: `${a} + ${b} = ?`, answer: a + b };
  }

  function makeSub(min, max) {
    const a = randomInt(min, max);
    const b = randomInt(min, a);
    return { text: `${a} - ${b} = ?`, answer: a - b };
  }

  function makeMul(aMin, aMax, bMin, bMax) {
    const a = randomInt(aMin, aMax);
    const b = randomInt(bMin, bMax);
    return { text: `${a} × ${b} = ?`, answer: a * b };
  }

  function makeMultiplicationTable() {
    return makeMul(2, 9, 2, 9);
  }

  function makeDivision(divisorMin, divisorMax, quotientMin, quotientMax) {
    const divisor = randomInt(divisorMin, divisorMax);
    const quotient = randomInt(quotientMin, quotientMax);
    return { text: `${divisor * quotient} ÷ ${divisor} = ?`, answer: quotient };
  }

  function makeGrade3Mixed() {
    return [() => makeAdd(20, 300, true), () => makeSub(20, 300), () => makeMul(2, 20, 2, 9)][randomInt(0, 2)]();
  }

  function makeDivisionWithRemainder() {
    const divisor = randomInt(3, 9);
    const quotient = randomInt(3, 12);
    const remainder = randomInt(1, divisor - 1);
    return { text: `${divisor * quotient + remainder} ÷ ${divisor} = ? あまり ?`, answer: `${quotient}あまり${remainder}` };
  }

  function makeDecimalAdd() {
    const a = randomInt(10, 99) / 10;
    const b = randomInt(10, 99) / 10;
    return { text: `${a.toFixed(1)} + ${b.toFixed(1)} = ?`, answer: (a + b).toFixed(1) };
  }

  function makeFractionAdd() {
    const denominator = randomInt(3, 12);
    const a = randomInt(1, denominator - 1);
    const b = randomInt(1, denominator - 1);
    return { text: `${a}/${denominator} + ${b}/${denominator} = ?/${denominator}`, answer: a + b };
  }

  function makeDecimalMultiply() {
    const a = randomInt(12, 98) / 10;
    const b = randomInt(2, 9);
    return { text: `${a.toFixed(1)} × ${b} = ?`, answer: (a * b).toFixed(1) };
  }

  function makeArea() {
    const width = randomInt(3, 18);
    const height = randomInt(3, 18);
    return { text: `たて${height}cm、横${width}cmの長方形の面積は?`, answer: width * height };
  }

  function makeRatio() {
    const left = randomInt(2, 9);
    const right = randomInt(2, 9);
    const scale = randomInt(2, 6);
    return { text: `${left}:${right} = ${left * scale}:?`, answer: right * scale };
  }

  function makeSpeed() {
    const speed = randomInt(30, 90);
    const time = randomInt(2, 5);
    return { text: `時速${speed}kmで${time}時間進むと何km?`, answer: speed * time };
  }

  function makePercent() {
    const base = randomInt(4, 20) * 10;
    const percent = [10, 20, 25, 50, 75][randomInt(0, 4)];
    return { text: `${base}の${percent}%は?`, answer: base * percent / 100 };
  }

  function makeNegativeCalc() {
    const a = randomInt(-12, 12);
    const b = randomInt(-12, 12);
    const op = Math.random() > 0.5 ? "+" : "-";
    return { text: `${a} ${op} (${b}) = ?`, answer: op === "+" ? a + b : a - b };
  }

  function makeLinearEquation() {
    const x = randomInt(-8, 12);
    const a = randomInt(2, 8);
    const b = randomInt(-10, 10);
    return { text: `${a}x + ${b} = ${a * x + b} の x は?`, answer: x };
  }

  function makeExpression() {
    const a = randomInt(2, 9);
    const b = randomInt(2, 9);
    const c = randomInt(2, 9);
    return { text: `${a}x + ${b}x - ${c}x = ?x`, answer: a + b - c };
  }

  function makeSimultaneous() {
    const x = randomInt(1, 8);
    const y = randomInt(1, 8);
    return { text: `x+y=${x + y}, x-y=${x - y} の x は?`, answer: x };
  }

  function makeLinearFunction() {
    const a = randomInt(-4, 5) || 2;
    const b = randomInt(-8, 8);
    const x = randomInt(-5, 5);
    return { text: `y=${a}x+${b} で x=${x} のとき y は?`, answer: a * x + b };
  }

  function makeProbability() {
    const red = randomInt(1, 5);
    const blue = randomInt(1, 5);
    return { text: `赤${red}個、青${blue}個。赤を引く確率は?/${red + blue}`, answer: red };
  }

  function makeSquareRoot() {
    const n = randomInt(2, 15);
    return { text: `√${n * n} = ?`, answer: n };
  }

  function makeQuadratic() {
    const a = randomInt(1, 9);
    return { text: `x² = ${a * a} の正の解 x は?`, answer: a };
  }

  function makeFactor() {
    const a = randomInt(1, 9);
    const b = randomInt(1, 9);
    return { text: `(x+${a})(x+${b}) の定数項は?`, answer: a * b };
  }
})();
