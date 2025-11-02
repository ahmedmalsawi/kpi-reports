// جدول المعايير
const CRITERIA = {
  "ضعيف": 0,
  "اقل من المتوقع": 0.5,
  "متوقع": 0.75,
  "فوق المتوقع": 0.9,
  "استثنائي": 1,
};

const STRATEGIES = ["الأول", "الثاني", "الثالث", "الرابع", "الخامس"];
const GOALS_PER_STRATEGY = 6;

document.addEventListener("DOMContentLoaded", () => {
  buildStrategyBlocks();
  buildSummaryRows();
  attachWeightListeners();
  recalcAll();

  // زر الطباعة
  const printBtn = document.getElementById("printBtn");
  if (printBtn) {
    printBtn.addEventListener("click", () => {
      window.print();
    });
  }
});

// يبني بلوكات الاستراتيجيات
function buildStrategyBlocks() {
  const container = document.getElementById("strategies-container");
  container.innerHTML = "";

  STRATEGIES.forEach((strategyName, sIndex) => {
    const block = document.createElement("section");
    block.className = "strategy-block";
    block.dataset.strategy = sIndex;

    block.innerHTML = `
      <div class="strategy-header">
        <div>
          <h3>الاستراتيجية ${strategyName}</h3>
          <small>الوزن الحالي: <span data-weight-view="${sIndex}">0%</span></small>
        </div>
        <div>نتيجة الاستراتيجية: <strong data-strategy-score="${sIndex}">0%</strong></div>
      </div>
    `;

    const body = document.createElement("div");
    body.className = "strategy-body";

    const table = document.createElement("table");
    table.className = "strategy-table";
    table.innerHTML = `
      <thead>
        <tr>
          <th>الهدف</th>
          <th>وصف الهدف</th>
          <th>مؤشر الأهمية (1-10)</th>
          <th>النتيجة</th>
          <th>الأوزان الاسترشادية بناءً على القرار</th>
          <th>النتائج بناءً على القرار</th>
          <th>التحليل (المبررات)</th>
        </tr>
      </thead>
      <tbody>
        ${buildGoalRows(sIndex)}
      </tbody>
    `;
    body.appendChild(table);

    const footer = document.createElement("div");
    footer.className = "strategy-footer";
    footer.innerHTML = `
      <span>إجمالي الاستراتيجية ${strategyName}:</span>
      <span data-strategy-score-bottom="${sIndex}">0%</span>
    `;

    block.appendChild(body);
    block.appendChild(footer);
    container.appendChild(block);
  });

  // أربط الأحداث
  container.querySelectorAll("input, select, textarea").forEach((el) => {
    el.addEventListener("input", recalcAll);
    el.addEventListener("change", recalcAll);
  });
}

function buildGoalRows(sIndex) {
  const goalNames = ["الأول", "الثاني", "الثالث", "الرابع", "الخامس", "السادس"];
  let html = "";
  for (let i = 0; i < GOALS_PER_STRATEGY; i++) {
    html += `
      <tr data-row="${sIndex}-${i}">
        <td class="readonly">${goalNames[i]}</td>
        <td><input type="text" placeholder="اكتب وصف الهدف..." data-input="desc" /></td>
        <td><input type="number" min="0" max="10" step="1" value="0" data-input="importance" /></td>
        <td>
          <select data-input="result">
            <option value="">اختر...</option>
            <option value="استثنائي">استثنائي</option>
            <option value="فوق المتوقع">فوق المتوقع</option>
            <option value="متوقع">متوقع</option>
            <option value="اقل من المتوقع">اقل من المتوقع</option>
            <option value="ضعيف">ضعيف</option>
          </select>
        </td>
        <td class="readonly" data-cell="guideline">0%</td>
        <td class="readonly" data-cell="final">0%</td>
        <td><textarea placeholder="اكتب المبررات..."></textarea></td>
      </tr>
    `;
  }
  return html;
}

// الملخص
function buildSummaryRows() {
  const sum = document.getElementById("summary-table");
  sum.innerHTML = `
    <div class="summary-label">الاستراتيجية</div>
    <div class="summary-label">الوزن (%)</div>
    <div class="summary-label">الناتج</div>
  `;
  STRATEGIES.forEach((s, i) => {
    sum.innerHTML += `
      <div class="summary-value">${s}</div>
      <div class="summary-value" id="sum-weight-${i}">0%</div>
      <div class="summary-value" id="sum-score-${i}">0%</div>
    `;
  });
}

function attachWeightListeners() {
  document.querySelectorAll("[data-weight]").forEach((inp) => {
    inp.addEventListener("input", recalcAll);
  });
}

// الحسابات
function recalcAll() {
  const weightInputs = [...document.querySelectorAll("[data-weight]")];
  const strategyWeights = weightInputs.map((inp) => (parseFloat(inp.value) || 0) / 100);

  // عرض الأوزان
  strategyWeights.forEach((w, i) => {
    const v = document.querySelector(`[data-weight-view="${i}"]`);
    if (v) v.textContent = (w * 100).toFixed(1) + "%";
    const s = document.getElementById(`sum-weight-${i}`);
    if (s) s.textContent = (w * 100).toFixed(1) + "%";
  });

  // تحذير
  const totalW = strategyWeights.reduce((a, b) => a + b, 0) * 100;
  const warn = document.getElementById("weights-warning");
  if (Math.abs(totalW - 100) > 0.5) {
    warn.textContent = "تنبيه: مجموع الأوزان لا يساوي 100% (المجموع الحالي: " + totalW.toFixed(1) + "%)";
  } else {
    warn.textContent = "";
  }

  let overall = 0;

  // إحصائيات
  let totalGoals = STRATEGIES.length * GOALS_PER_STRATEGY;
  let filledGoals = 0;
  let bestStrategyIndex = -1;
  let bestStrategyValue = -1;

  STRATEGIES.forEach((_, sIndex) => {
    const rows = [...document.querySelectorAll(`[data-row^="${sIndex}-"]`)];
    const strategyWeight = strategyWeights[sIndex] || 0;

    let importanceSum = 0;
    rows.forEach((row) => {
      const imp = parseFloat(row.querySelector('[data-input="importance"]').value) || 0;
      importanceSum += imp;
    });
    if (importanceSum === 0) importanceSum = 1;

    let strategyTotal = 0;

    rows.forEach((row) => {
      const importance = parseFloat(row.querySelector('[data-input="importance"]').value) || 0;
      const resultText = row.querySelector('[data-input="result"]').value;
      const factor = CRITERIA[resultText] ?? 0;

      if (resultText) filledGoals += 1;

      const guideline = (factor * importance) / importanceSum;
      const final = strategyWeight * guideline;

      row.querySelector('[data-cell="guideline"]').textContent =
        guideline ? (guideline * 100).toFixed(2) + "%" : "0%";
      row.querySelector('[data-cell="final"]').textContent =
        final ? (final * 100).toFixed(2) + "%" : "0%";

      strategyTotal += final;
    });

    const headScore = document.querySelector(`[data-strategy-score="${sIndex}"]`);
    const footScore = document.querySelector(`[data-strategy-score-bottom="${sIndex}"]`);
    if (headScore) headScore.textContent = (strategyTotal * 100).toFixed(2) + "%";
    if (footScore) footScore.textContent = (strategyTotal * 100).toFixed(2) + "%";

    const sumScoreCell = document.getElementById(`sum-score-${sIndex}`);
    if (sumScoreCell) sumScoreCell.textContent = (strategyTotal * 100).toFixed(2) + "%";

    if (strategyTotal > bestStrategyValue) {
      bestStrategyValue = strategyTotal;
      bestStrategyIndex = sIndex;
    }

    overall += strategyTotal;
  });

  const overallPercent = overall * 100;
  document.getElementById("overall-value").textContent = overallPercent.toFixed(0) + "%";
  movePointer(overallPercent);

  const coverage = (filledGoals / totalGoals) * 100;
  document.querySelector("#stat-total .stat-value").textContent = totalGoals;
  document.querySelector("#stat-filled .stat-value").textContent = filledGoals;
  document.querySelector("#stat-complete .stat-value").textContent =
    isFinite(coverage) ? coverage.toFixed(0) + "%" : "0%";
  document.querySelector("#stat-best .stat-value").textContent =
    bestStrategyIndex >= 0 ? "الاستراتيجية " + STRATEGIES[bestStrategyIndex] : "—";
}

function movePointer(percent) {
  const pointer = document.getElementById("scale-pointer");
  const p = Math.max(0, Math.min(100, percent));
  pointer.style.left = p + "%";
}
