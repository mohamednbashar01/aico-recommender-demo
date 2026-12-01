// UI Controller for the Rule-Based Recommendation Simulator

let currentChildName = PRESET_PROFILES.weak_attention.name;
let sessions = PRESET_PROFILES.weak_attention.sessions();

document.addEventListener("DOMContentLoaded", () => {
  initTabs();
  initProfileSelector();
  initSimulatorForm();
  initJsonControls();
  renderAll();
});

function initTabs() {
  const buttons = document.querySelectorAll(".tab-btn");
  buttons.forEach((btn) => {
    btn.addEventListener("click", () => {
      buttons.forEach((b) => b.classList.remove("active"));
      document.querySelectorAll(".tab-panel").forEach((p) => p.classList.remove("active"));
      btn.classList.add("active");
      const target = document.getElementById(btn.dataset.tab);
      if (target) target.classList.add("active");
    });
  });
}

function initProfileSelector() {
  const select = document.getElementById("profile-select");
  Object.entries(PRESET_PROFILES).forEach(([key, prof]) => {
    const opt = document.createElement("option");
    opt.value = key;
    opt.textContent = prof.name;
    if (key === "weak_attention") opt.selected = true;
    select.appendChild(opt);
  });

  select.addEventListener("change", () => {
    const key = select.value;
    if (PRESET_PROFILES[key]) {
      currentChildName = PRESET_PROFILES[key].name;
      sessions = PRESET_PROFILES[key].sessions();
      renderAll();
    }
  });

  document.getElementById("btn-reset-empty").addEventListener("click", () => {
    currentChildName = "طفل جديد (سجل فارغ)";
    sessions = [];
    renderAll();
  });
}

function initSimulatorForm() {
  const gameSelect = document.getElementById("sim-game");
  Object.values(GAMES).forEach((g) => {
    const opt = document.createElement("option");
    opt.value = g.id;
    opt.textContent = `Adventure ${g.adventure} - ${g.name} [${g.skill}]`;
    gameSelect.appendChild(opt);
  });

  gameSelect.addEventListener("change", () => {
    renderGameMetricsFields(gameSelect.value);
    updateLivePreview();
  });

  document.getElementById("sim-difficulty").addEventListener("change", updateLivePreview);
  document.getElementById("sim-duration").addEventListener("input", updateLivePreview);
  document.getElementById("sim-hints").addEventListener("input", updateLivePreview);
  document.getElementById("sim-completed").addEventListener("change", updateLivePreview);
  document.getElementById("sim-age").addEventListener("change", updateLivePreview);

  document.getElementById("preset-good").addEventListener("click", () => applyGamePreset("good"));
  document.getElementById("preset-avg").addEventListener("click", () => applyGamePreset("avg"));
  document.getElementById("preset-weak").addEventListener("click", () => applyGamePreset("weak"));

  document.getElementById("btn-add-session").addEventListener("click", () => {
    const gameId = gameSelect.value;
    const difficulty = Number(document.getElementById("sim-difficulty").value);
    const common = readCommonInputs();
    const metrics = readMetricsInputs(gameId);

    const newSess = makeSession(gameId, difficulty, metrics, common, 0);
    sessions.push(newSess);
    renderAll();

    const statusEl = document.getElementById("sim-added-msg");
    statusEl.textContent = `تمت إضافة الجلسة بنجاح: ${GAMES[gameId].name} (${DIFFICULTY_LABELS[difficulty]}) - Score: ${newSess.normalized_score}`;
    statusEl.style.display = "block";
    setTimeout(() => { statusEl.style.display = "none"; }, 4000);
  });

  renderGameMetricsFields(gameSelect.value);
  updateLivePreview();
}

function renderGameMetricsFields(gameId) {
  const container = document.getElementById("sim-metrics-container");
  const game = GAMES[gameId];
  container.innerHTML = "";

  game.fields.forEach((f) => {
    const wrap = document.createElement("div");
    wrap.className = "form-group";

    const label = document.createElement("label");
    label.setAttribute("for", `metric-${f.key}`);
    label.textContent = f.label;
    wrap.appendChild(label);

    let input;
    if (f.type === "select") {
      input = document.createElement("select");
      f.options.forEach((optVal) => {
        const opt = document.createElement("option");
        opt.value = optVal;
        opt.textContent = optVal;
        if (optVal === f.default) opt.selected = true;
        input.appendChild(opt);
      });
    } else {
      input = document.createElement("input");
      input.type = "number";
      input.min = f.min;
      input.max = f.max;
      if (f.step) input.step = f.step;
      input.value = f.default;
    }

    input.id = `metric-${f.key}`;
    input.dataset.key = f.key;
    input.addEventListener("input", updateLivePreview);
    input.addEventListener("change", updateLivePreview);

    wrap.appendChild(input);
    container.appendChild(wrap);
  });
}

function applyGamePreset(presetKey) {
  const gameId = document.getElementById("sim-game").value;
  const preset = GAMES[gameId].presets[presetKey];
  if (!preset) return;

  GAMES[gameId].fields.forEach((f) => {
    const el = document.getElementById(`metric-${f.key}`);
    if (el && preset[f.key] !== undefined) {
      el.value = preset[f.key];
    }
  });

  document.getElementById("sim-duration").value = preset.duration_seconds;
  document.getElementById("sim-hints").value = preset.hints_used;
  document.getElementById("sim-completed").value = preset.is_completed ? "true" : "false";

  updateLivePreview();
}

function readCommonInputs() {
  return {
    duration_seconds: Number(document.getElementById("sim-duration").value) || 60,
    hints_used: Number(document.getElementById("sim-hints").value) || 0,
    is_completed: document.getElementById("sim-completed").value === "true",
    age_months: Number(document.getElementById("sim-age").value) || 84
  };
}

function readMetricsInputs(gameId) {
  const metrics = {};
  GAMES[gameId].fields.forEach((f) => {
    const el = document.getElementById(`metric-${f.key}`);
    if (el) {
      metrics[f.key] = f.type === "select" ? el.value : Number(el.value);
    }
  });
  return metrics;
}

function updateLivePreview() {
  const gameId = document.getElementById("sim-game").value;
  const difficulty = Number(document.getElementById("sim-difficulty").value);
  const common = { ...readCommonInputs(), difficulty_level: difficulty };
  const metrics = readMetricsInputs(gameId);

  const rawScore = computeNormalizedScore(gameId, metrics, common);
  const mult = DIFFICULTY_MULTIPLIERS[difficulty] || 0.80;
  const weighted = round1(rawScore * mult);

  document.getElementById("preview-raw-score").textContent = rawScore;
  document.getElementById("preview-multiplier").textContent = `${DIFFICULTY_LABELS[difficulty]} (x${mult})`;
  document.getElementById("preview-weighted-score").textContent = weighted;
}

function renderAll() {
  const engineResult = runRuleEngine(currentChildName, sessions);
  const report = generateParentReport(currentChildName, sessions, engineResult);

  renderHeaderSummary(engineResult);
  renderSkillsGrid(engineResult.profiles);
  renderRecommendations(engineResult);
  renderRuleTrace(engineResult.trace);
  renderHistoryTable();
  renderParentReport(report);
  renderJsonOutput(engineResult, report);
}

function renderHeaderSummary(engineResult) {
  document.getElementById("active-child-label").textContent = currentChildName;
  document.getElementById("active-sessions-count").textContent = `${sessions.length} جلسات`;
  document.getElementById("active-adv2-status").textContent = engineResult.adventure2Unlocked
    ? "Adventure 2: مفتوح"
    : "Adventure 2: مغلق";
}

function renderSkillsGrid(profiles) {
  const container = document.getElementById("skills-grid");
  container.innerHTML = "";

  Object.values(profiles).forEach((p) => {
    const card = document.createElement("div");
    card.className = "card";

    const breakdownHtml = Object.values(p.breakdown)
      .map((b) => {
        const scoreTxt = b.ema_score !== null ? `${b.ema_score} (${b.sessions} جلسات)` : "لم يلعب بعد";
        return `<li><strong>${b.game_name}:</strong> <span class="mono">${scoreTxt}</span></li>`;
      })
      .join("");

    card.innerHTML = `
      <div class="card-title">
        <span>${p.label}</span>
        <span class="tag">${p.level}</span>
      </div>
      <div class="kpi-value mono">${p.current_score} / 100</div>
      <div class="progress-track">
        <div class="progress-fill" style="width: ${p.current_score}%;"></div>
      </div>
      <div class="kpi-label">
        Trend: <span class="mono">${p.trend} (${p.trend_value >= 0 ? "+" : ""}${p.trend_value})</span> |
        Sessions: <span class="mono">${p.total_sessions}</span>
      </div>
      <hr class="divider">
      <ul class="list-clean">${breakdownHtml}</ul>
    `;
    container.appendChild(card);
  });
}

function renderRecommendations(engineResult) {
  const container = document.getElementById("recommendations-list");
  container.innerHTML = "";

  engineResult.recommendations.forEach((rec) => {
    const item = document.createElement("div");
    item.className = "card card-highlight";
    item.innerHTML = `
      <div class="rule-header">
        <span class="rule-title">${rec.title}</span>
        <span class="tag tag-solid">Priority ${rec.priority} | ${rec.type}</span>
      </div>
      <p class="rule-desc">${rec.detail}</p>
    `;
    container.appendChild(item);
  });
}

function renderRuleTrace(trace) {
  const container = document.getElementById("rule-trace-list");
  container.innerHTML = "";

  trace.forEach((t) => {
    const div = document.createElement("div");
    div.className = `rule-item ${t.fired ? "" : "rule-inactive"}`;
    div.innerHTML = `
      <div class="rule-header">
        <span class="rule-title">${t.rule}</span>
        <span class="tag ${t.fired ? "tag-solid" : "tag-muted"}">${t.fired ? "FIRED" : "NOT FIRED"}</span>
      </div>
      <div class="rule-desc">${t.result}</div>
      <div class="rule-condition mono">Condition: ${t.condition}</div>
    `;
    container.appendChild(div);
  });
}

function renderHistoryTable() {
  const tbody = document.getElementById("history-tbody");
  tbody.innerHTML = "";

  if (sessions.length === 0) {
    const tr = document.createElement("tr");
    tr.innerHTML = `<td colspan="8" style="text-align:center;">لا توجد جلسات مسجلة بعد. أضف جلسة من تبويب محاكاة جلسة جديدة.</td>`;
    tbody.appendChild(tr);
    return;
  }

  [...sessions].reverse().forEach((s, idx) => {
    const tr = document.createElement("tr");
    tr.innerHTML = `
      <td class="mono">${sessions.length - idx}</td>
      <td>${GAMES[s.game_id].name}</td>
      <td class="mono">Adv ${s.adventure_id}</td>
      <td class="mono">${DIFFICULTY_LABELS[s.difficulty_level]} (${s.difficulty_level})</td>
      <td class="mono">${s.normalized_score}</td>
      <td class="mono">${s.weighted_score}</td>
      <td class="mono">${s.duration_seconds}s</td>
      <td>${s.is_completed ? "مكتملة" : "غير مكتملة"}</td>
    `;
    tbody.appendChild(tr);
  });
}

function renderParentReport(report) {
  document.getElementById("rep-total-sessions").textContent = report.summary.total_sessions;
  document.getElementById("rep-play-time").textContent = `${report.summary.total_play_time_minutes} دقيقة`;
  document.getElementById("rep-comp-rate").textContent = `${report.summary.completion_rate_percent}%`;
  document.getElementById("rep-adv2").textContent = report.summary.adventure_2_unlocked ? "مفتوح" : "مغلق";

  const strList = document.getElementById("rep-strengths");
  strList.innerHTML = report.strengths.map((s) => `<li>${s}</li>`).join("");

  const impList = document.getElementById("rep-improvements");
  impList.innerHTML = report.areas_for_improvement.map((s) => `<li>${s}</li>`).join("");

  const tipsList = document.getElementById("rep-tips");
  tipsList.innerHTML = report.parent_tips.map((s) => `<li>${s}</li>`).join("");
}

function initJsonControls() {
  document.getElementById("json-view-select").addEventListener("change", () => {
    const engineResult = runRuleEngine(currentChildName, sessions);
    const report = generateParentReport(currentChildName, sessions, engineResult);
    renderJsonOutput(engineResult, report);
  });

  document.getElementById("btn-copy-json").addEventListener("click", () => {
    const text = document.getElementById("json-output").textContent;
    navigator.clipboard.writeText(text).then(() => {
      const btn = document.getElementById("btn-copy-json");
      btn.textContent = "تم النسخ";
      setTimeout(() => { btn.textContent = "نسخ JSON"; }, 2000);
    });
  });
}

function renderJsonOutput(engineResult, report) {
  const mode = document.getElementById("json-view-select").value;
  let data;

  if (mode === "parent_report") {
    data = report;
  } else if (mode === "recommendations") {
    data = {
      child_name: currentChildName,
      is_cold_start: engineResult.isColdStart,
      adventure_2_unlocked: engineResult.adventure2Unlocked,
      skill_profiles: engineResult.profiles,
      recommendations: engineResult.recommendations
    };
  } else {
    data = sessions.length ? sessions[sessions.length - 1] : { message: "No sessions recorded yet" };
  }

  document.getElementById("json-output").textContent = JSON.stringify(data, null, 2);
}
