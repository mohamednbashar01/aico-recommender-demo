// Rule-Based Recommendation Engine & Skill Scoring Model (v2.0 - Accuracy-Hardened)
// Pure JavaScript implementation matching the updated Backend Specification

const DIFFICULTY_LABELS = {
  1: "Easy",
  2: "Medium",
  3: "Hard"
};

// Gentle difficulty multipliers to avoid Easy-ceiling distortion (max Easy = 80)
const DIFFICULTY_MULTIPLIERS = {
  1: 0.80,
  2: 0.92,
  3: 1.00
};

const SKILL_WEIGHTS = {
  problem_solving: { maze: 0.55, maze_arrows: 0.45 },
  attention: { spot_difference: 0.35, find_objects: 0.35, sounds_sequence: 0.30 },
  memory: { image_memory: 0.50, shopping_mission: 0.50 }
};

const SKILL_LABELS = {
  problem_solving: "Problem Solving (حل المشكلات)",
  attention: "Attention (الانتباه)",
  memory: "Memory (الذاكرة)"
};

// Age-based time multipliers
function getAgeTimeMultiplier(ageMonths) {
  const age = Number(ageMonths) || 84; // default 7 years
  if (age < 84) return 1.30;      // 4-6 years
  if (age < 120) return 1.00;     // 7-9 years
  return 0.85;                    // 10-12 years
}

function getGameTimeLimit(gameId, difficulty, ageMonths) {
  const base = GAMES[gameId]?.baseTimeLimit || 90;
  const diffScale = difficulty === 1 ? 1.0 : difficulty === 2 ? 1.2 : 1.4;
  return Math.round(base * diffScale * getAgeTimeMultiplier(ageMonths));
}

const GAMES = {
  maze: {
    id: "maze",
    name: "المتاهة (Maze)",
    adventure: 1,
    skill: "problem_solving",
    baseTimeLimit: 90,
    fields: [
      { key: "optimal_path_length", label: "Optimal Path Length", type: "number", min: 5, max: 100, default: 12 },
      { key: "actual_path_length", label: "Actual Path Length", type: "number", min: 0, max: 200, default: 15 },
      { key: "progress_ratio", label: "Progress Ratio (0-1)", type: "number", min: 0, max: 1, step: 0.05, default: 1.0 },
      { key: "wrong_turns", label: "Wrong Turns", type: "number", min: 0, max: 50, default: 2 },
      { key: "backtrack_count", label: "Backtrack Count", type: "number", min: 0, max: 50, default: 1 },
      { key: "dead_ends_hit", label: "Dead Ends Hit", type: "number", min: 0, max: 30, default: 1 },
      { key: "avg_junction_time_ms", label: "Avg Junction Time (ms)", type: "number", min: 100, max: 30000, default: 1800 }
    ],
    presets: {
      good: { optimal_path_length: 12, actual_path_length: 13, progress_ratio: 1.0, wrong_turns: 1, backtrack_count: 0, dead_ends_hit: 0, avg_junction_time_ms: 1500, hints_used: 0, duration_seconds: 42, is_completed: true },
      avg: { optimal_path_length: 12, actual_path_length: 18, progress_ratio: 1.0, wrong_turns: 4, backtrack_count: 2, dead_ends_hit: 2, avg_junction_time_ms: 2500, hints_used: 1, duration_seconds: 75, is_completed: true },
      weak: { optimal_path_length: 12, actual_path_length: 20, progress_ratio: 0.35, wrong_turns: 9, backtrack_count: 6, dead_ends_hit: 5, avg_junction_time_ms: 4000, hints_used: 3, duration_seconds: 115, is_completed: false }
    }
  },
  spot_difference: {
    id: "spot_difference",
    name: "اكتشف المختلف (Spot Difference)",
    adventure: 1,
    skill: "attention",
    baseTimeLimit: 120,
    fields: [
      { key: "total_differences", label: "Total Differences", type: "number", min: 1, max: 20, default: 5 },
      { key: "found_differences", label: "Found Differences", type: "number", min: 0, max: 20, default: 4 },
      { key: "wrong_taps", label: "Wrong Taps", type: "number", min: 0, max: 50, default: 2 },
      { key: "time_per_difference_ms", label: "Time per Difference (ms)", type: "number", min: 500, max: 60000, default: 6000 },
      { key: "first_find_time_ms", label: "First Find Time (ms)", type: "number", min: 500, max: 60000, default: 4000 }
    ],
    presets: {
      good: { total_differences: 5, found_differences: 5, wrong_taps: 1, time_per_difference_ms: 4500, first_find_time_ms: 2500, hints_used: 0, duration_seconds: 38, is_completed: true },
      avg: { total_differences: 5, found_differences: 4, wrong_taps: 4, time_per_difference_ms: 8000, first_find_time_ms: 5000, hints_used: 1, duration_seconds: 70, is_completed: true },
      weak: { total_differences: 5, found_differences: 2, wrong_taps: 9, time_per_difference_ms: 15000, first_find_time_ms: 12000, hints_used: 3, duration_seconds: 110, is_completed: false }
    }
  },
  image_memory: {
    id: "image_memory",
    name: "تذكّر الصور (Image Memory)",
    adventure: 1,
    skill: "memory",
    baseTimeLimit: 60,
    fields: [
      { key: "images_shown", label: "Images Shown (Old)", type: "number", min: 2, max: 20, default: 6 },
      { key: "test_images_total", label: "Test Images Total", type: "number", min: 4, max: 40, default: 12 },
      { key: "correct_recognitions", label: "Correct Recognitions", type: "number", min: 0, max: 20, default: 5 },
      { key: "false_positives", label: "False Positives", type: "number", min: 0, max: 20, default: 1 },
      { key: "false_negatives", label: "False Negatives", type: "number", min: 0, max: 20, default: 1 },
      { key: "response_time_per_image_ms", label: "Response Time / Image (ms)", type: "number", min: 300, max: 20000, default: 2500 }
    ],
    presets: {
      good: { images_shown: 6, test_images_total: 12, correct_recognitions: 6, false_positives: 0, false_negatives: 0, response_time_per_image_ms: 1800, hints_used: 0, duration_seconds: 35, is_completed: true },
      avg: { images_shown: 6, test_images_total: 12, correct_recognitions: 4, false_positives: 2, false_negatives: 2, response_time_per_image_ms: 3200, hints_used: 1, duration_seconds: 50, is_completed: true },
      weak: { images_shown: 6, test_images_total: 12, correct_recognitions: 2, false_positives: 4, false_negatives: 4, response_time_per_image_ms: 5500, hints_used: 2, duration_seconds: 75, is_completed: false }
    }
  },
  shopping_mission: {
    id: "shopping_mission",
    name: "Shopping Mission",
    adventure: 2,
    skill: "memory",
    baseTimeLimit: 90,
    fields: [
      { key: "items_to_remember", label: "Items to Remember", type: "number", min: 2, max: 15, default: 5 },
      { key: "correct_items_picked", label: "Correct Items Picked", type: "number", min: 0, max: 15, default: 4 },
      { key: "wrong_items_picked", label: "Wrong Items Picked", type: "number", min: 0, max: 20, default: 1 },
      { key: "pick_order_accuracy", label: "Pick Order Accuracy (0-1)", type: "number", min: 0, max: 1, step: 0.05, default: 0.8 },
      { key: "time_viewing_list_ms", label: "Time Viewing List (ms)", type: "number", min: 1000, max: 60000, default: 8000 }
    ],
    presets: {
      good: { items_to_remember: 5, correct_items_picked: 5, wrong_items_picked: 0, pick_order_accuracy: 0.95, time_viewing_list_ms: 6000, hints_used: 0, duration_seconds: 40, is_completed: true },
      avg: { items_to_remember: 5, correct_items_picked: 4, wrong_items_picked: 2, pick_order_accuracy: 0.65, time_viewing_list_ms: 9000, hints_used: 1, duration_seconds: 72, is_completed: true },
      weak: { items_to_remember: 5, correct_items_picked: 2, wrong_items_picked: 5, pick_order_accuracy: 0.30, time_viewing_list_ms: 12000, hints_used: 3, duration_seconds: 110, is_completed: false }
    }
  },
  maze_arrows: {
    id: "maze_arrows",
    name: "Maze Arrows",
    adventure: 2,
    skill: "problem_solving",
    baseTimeLimit: 75,
    fields: [
      { key: "total_steps", label: "Total Steps", type: "number", min: 3, max: 50, default: 10 },
      { key: "correct_arrows", label: "Correct Arrows", type: "number", min: 0, max: 50, default: 8 },
      { key: "wrong_arrows", label: "Wrong Arrows", type: "number", min: 0, max: 50, default: 2 },
      { key: "self_corrections", label: "Self Corrections", type: "number", min: 0, max: 20, default: 1 },
      { key: "streak_max", label: "Max Correct Streak", type: "number", min: 0, max: 50, default: 6 },
      { key: "avg_decision_time_ms", label: "Avg Decision Time (ms)", type: "number", min: 200, max: 20000, default: 2200 }
    ],
    presets: {
      good: { total_steps: 10, correct_arrows: 10, wrong_arrows: 0, self_corrections: 0, streak_max: 10, avg_decision_time_ms: 1400, hints_used: 0, duration_seconds: 32, is_completed: true },
      avg: { total_steps: 10, correct_arrows: 7, wrong_arrows: 3, self_corrections: 1, streak_max: 4, avg_decision_time_ms: 2600, hints_used: 1, duration_seconds: 60, is_completed: true },
      weak: { total_steps: 10, correct_arrows: 3, wrong_arrows: 7, self_corrections: 0, streak_max: 2, avg_decision_time_ms: 4500, hints_used: 3, duration_seconds: 95, is_completed: false }
    }
  },
  find_objects: {
    id: "find_objects",
    name: "Find the Objects",
    adventure: 2,
    skill: "attention",
    baseTimeLimit: 120,
    fields: [
      { key: "objects_to_find", label: "Objects to Find", type: "number", min: 1, max: 30, default: 8 },
      { key: "objects_found", label: "Objects Found", type: "number", min: 0, max: 30, default: 6 },
      { key: "wrong_selections", label: "Wrong Selections", type: "number", min: 0, max: 50, default: 2 },
      { key: "objects_found_first_30s", label: "Found in First 30s", type: "number", min: 0, max: 30, default: 3 },
      { key: "attention_decay_rate", label: "Attention Decay Rate (0-1)", type: "number", min: 0, max: 1, step: 0.05, default: 0.2 },
      { key: "search_pattern", label: "Search Pattern", type: "select", options: ["systematic", "mixed", "random"], default: "systematic" }
    ],
    presets: {
      good: { objects_to_find: 8, objects_found: 8, wrong_selections: 0, objects_found_first_30s: 5, attention_decay_rate: 0.1, search_pattern: "systematic", hints_used: 0, duration_seconds: 40, is_completed: true },
      avg: { objects_to_find: 8, objects_found: 6, wrong_selections: 3, objects_found_first_30s: 3, attention_decay_rate: 0.35, search_pattern: "mixed", hints_used: 1, duration_seconds: 75, is_completed: true },
      weak: { objects_to_find: 8, objects_found: 3, wrong_selections: 8, objects_found_first_30s: 1, attention_decay_rate: 0.75, search_pattern: "random", hints_used: 3, duration_seconds: 112, is_completed: false }
    }
  },
  sounds_sequence: {
    id: "sounds_sequence",
    name: "Sounds Sequence",
    adventure: 2,
    skill: "attention",
    baseTimeLimit: 60,
    fields: [
      { key: "sequence_length", label: "Sequence Length", type: "number", min: 2, max: 20, default: 6 },
      { key: "correct_sequence_items", label: "Correct Items", type: "number", min: 0, max: 20, default: 5 },
      { key: "longest_correct_run", label: "Longest Correct Run", type: "number", min: 0, max: 20, default: 4 },
      { key: "error_position_ratio", label: "Error Position Ratio (0-1)", type: "number", min: 0, max: 1, step: 0.05, default: 0.25 },
      { key: "replay_requests", label: "Replay Requests", type: "number", min: 0, max: 10, default: 1 },
      { key: "response_time_ms", label: "Response Time (ms)", type: "number", min: 300, max: 20000, default: 2500 }
    ],
    presets: {
      good: { sequence_length: 6, correct_sequence_items: 6, longest_correct_run: 6, error_position_ratio: 0.0, replay_requests: 0, response_time_ms: 1500, hints_used: 0, duration_seconds: 34, is_completed: true },
      avg: { sequence_length: 6, correct_sequence_items: 4, longest_correct_run: 3, error_position_ratio: 0.35, replay_requests: 1, response_time_ms: 3000, hints_used: 1, duration_seconds: 55, is_completed: true },
      weak: { sequence_length: 6, correct_sequence_items: 2, longest_correct_run: 1, error_position_ratio: 0.75, replay_requests: 3, response_time_ms: 5200, hints_used: 2, duration_seconds: 80, is_completed: false }
    }
  }
};

function clamp(val, min = 0, max = 100) {
  return Math.max(min, Math.min(max, val));
}

function round1(val) {
  return Math.round(val * 10) / 10;
}

function zScore(p) {
  const clipped = clamp(p, 0.01, 0.99);
  const a = [2.50662823884, -18.61500062529, 41.39119773534, -25.44106049637];
  const b = [-8.47351093090, 23.08336743743, -21.06224101826, 3.13082909833];
  const c = [0.3374754822726147, 0.9761690190917186, 0.1607979714918209, 0.0276438810333863, 0.0038405729373609, 0.0003951896511919, 0.0000321767881768, 0.0000002888167364, 0.0000003960315187];
  let y = clipped - 0.5;
  if (Math.abs(y) < 0.42) {
    let r = y * y;
    return y * (((a[3] * r + a[2]) * r + a[1]) * r + a[0]) / ((((b[3] * r + b[2]) * r + b[1]) * r + b[0]) * r + 1);
  }
  let r = y > 0 ? 1 - clipped : clipped;
  r = Math.log(-Math.log(r));
  let x = c[0] + r * (c[1] + r * (c[2] + r * (c[3] + r * (c[4] + r * (c[5] + r * (c[6] + r * (c[7] + r * c[8])))))));
  return y < 0 ? -x : x;
}

function computeNormalizedScore(gameId, metrics, sessionCommon) {
  const duration = Number(sessionCommon.duration_seconds) || 60;
  const difficulty = Number(sessionCommon.difficulty_level) || 1;
  const ageMonths = Number(sessionCommon.age_months) || 84;
  const timeLimit = getGameTimeLimit(gameId, difficulty, ageMonths);
  const timeBonus = Math.max(0, 1 - duration / timeLimit);
  const hintsUsed = Number(sessionCommon.hints_used) || 0;
  const maxHints = 3;
  const isCompleted = Boolean(sessionCommon.is_completed);
  const completionBonus = isCompleted ? 1 : 0;

  let score = 0;

  if (gameId === "maze") {
    const opt = Math.max(1, Number(metrics.optimal_path_length) || 12);
    const act = Math.max(opt, Number(metrics.actual_path_length) || opt);
    const progress = isCompleted ? 1.0 : clamp(Number(metrics.progress_ratio ?? 0.3), 0, 1);
    const pathEfficiency = clamp((opt / act) * progress, 0, 1);
    const combinedErrors =
      (Number(metrics.wrong_turns) || 0) +
      0.5 * (Number(metrics.backtrack_count) || 0) +
      0.5 * (Number(metrics.dead_ends_hit) || 0);
    const errorFactor = Math.max(0, 1 - combinedErrors / 15);
    const hintFactor = Math.max(0, 1 - hintsUsed / maxHints);

    score =
      pathEfficiency * 35 +
      hintFactor * 20 +
      errorFactor * 20 +
      timeBonus * 15 +
      completionBonus * 10;
  } else if (gameId === "spot_difference") {
    const total = Math.max(1, Number(metrics.total_differences) || 5);
    const found = clamp(Number(metrics.found_differences) || 0, 0, total);
    const wrong = Math.max(0, Number(metrics.wrong_taps) || 0);
    const completionRate = found / total;
    const accuracyRate = found + wrong > 0 ? found / (found + wrong) : 0;
    const tapFactor = Math.max(0, 1 - wrong / 10);
    const speedFactor = clamp(1 - (Number(metrics.time_per_difference_ms) || 6000) / 20000, 0, 1);
    const hintFactor = Math.max(0, 1 - hintsUsed / maxHints);

    score =
      completionRate * 25 +
      accuracyRate * 25 +
      tapFactor * 20 +
      ((timeBonus + speedFactor) / 2) * 10 +
      hintFactor * 10 +
      completionBonus * 10;
  } else if (gameId === "image_memory") {
    const shown = Math.max(1, Number(metrics.images_shown) || 6);
    const totalTest = Math.max(shown + 1, Number(metrics.test_images_total) || 12);
    const newImages = totalTest - shown;
    const correctRec = clamp(Number(metrics.correct_recognitions) || 0, 0, shown);
    const fn = clamp(Number(metrics.false_negatives ?? (shown - correctRec)), 0, shown);
    const fp = clamp(Number(metrics.false_positives) || 0, 0, newImages);
    const correctRej = newImages - fp;

    const hitRate = correctRec / Math.max(1, correctRec + fn);
    const faRate = fp / Math.max(1, newImages);
    const recAccuracy = (correctRec + correctRej) / totalTest;

    // d-prime sensitivity (prevents "say new to everything" exploit)
    const dPrime = Math.max(0, zScore(hitRate) - zScore(faRate));
    const normDPrime = clamp(dPrime / 3, 0, 1);

    // Require positive hitRate to earn false-positive credit (fixes All-New = 52 > Random = 47)
    const fpFactor = Math.max(0, 1 - fp / newImages) * hitRate;
    const respTime = Number(metrics.response_time_per_image_ms) || 2500;
    const respBonus = clamp(1 - respTime / 8000, 0, 1);

    score =
      recAccuracy * 20 +
      hitRate * 20 +
      normDPrime * 30 +
      fpFactor * 10 +
      respBonus * 10 +
      completionBonus * 10;
  } else if (gameId === "shopping_mission") {
    const items = Math.max(1, Number(metrics.items_to_remember) || 5);
    const correct = clamp(Number(metrics.correct_items_picked) || 0, 0, items);
    const wrong = Math.max(0, Number(metrics.wrong_items_picked) || 0);
    const recall = correct / items;
    const precision = correct + wrong > 0 ? correct / (correct + wrong) : 0;
    const orderAcc = clamp(Number(metrics.pick_order_accuracy) || 0, 0, 1);
    const shelfItems = items * 3;
    const wrongFactor = Math.max(0, 1 - wrong / shelfItems);

    score =
      recall * 25 +
      precision * 25 +
      orderAcc * 15 +
      wrongFactor * 15 +
      timeBonus * 10 +
      completionBonus * 10;
  } else if (gameId === "maze_arrows") {
    const steps = Math.max(1, Number(metrics.total_steps) || 10);
    const correct = clamp(Number(metrics.correct_arrows) || 0, 0, steps);
    const wrong = Math.max(0, Number(metrics.wrong_arrows) || 0);
    const streak = clamp(Number(metrics.streak_max) || 0, 0, steps);
    const selfCorr = Math.max(0, Number(metrics.self_corrections) || 0);

    const planning = correct / steps;
    const streakFactor = streak / steps;
    const wrongFactor = Math.max(0, 1 - wrong / steps);
    // Fix: do not penalize a perfect child with 0 wrong_arrows
    const selfCorrBonus = wrong === 0 && planning >= 1.0
      ? 1.0
      : Math.min(1, selfCorr / Math.max(1, wrong));

    score =
      planning * 30 +
      streakFactor * 15 +
      wrongFactor * 20 +
      timeBonus * 15 +
      selfCorrBonus * 10 +
      completionBonus * 10;
  } else if (gameId === "find_objects") {
    const toFind = Math.max(1, Number(metrics.objects_to_find) || 8);
    const found = clamp(Number(metrics.objects_found) || 0, 0, toFind);
    const wrong = Math.max(0, Number(metrics.wrong_selections) || 0);
    const decay = clamp(Number(metrics.attention_decay_rate) || 0, 0, 1);
    const first30Ratio = clamp((Number(metrics.objects_found_first_30s) || 0) / Math.max(1, toFind / 2), 0, 1);
    const accuracyRate = found + wrong > 0 ? found / (found + wrong) : 0;
    const sysBonus = metrics.search_pattern === "systematic" ? 1.0 : 0.5;

    score =
      (found / toFind) * 25 +
      accuracyRate * 25 +
      (1 - decay) * 15 +
      ((timeBonus + first30Ratio) / 2) * 15 +
      sysBonus * 10 +
      completionBonus * 10;
  } else if (gameId === "sounds_sequence") {
    const len = Math.max(1, Number(metrics.sequence_length) || 6);
    const correct = clamp(Number(metrics.correct_sequence_items) || 0, 0, len);
    const run = clamp(Number(metrics.longest_correct_run) || 0, 0, len);
    const errRatio = clamp(Number(metrics.error_position_ratio) || 0, 0, 1);
    const replays = Math.max(0, Number(metrics.replay_requests) || 0);
    const respTime = Number(metrics.response_time_ms) || 2500;
    const respBonus = clamp(1 - respTime / 8000, 0, 1);

    score =
      (correct / len) * 25 +
      (run / len) * 20 +
      (1 - errRatio) * 20 +
      Math.max(0, 1 - replays / 4) * 15 +
      respBonus * 10 +
      completionBonus * 10;
  }

  // Cap incomplete sessions so quitting early can never produce a high score
  if (!isCompleted) {
    score = Math.min(score, 45);
  }

  return round1(clamp(score, 0, 100));
}

function getSkillLevelLabel(score) {
  if (score < 30) return "Needs Support (ضعيف)";
  if (score < 50) return "Developing (بيتطور)";
  if (score < 70) return "Competent (كويس)";
  if (score < 85) return "Proficient (شاطر)";
  return "Advanced (متميز)";
}

// Require >= 6 chronological sessions for reliable trend (last 3 vs previous 3)
function getTrendInfo(scores) {
  if (scores.length < 6) {
    return { label: "Insufficient Data (<6)", value: 0, reliable: false };
  }
  const last3 = scores.slice(-3);
  const prev3 = scores.slice(-6, -3);
  const avgLast = last3.reduce((a, b) => a + b, 0) / last3.length;
  const avgPrev = prev3.reduce((a, b) => a + b, 0) / prev3.length;
  const diff = round1(avgLast - avgPrev);

  let label = "Stable";
  if (diff > 10) label = "Improving Fast";
  else if (diff > 3) label = "Improving";
  else if (diff < -10) label = "Declining Fast";
  else if (diff < -3) label = "Declining";

  return { label, value: diff, reliable: true };
}

function computeEMA(scores, alpha = 0.3) {
  if (scores.length === 0) return 0;
  let ema = scores[0];
  for (let i = 1; i < scores.length; i++) {
    ema = alpha * scores[i] + (1 - alpha) * ema;
  }
  return round1(ema);
}

function computeSkillProfiles(sessions) {
  const profiles = {};
  const chronoSessions = [...sessions].sort((a, b) => new Date(a.ended_at) - new Date(b.ended_at));

  for (const [skillName, gameWeights] of Object.entries(SKILL_WEIGHTS)) {
    const breakdown = {};
    let weightedSum = 0;
    let activeWeightSum = 0;
    let totalSessions = 0;

    for (const [gameId, weight] of Object.entries(gameWeights)) {
      const gameSessions = chronoSessions.filter((s) => s.game_id === gameId);
      if (gameSessions.length > 0) {
        const wScores = gameSessions.map((s) => s.weighted_score);
        const ema = computeEMA(wScores, 0.3);
        const bestLevel = Math.max(...gameSessions.map((s) => s.difficulty_level));
        const bestScore = Math.max(...gameSessions.map((s) => s.normalized_score));

        breakdown[gameId] = {
          game_name: GAMES[gameId].name,
          ema_score: ema,
          sessions: gameSessions.length,
          best_level: bestLevel,
          best_score: bestScore
        };

        weightedSum += weight * ema;
        activeWeightSum += weight;
        totalSessions += gameSessions.length;
      } else {
        breakdown[gameId] = {
          game_name: GAMES[gameId].name,
          ema_score: null,
          sessions: 0,
          best_level: 0,
          best_score: 0
        };
      }
    }

    // Chronological scores across ALL games of this skill (fixes Trend grouping bug!)
    const skillGameIds = Object.keys(gameWeights);
    const skillChronoScores = chronoSessions
      .filter((s) => skillGameIds.includes(s.game_id))
      .map((s) => s.weighted_score);

    const currentScore = activeWeightSum > 0 ? round1(weightedSum / activeWeightSum) : 0;
    const trend = getTrendInfo(skillChronoScores);

    profiles[skillName] = {
      skill_name: skillName,
      label: SKILL_LABELS[skillName],
      current_score: currentScore,
      level: totalSessions > 0 ? getSkillLevelLabel(currentScore) : "No Data Yet",
      trend: trend.label,
      trend_value: trend.value,
      trend_reliable: trend.reliable,
      total_sessions: totalSessions,
      breakdown
    };
  }

  return profiles;
}

function runRuleEngine(childName, sessions) {
  const chronoSessions = [...sessions].sort((a, b) => new Date(a.ended_at) - new Date(b.ended_at));
  const profiles = computeSkillProfiles(chronoSessions);
  const trace = [];
  const recommendations = [];

  // Cold Start: must have at least 1 session in EACH of the 3 Adventure 1 games
  const adv1Ids = ["maze", "spot_difference", "image_memory"];
  const unplayedAdv1 = adv1Ids.filter((gid) => !chronoSessions.some((s) => s.game_id === gid));

  if (unplayedAdv1.length > 0) {
    const nextAssessGame = unplayedAdv1[0];
    trace.push({
      rule: "Cold Start Assessment",
      fired: true,
      priority: 0,
      condition: `Unplayed Adv1 games: ${unplayedAdv1.join(", ")}`,
      result: `Assessment Mode: وجّه الطفل للعبة ${GAMES[nextAssessGame].name} على مستوى Easy (1) لاستكمال التقييم المبدئي.`
    });
    return {
      profiles,
      isColdStart: true,
      recommendations: [
        {
          priority: 0,
          type: "ASSESSMENT_MODE",
          title: `وضع التقييم المبدئي — العب: ${GAMES[nextAssessGame].name} (Easy)`,
          detail: `تبقى ${unplayedAdv1.length} ألعاب في Adventure 1 لتكوين تقييم دقيق للمهارات الثلاث (${unplayedAdv1.map((g) => GAMES[g].name).join("، ")}).`
        }
      ],
      trace,
      adventure2Unlocked: false,
      nextGame: { game_id: nextAssessGame, difficulty: 1, reason: "استكمال التقييم المبدئي" }
    };
  }

  // Rule 6: Engagement Protection
  const recent5 = chronoSessions.slice(-5);
  const recent10 = chronoSessions.slice(-10);
  const incompleteRate = recent5.filter((s) => !s.is_completed).length / recent5.length;
  const allTooFast = recent5.length === 5 && recent5.every((s) => s.duration_seconds < 30 && s.normalized_score >= 75);

  const counts10 = {};
  recent10.forEach((s) => { counts10[s.game_id] = (counts10[s.game_id] || 0) + 1; });
  const topRepeated = Object.entries(counts10).sort((a, b) => b[1] - a[1])[0];

  // Rule 6d: Inactivity Detection (>= 3 days)
  const lastSess = chronoSessions[chronoSessions.length - 1];
  const daysSinceLast = lastSess ? Math.floor((Date.now() - new Date(lastSess.ended_at).getTime()) / 86400000) : 0;
  if (daysSinceLast >= 3) {
    trace.push({
      rule: "Rule 6d: Inactivity Detection",
      fired: true,
      priority: 2,
      condition: `days_since_last_session (${daysSinceLast}) >= 3`,
      result: `الطفل لم يلعب منذ ${daysSinceLast} أيام — إرسال تذكير للأب.`
    });
    recommendations.push({
      priority: 2,
      type: "INACTIVITY",
      title: `تنبيه انقطاع — لم يلعب منذ ${daysSinceLast} أيام`,
      detail: "يُنصح بإرسال تذكير لطيف للأب لتشجيع الطفل على العودة بجلسة قصيرة."
    });
  } else {
    trace.push({
      rule: "Rule 6d: Inactivity Detection",
      fired: false,
      priority: 2,
      condition: `days_since_last_session (${daysSinceLast}) < 3`,
      result: "الطفل نشط مؤخرا."
    });
  }

  // Rule 6b: Frustration Detection (with Easy=1 fallback!)
  let frustrationFired = false;
  let frustrationEasyFallbackGame = null;
  if (incompleteRate >= 0.6) {
    frustrationFired = true;
    const lastGame = recent5[recent5.length - 1];
    if (lastGame.difficulty_level > 1) {
      const targetLevel = lastGame.difficulty_level - 1;
      trace.push({
        rule: "Rule 6b: Frustration Detection",
        fired: true,
        priority: 1,
        condition: `incomplete_rate (${round1(incompleteRate * 100)}%) >= 60% & level (${lastGame.difficulty_level}) > 1`,
        result: `تدخل فوري: خفّض الصعوبة إلى ${DIFFICULTY_LABELS[targetLevel]}.`
      });
      recommendations.push({
        priority: 1,
        type: "IMMEDIATE_FRUSTRATION",
        title: `تنبيه إحباط — خفض الصعوبة إلى ${DIFFICULTY_LABELS[targetLevel]}`,
        detail: `الطفل لم يكمل ${Math.round(incompleteRate * 100)}% من آخر 5 جلسات. خفّض مستوى ${GAMES[lastGame.game_id].name} إلى ${DIFFICULTY_LABELS[targetLevel]}.`
      });
    } else {
      // Already at Easy (1): switch to strongest skill to rebuild confidence
      const strongest = Object.values(profiles).sort((a, b) => b.current_score - a.current_score)[0];
      const strongGames = Object.keys(SKILL_WEIGHTS[strongest.skill_name]).filter((g) => g !== lastGame.game_id);
      frustrationEasyFallbackGame = strongGames[0] || "maze";
      trace.push({
        rule: "Rule 6b: Frustration Detection (Easy Fallback)",
        fired: true,
        priority: 1,
        condition: `incomplete_rate (${round1(incompleteRate * 100)}%) >= 60% & already at Easy (1)`,
        result: `الطفل محبط على مستوى Easy — تبديل للعبة ${GAMES[frustrationEasyFallbackGame].name} لاستعادة الثقة.`
      });
      recommendations.push({
        priority: 1,
        type: "IMMEDIATE_FRUSTRATION_SWITCH",
        title: `تنبيه إحباط على Easy — بدّل إلى ${GAMES[frustrationEasyFallbackGame].name}`,
        detail: `الطفل متعثر على أسهل مستوى. ننقله مؤقتا لأقوى مهارة لديه (${strongest.skill_name}) لاستعادة الثقة.`
      });
    }
  } else {
    trace.push({
      rule: "Rule 6b: Frustration Detection",
      fired: false,
      priority: 1,
      condition: `incomplete_rate (${round1(incompleteRate * 100)}%) < 60%`,
      result: "معدل الإكمال طبيعي."
    });
  }

  // Rule 6a: Boredom Detection
  if (allTooFast) {
    trace.push({
      rule: "Rule 6a: Boredom Detection",
      fired: true,
      priority: 1,
      condition: "All last 5 sessions: duration < 30s AND normalized_score >= 75",
      result: "ملل محتمل — ارفع مستوى الصعوبة."
    });
    recommendations.push({
      priority: 1,
      type: "BOREDOM",
      title: "تنبيه ملل — رفع مستوى الصعوبة",
      detail: "آخر 5 جلسات انتهت في أقل من 30 ثانية وبدرجة >= 75. يُنصح بالترقية للمستوى الأعلى."
    });
  } else {
    trace.push({
      rule: "Rule 6a: Boredom Detection",
      fired: false,
      priority: 1,
      condition: "Not all last 5 sessions < 30s with score >= 75",
      result: "لا توجد علامات ملل."
    });
  }

  // Rule 6c: Repetition Detection -> excludes game from Rule 2!
  const excludedGames = [];
  if (topRepeated && recent10.length >= 7 && topRepeated[1] >= 7) {
    excludedGames.push(topRepeated[0]);
    trace.push({
      rule: "Rule 6c: Repetition Detection",
      fired: true,
      priority: 2,
      condition: `game '${topRepeated[0]}' played ${topRepeated[1]}/${recent10.length} times (>= 7)`,
      result: `استبعاد ${GAMES[topRepeated[0]].name} من ترشيحات Rule 2 لفرض التنويع.`
    });
    recommendations.push({
      priority: 2,
      type: "VARIETY",
      title: "تنبيه تكرار — فرض التنويع",
      detail: `لعب ${GAMES[topRepeated[0]].name} ${topRepeated[1]} مرات من آخر ${recent10.length}. تم استبعادها مؤقتا من التوصية التالية.`
    });
  } else {
    trace.push({
      rule: "Rule 6c: Repetition Detection",
      fired: false,
      priority: 2,
      condition: topRepeated ? `max game count = ${topRepeated[1]}/${recent10.length} (< 7)` : "No sessions",
      result: "التنويع مقبول."
    });
  }

  // Rule 3: Unlock Adventure 2 (with Deadlock Prevention / Safety Valve!)
  const adv1Checks = adv1Ids.map((gid) => {
    const gs = chronoSessions.filter((s) => s.game_id === gid);
    return {
      game: gid,
      played: gs.length > 0,
      completedCount: gs.filter((s) => s.is_completed).length,
      reachedLvl2: gs.some((s) => s.difficulty_level >= 2)
    };
  });
  const activeSkills = Object.values(profiles).filter((p) => p.total_sessions > 0);
  const avgSkill = activeSkills.length > 0
    ? round1(activeSkills.reduce((a, b) => a + b.current_score, 0) / activeSkills.length)
    : 0;

  const normalUnlock =
    adv1Checks.every((c) => c.played && c.completedCount >= 1) &&
    adv1Checks.some((c) => c.reachedLvl2) &&
    avgSkill >= 40;
  // Safety valve: prevent permanent deadlock for struggling children
  const persistenceUnlock = adv1Checks.every((c) => c.completedCount >= 2);
  const adv2Unlocked = normalUnlock || persistenceUnlock;

  trace.push({
    rule: "Rule 3: Unlock Adventure 2",
    fired: adv2Unlocked,
    priority: 6,
    condition: `normalUnlock=${normalUnlock} (avg_skill=${avgSkill} >= 40), persistenceUnlock=${persistenceUnlock} (all Adv1 completed >= 2x)`,
    result: adv2Unlocked ? "Adventure 2 مفتوح ومتاح." : "Adventure 2 مغلق حتى إكمال شروط Adv 1."
  });

  if (adv2Unlocked) {
    recommendations.push({
      priority: 6,
      type: "UNLOCK_ADVENTURE_2",
      title: "Adventure 2 مفتوح",
      detail: normalUnlock
        ? "استوفى شروط المهارة والإنجاز في Adventure 1."
        : "تم الفتح عبر مسار المثابرة (إكمال كل ألعاب Adv 1 مرتين على الأقل لمنع الـ Deadlock)."
    });
  }

  const availableGames = Object.values(GAMES)
    .filter((g) => g.adventure === 1 || adv2Unlocked)
    .map((g) => g.id);

  // Rule 4: Strengthening Plan (< 50)
  const weakSkills = Object.values(profiles).filter((p) => p.total_sessions > 0 && p.current_score < 50);
  const strengtheningPlan = [];
  weakSkills.forEach((skill) => {
    const skillGames = Object.keys(SKILL_WEIGHTS[skill.skill_name]).filter((g) => availableGames.includes(g));
    skillGames.forEach((gid) => {
      const gs = chronoSessions.filter((s) => s.game_id === gid);
      const bestScore = gs.length ? Math.max(...gs.map((s) => s.normalized_score)) : 0;
      const curLvl = gs.length ? gs[gs.length - 1].difficulty_level : 1;
      let recLvl = curLvl;
      let minSess = 2;
      if (bestScore < 40) { recLvl = Math.max(1, curLvl - 1); minSess = 3; }
      else if (bestScore >= 60) { recLvl = Math.min(3, curLvl + 1); }
      strengtheningPlan.push({
        game: gid,
        game_name: GAMES[gid].name,
        skill: skill.skill_name,
        recommended_level: recLvl,
        min_sessions: minSess,
        target_score: 60
      });
    });
  });

  if (strengtheningPlan.length > 0 && !frustrationFired) {
    trace.push({
      rule: "Rule 4: Strengthening Plan",
      fired: true,
      priority: 2,
      condition: `Weak skills (< 50): ${weakSkills.map((s) => `${s.skill_name}=${s.current_score}`).join(", ")}`,
      result: `خطة تقوية تشمل ${strengtheningPlan.length} ألعاب.`
    });
    recommendations.push({
      priority: 2,
      type: "STRENGTHENING_PLAN",
      title: `خطة تقوية المهارات الضعيفة (${weakSkills.map((s) => s.skill_name).join(", ")})`,
      detail: strengtheningPlan.map((p) => `${p.game_name} على مستوى ${DIFFICULTY_LABELS[p.recommended_level]} (${p.min_sessions} جلسات، الهدف 60+)`).join(" | ")
    });
  } else {
    trace.push({
      rule: "Rule 4: Strengthening Plan",
      fired: false,
      priority: 2,
      condition: "No active skill < 50 (or Frustration override)",
      result: "لا توجد مهارات ضعيفة تتطلب خطة تقوية حاليا."
    });
  }

  // Rule 2: Next Game (respects excludedGames & falls back to 2nd weakest skill!)
  const sortedSkills = Object.values(profiles)
    .filter((p) => p.total_sessions > 0)
    .sort((a, b) => a.current_score - b.current_score);

  const candidatePool = availableGames.filter((g) => !excludedGames.includes(g));
  const pool = candidatePool.length > 0 ? candidatePool : availableGames;
  const last3GameIds = chronoSessions.slice(-3).map((s) => s.game_id);

  let nextGameId = pool[0];
  let nextGameReason = "";

  for (const sk of sortedSkills) {
    const skGames = Object.keys(SKILL_WEIGHTS[sk.skill_name]).filter((g) => pool.includes(g));
    if (skGames.length === 0) continue; // fallback to next weakest skill!

    if (sk.current_score < 50) {
      nextGameId = skGames.sort((a, b) =>
        chronoSessions.filter((s) => s.game_id === a).length -
        chronoSessions.filter((s) => s.game_id === b).length
      )[0];
      nextGameReason = `تقوية المهارة (${sk.skill_name}: ${sk.current_score})`;
      break;
    } else {
      const notRecent = skGames.filter((g) => !last3GameIds.includes(g));
      if (notRecent.length > 0) {
        nextGameId = notRecent[0];
        nextGameReason = `تنويع الألعاب ودعم ${sk.skill_name}`;
        break;
      }
    }
  }
  if (!nextGameReason) {
    const notRecentAny = pool.filter((g) => !last3GameIds.includes(g));
    nextGameId = notRecentAny[0] || pool[0];
    nextGameReason = "تنويع ومواصلة التقدم";
  }

  // Rule 1: Difficulty for nextGameId
  const gameSess = chronoSessions.filter((s) => s.game_id === nextGameId);
  let recDifficulty = 1;
  let diffRuleText = "No prior sessions -> Easy (1)";

  if (gameSess.length > 0) {
    const last3 = gameSess.slice(-3);
    const avgScore = round1(last3.reduce((a, b) => a + b.normalized_score, 0) / last3.length);
    const curLvl = last3[last3.length - 1].difficulty_level;
    const compRate = round1(last3.filter((s) => s.is_completed).length / last3.length);

    if (avgScore >= 80 && compRate >= 0.67 && curLvl < 3) {
      recDifficulty = curLvl + 1;
      diffRuleText = `Rule 1a Upgrade: avg (${avgScore}) >= 80 & comp (${compRate}) >= 0.67 -> ${DIFFICULTY_LABELS[recDifficulty]}`;
    } else if (avgScore < 40 || compRate < 0.33) {
      recDifficulty = Math.max(1, curLvl - 1);
      diffRuleText = `Rule 1b Downgrade: avg (${avgScore}) < 40 or comp (${compRate}) < 0.33 -> ${DIFFICULTY_LABELS[recDifficulty]}`;
    } else if (curLvl === 3 && avgScore >= 80) {
      recDifficulty = 3;
      diffRuleText = `Rule 1c Hard Mastery: Level 3 with avg (${avgScore}) >= 80`;
    } else {
      recDifficulty = curLvl;
      diffRuleText = `Rule 1d Maintain: avg (${avgScore}), comp (${compRate}) -> ${DIFFICULTY_LABELS[recDifficulty]}`;
    }
  }

  trace.push({
    rule: "Rule 2: Next Game & Rule 1: Difficulty",
    fired: !frustrationFired,
    priority: 3,
    condition: `excluded=[${excludedGames.join(",")}], pool=[${pool.join(",")}]`,
    result: `اللعبة: ${GAMES[nextGameId].name} | ${diffRuleText}`
  });

  if (!frustrationFired) {
    recommendations.push({
      priority: 3,
      type: "NEXT_GAME",
      title: `اللعبة التالية المقترحة: ${GAMES[nextGameId].name} — مستوى ${DIFFICULTY_LABELS[recDifficulty]}`,
      detail: `السبب: ${nextGameReason}. (${diffRuleText})`
    });
  }

  // Rule 5: Challenge & Legend (requires >= 6 sessions & >= 3 Hard sessions >= 90 for Legend)
  const challenges = [];
  Object.values(profiles).forEach((skill) => {
    if (skill.total_sessions >= 6 && skill.current_score >= 75 && skill.trend_value >= 0) {
      const skillGames = Object.keys(SKILL_WEIGHTS[skill.skill_name]).filter((g) => availableGames.includes(g));
      skillGames.forEach((gid) => {
        const gs = chronoSessions.filter((s) => s.game_id === gid);
        const maxLvl = gs.length ? Math.max(...gs.map((s) => s.difficulty_level)) : 0;
        if (maxLvl > 0 && maxLvl < 3) {
          challenges.push({
            game: GAMES[gid].name,
            challenge_level: maxLvl + 1,
            badge: `${skill.skill_name} - Level ${maxLvl + 1}`,
            condition: "Score >= 70"
          });
        } else if (maxLvl === 3) {
          const hardSessions = gs.filter((s) => s.difficulty_level === 3 && s.normalized_score >= 90);
          if (hardSessions.length < 3) {
            challenges.push({
              game: GAMES[gid].name,
              challenge_level: 3,
              badge: `${skill.skill_name} Master`,
              condition: `Score >= 90 on Hard x3 (${hardSessions.length}/3)`
            });
          } else {
            challenges.push({
              game: GAMES[gid].name,
              challenge_level: 3,
              badge: `${GAMES[gid].name} Legend (Mastered)`,
              condition: "3x >= 90 on Hard Achieved"
            });
          }
        }
      });
    }
  });

  if (challenges.length > 0) {
    trace.push({
      rule: "Rule 5: Challenge & Mastery",
      fired: true,
      priority: 5,
      condition: "total_sessions >= 6 & score >= 75 & trend >= 0",
      result: `تحديات متاحة: ${challenges.slice(0, 2).map((c) => c.badge).join(", ")}`
    });
    recommendations.push({
      priority: 5,
      type: "CHALLENGE",
      title: `تحدي متقدم: ${challenges[0].badge}`,
      detail: `اللعبة: ${challenges[0].game} (مستوى ${DIFFICULTY_LABELS[challenges[0].challenge_level]}) — الشرط: ${challenges[0].condition}`
    });
  } else {
    trace.push({
      rule: "Rule 5: Challenge & Mastery",
      fired: false,
      priority: 5,
      condition: "Requires total_sessions >= 6 & score >= 75 & trend >= 0",
      result: "لا توجد تحديات متقدمة حاليا."
    });
  }

  recommendations.sort((a, b) => a.priority - b.priority);

  return {
    profiles,
    isColdStart: false,
    recommendations,
    trace,
    adventure2Unlocked: adv2Unlocked,
    nextGame: { game_id: nextGameId, difficulty: recDifficulty, reason: nextGameReason },
    strengtheningPlan,
    challenges
  };
}

function generateParentReport(childName, sessions, engineResult) {
  const profiles = engineResult.profiles;
  const totalMinutes = Math.round(sessions.reduce((a, s) => a + s.duration_seconds, 0) / 60);
  const compRate = sessions.length
    ? Math.round((sessions.filter((s) => s.is_completed).length / sessions.length) * 100)
    : 0;

  const strengths = [];
  const improvements = [];
  const tips = [];

  Object.values(profiles).forEach((p) => {
    if (p.total_sessions === 0) return;
    if (p.current_score >= 70) {
      strengths.push(`مهارة ${p.label} قوية (${p.current_score}/100) ومستواها ${p.level}`);
    } else if (p.current_score < 50) {
      improvements.push(`مهارة ${p.label} تحتاج تدريب إضافي (${p.current_score}/100)`);
    }
  });

  if (compRate >= 80) {
    strengths.push(`التزام عالٍ بإكمال الألعاب (معدل الإكمال ${compRate}%)`);
  } else if (sessions.length >= 3 && compRate < 50) {
    improvements.push(`معدل إكمال الألعاب منخفض (${compRate}%) — يفضل تقليل مستوى الصعوبة مؤقتا`);
  }

  if (profiles.attention.current_score > 0 && profiles.attention.current_score < 50) {
    tips.push("شجع الطفل على أخذ وقته في ألعاب الانتباه مثل اكتشف المختلف وتجنب الضغط العشوائي.");
  }
  if (profiles.memory.current_score > 0 && profiles.memory.current_score < 50) {
    tips.push("يمكنكم التدرب على الذاكرة البصرية في المنزل عبر تذكر قائمة مشتريات بسيطة.");
  }
  if (profiles.problem_solving.current_score >= 70) {
    tips.push("الطفل متميز في حل المشكلات — يمكن إعطاؤه ألغاز متاهات ورقية إضافية.");
  }
  if (tips.length === 0) {
    tips.push("استمروا في اللعب بانتظام 15 دقيقة يوميا للحفاظ على التوازن بين المهارات الثلاث.");
  }

  return {
    report_id: "rep_" + Date.now(),
    child_name: childName,
    generated_at: new Date().toISOString().split("T")[0],
    summary: {
      total_sessions: sessions.length,
      total_play_time_minutes: totalMinutes,
      completion_rate_percent: compRate,
      games_played: [...new Set(sessions.map((s) => s.game_id))],
      adventure_2_unlocked: engineResult.adventure2Unlocked
    },
    skills: profiles,
    strengths: strengths.length ? strengths : ["لا توجد بيانات كافية لتحديد نقاط القوة بعد."],
    areas_for_improvement: improvements.length ? improvements : ["الأداء متوازن حاليا ولا توجد نقاط ضعف واضحة."],
    recommendations: engineResult.recommendations,
    parent_tips: tips
  };
}

function makeSession(gameId, difficulty, metrics, common, daysAgo = 0) {
  const fullCommon = { ...common, difficulty_level: difficulty, age_months: common.age_months || 84 };
  const norm = computeNormalizedScore(gameId, metrics, fullCommon);
  const mult = DIFFICULTY_MULTIPLIERS[difficulty] || 0.80;
  const dt = new Date(Date.now() - daysAgo * 86400000);
  return {
    session_id: "sess_" + Math.random().toString(36).slice(2, 9),
    game_id: gameId,
    adventure_id: GAMES[gameId].adventure,
    difficulty_level: difficulty,
    age_months: fullCommon.age_months,
    duration_seconds: fullCommon.duration_seconds,
    is_completed: fullCommon.is_completed,
    hints_used: fullCommon.hints_used,
    normalized_score: norm,
    weighted_score: round1(norm * mult),
    metrics,
    ended_at: dt.toISOString()
  };
}

const PRESET_PROFILES = {
  cold_start: {
    name: "طفل جديد (Cold Start)",
    sessions: () => [
      makeSession("maze", 1, GAMES.maze.presets.avg, { duration_seconds: 65, is_completed: true, hints_used: 1 }, 0)
    ]
  },
  weak_attention: {
    name: "طفل ضعيف في الانتباه (مثال 1)",
    sessions: () => [
      makeSession("maze", 2, GAMES.maze.presets.good, { duration_seconds: 40, is_completed: true, hints_used: 0 }, 5),
      makeSession("maze", 3, GAMES.maze.presets.good, { duration_seconds: 45, is_completed: true, hints_used: 0 }, 4),
      makeSession("image_memory", 2, GAMES.image_memory.presets.good, { duration_seconds: 38, is_completed: true, hints_used: 0 }, 3),
      makeSession("spot_difference", 1, GAMES.spot_difference.presets.weak, { duration_seconds: 105, is_completed: false, hints_used: 3 }, 2),
      makeSession("spot_difference", 1, GAMES.spot_difference.presets.weak, { duration_seconds: 98, is_completed: true, hints_used: 2 }, 1),
      makeSession("sounds_sequence", 1, GAMES.sounds_sequence.presets.weak, { duration_seconds: 80, is_completed: false, hints_used: 2 }, 0)
    ]
  },
  frustration: {
    name: "طفل بيحبط ويسيب اللعبة (مثال 2)",
    sessions: () => [
      makeSession("maze", 2, GAMES.maze.presets.avg, { duration_seconds: 70, is_completed: true, hints_used: 1 }, 5),
      makeSession("spot_difference", 2, GAMES.spot_difference.presets.weak, { duration_seconds: 110, is_completed: false, hints_used: 3 }, 4),
      makeSession("image_memory", 2, GAMES.image_memory.presets.weak, { duration_seconds: 75, is_completed: false, hints_used: 2 }, 3),
      makeSession("maze", 3, GAMES.maze.presets.weak, { duration_seconds: 118, is_completed: false, hints_used: 3 }, 2),
      makeSession("spot_difference", 2, GAMES.spot_difference.presets.weak, { duration_seconds: 112, is_completed: false, hints_used: 3 }, 1),
      makeSession("maze", 3, GAMES.maze.presets.weak, { duration_seconds: 115, is_completed: true, hints_used: 3 }, 0)
    ]
  },
  high_performer: {
    name: "طفل شاطر في كل حاجة (مثال 3)",
    sessions: () => [
      makeSession("maze", 2, GAMES.maze.presets.good, { duration_seconds: 35, is_completed: true, hints_used: 0 }, 7),
      makeSession("maze", 3, GAMES.maze.presets.good, { duration_seconds: 38, is_completed: true, hints_used: 0 }, 6),
      makeSession("maze", 3, GAMES.maze.presets.good, { duration_seconds: 34, is_completed: true, hints_used: 0 }, 5),
      makeSession("maze", 3, GAMES.maze.presets.good, { duration_seconds: 32, is_completed: true, hints_used: 0 }, 4),
      makeSession("spot_difference", 3, GAMES.spot_difference.presets.good, { duration_seconds: 36, is_completed: true, hints_used: 0 }, 3),
      makeSession("image_memory", 3, GAMES.image_memory.presets.good, { duration_seconds: 34, is_completed: true, hints_used: 0 }, 2),
      makeSession("shopping_mission", 3, GAMES.shopping_mission.presets.good, { duration_seconds: 40, is_completed: true, hints_used: 0 }, 1),
      makeSession("maze_arrows", 3, GAMES.maze_arrows.presets.good, { duration_seconds: 32, is_completed: true, hints_used: 0 }, 0)
    ]
  },
  repetition: {
    name: "طفل بيلعب لعبة واحدة بس (مثال 4)",
    sessions: () => [
      makeSession("spot_difference", 1, GAMES.spot_difference.presets.avg, { duration_seconds: 65, is_completed: true, hints_used: 1 }, 9),
      makeSession("image_memory", 1, GAMES.image_memory.presets.avg, { duration_seconds: 50, is_completed: true, hints_used: 1 }, 8),
      makeSession("maze", 1, GAMES.maze.presets.good, { duration_seconds: 42, is_completed: true, hints_used: 0 }, 7),
      makeSession("maze", 2, GAMES.maze.presets.good, { duration_seconds: 44, is_completed: true, hints_used: 0 }, 6),
      makeSession("maze", 2, GAMES.maze.presets.good, { duration_seconds: 45, is_completed: true, hints_used: 0 }, 5),
      makeSession("maze", 2, GAMES.maze.presets.avg, { duration_seconds: 65, is_completed: true, hints_used: 1 }, 4),
      makeSession("maze", 2, GAMES.maze.presets.good, { duration_seconds: 40, is_completed: true, hints_used: 0 }, 3),
      makeSession("maze", 3, GAMES.maze.presets.avg, { duration_seconds: 70, is_completed: true, hints_used: 1 }, 2),
      makeSession("maze", 3, GAMES.maze.presets.good, { duration_seconds: 42, is_completed: true, hints_used: 0 }, 1),
      makeSession("maze", 3, GAMES.maze.presets.good, { duration_seconds: 40, is_completed: true, hints_used: 0 }, 0)
    ]
  }
};
