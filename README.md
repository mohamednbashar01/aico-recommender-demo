# AIKO Rule-Based Recommendation Model

## جدول المحتويات
1. [خريطة الألعاب والمهارات](#1-خريطة-الألعاب-والمهارات)
2. [البيانات المطلوب تخزينها لكل لعبة](#2-البيانات-المطلوب-تخزينها-لكل-لعبة)
3. [هيكل قاعدة البيانات (Schema)](#3-هيكل-قاعدة-البيانات)
4. [خوارزمية حساب مستوى المهارة](#4-خوارزمية-حساب-مستوى-المهارة)
5. [نظام التوصيات Rule-Based](#5-نظام-التوصيات-rule-based)
6. [تقرير الأب (Parent Report)](#6-تقرير-الأب)
7. [أمثلة عملية](#7-أمثلة-عملية)

---

## 1. خريطة الألعاب والمهارات

```mermaid
flowchart TD
    subgraph Skills["المهارات الأساسية"]
        PS["Problem Solving"]
        AT["Attention"]
        ME["Memory"]
    end

    subgraph ADV1["Adventure 1"]
        G1["المتاهة"]
        G2["اكتشف المختلف"]
        G3["تذكّر الصور"]
    end

    subgraph ADV2["Adventure 2"]
        G4["Shopping Mission"]
        G5["Maze Arrows"]
        G6["Find the Objects"]
        G7["Sounds Sequence"]
    end

    G1 --> PS
    G2 --> AT
    G3 --> ME
    G4 --> ME
    G5 --> PS
    G6 --> AT
    G7 --> AT
```

| اللعبة | Adventure | المهارة | المستويات | `base_time_limit` (ثانية) |
|--------|-----------|---------|----------|---------------------------|
| المتاهة (Maze) | 1 | Problem Solving | Easy - Medium - Hard | 90 |
| اكتشف المختلف (Spot Difference) | 1 | Attention | Easy - Medium - Hard | 120 |
| تذكّر الصور (Image Memory) | 1 | Memory | Easy - Medium - Hard | 60 |
| Shopping Mission | 2 | Memory | Easy - Medium - Hard | 90 |
| Maze Arrows | 2 | Problem Solving | Easy - Medium - Hard | 75 |
| Find the Objects | 2 | Attention | Easy - Medium - Hard | 120 |
| Sounds Sequence | 2 | Attention | Easy - Medium - Hard | 60 |

---

## 2. البيانات المطلوب تخزينها لكل لعبة

### 2.1 بيانات مشتركة (Common Session Data)

| الحقل | النوع | الوصف |
|-------|-------|-------|
| `session_id` | UUID | معرّف فريد للجلسة |
| `child_id` | UUID | معرّف الطفل |
| `game_id` | ENUM | اسم اللعبة |
| `adventure_id` | INT | رقم الـ Adventure (1 أو 2) |
| `difficulty_level` | INT | مستوى الصعوبة (1=Easy, 2=Medium, 3=Hard) |
| `started_at` | TIMESTAMP | وقت بداية اللعب |
| `ended_at` | TIMESTAMP | وقت نهاية اللعب |
| `duration_seconds` | FLOAT | المدة الفعلية باللعب |
| `is_completed` | BOOL | هل أنهى المرحلة ولا خرج؟ |
| `normalized_score` | FLOAT (0-100) | الدرجة الموحدة |
| `weighted_score` | FLOAT (0-100) | الدرجة الموزونة بالصعوبة |
| `hints_used` | INT | عدد المساعدات المستخدمة |
| `attempts` | INT | عدد المحاولات |

---

### 2.2 بيانات خاصة بكل لعبة ودور كل مقياس (Scoring vs Diagnostic)

#### لعبة 1: المتاهة (Maze) — Problem Solving

| المقياس | النوع | الاستخدام | الوصف |
|---------|-------|-----------|-------|
| `optimal_path_length` | INT | **Scoring** | أقصر مسار ممكن (ثابت لكل مستوى) |
| `actual_path_length` | INT | **Scoring** | المسار الفعلي اللي مشيه الطفل |
| `progress_ratio` | FLOAT (0-1) | **Scoring** | نسبة التقدم الفعلي في المتاهة (1.0 عند الإكمال) — يمنع أخذ كفاءة 1 عند الخروج مبكراً |
| `wrong_turns` | INT | **Scoring** | عدد المرات اللي دخل فيها طريق غلط |
| `backtrack_count` | INT | **Scoring** | عدد مرات الرجوع للخلف (وزن 0.5 في الأخطاء) |
| `dead_ends_hit` | INT | **Scoring** | عدد الطرق المسدودة (وزن 0.5 في الأخطاء) |
| `avg_junction_time_ms` | FLOAT | **Diagnostic** | متوسط وقت التفكير عند التقاطعات (يظهر في تقرير الأب لقياس التأني vs العشوائية) |

#### لعبة 2: اكتشف المختلف (Spot the Difference) — Attention

| المقياس | النوع | الاستخدام | الوصف |
|---------|-------|-----------|-------|
| `total_differences` | INT | **Scoring** | عدد الاختلافات المطلوب اكتشافها |
| `found_differences` | INT | **Scoring** | عدد الاختلافات اللي لقاها |
| `wrong_taps` | INT | **Scoring** | عدد الضغطات الخاطئة |
| `time_per_difference_ms` | FLOAT | **Scoring** | متوسط الوقت لاكتشاف كل اختلاف |
| `first_find_time_ms` | FLOAT | **Diagnostic** | الوقت حتى أول اكتشاف صحيح (تقرير الأب) |
| `tap_positions` | JSON | **Diagnostic** | مواضع الضغطات `(x, y)` لتحليل نمط المسح البصري |

#### لعبة 3: تذكّر الصور (Image Memory) — Memory

| المقياس | النوع | الاستخدام | الوصف |
|---------|-------|-----------|-------|
| `images_shown` | INT | **Scoring** | عدد الصور القديمة المعروضة |
| `test_images_total` | INT | **Scoring** | إجمالي صور الاختبار (قديمة + جديدة) |
| `correct_recognitions` | INT | **Scoring** | صور قديمة تعرّف عليها صح (Hits) |
| `false_positives` | INT | **Scoring** | صور جديدة قال عليها قديمة (False Alarms) |
| `false_negatives` | INT | **Scoring** | صور قديمة قال عليها جديدة (Misses) — تدخل مباشرة في حساب `hit_rate` |
| `response_time_per_image_ms` | FLOAT | **Scoring** | متوسط وقت الإجابة لكل صورة |
| `d_prime` | FLOAT | **Scoring** | مقياس الحساسية: `Z(hit_rate) - Z(false_alarm_rate)` |
| `display_time_per_image_ms` | INT | **Diagnostic** | مدة عرض كل صورة (ثابت لكل مستوى) |

#### لعبة 4: Shopping Mission — Memory

| المقياس | النوع | الاستخدام | الوصف |
|---------|-------|-----------|-------|
| `items_to_remember` | INT | **Scoring** | عدد العناصر في قائمة التسوق |
| `correct_items_picked` | INT | **Scoring** | عناصر صحيحة اختارها |
| `wrong_items_picked` | INT | **Scoring** | عناصر غلط اختارها |
| `pick_order_accuracy` | FLOAT (0-1) | **Scoring** | مدى تطابق ترتيب الاختيار مع القائمة |
| `missed_items` | INT | **Diagnostic** | `items_to_remember - correct_items_picked` |
| `time_viewing_list_ms` | FLOAT | **Diagnostic** | الوقت اللي قضاه يبص على القائمة (تقرير الأب) |
| `time_shopping_ms` | FLOAT | **Diagnostic** | الوقت اللي قضاه يتسوق |

#### لعبة 5: Maze Arrows — Problem Solving

| المقياس | النوع | الاستخدام | الوصف |
|---------|-------|-----------|-------|
| `total_steps` | INT | **Scoring** | عدد الخطوات المطلوبة |
| `correct_arrows` | INT | **Scoring** | أسهم صحيحة اختارها |
| `wrong_arrows` | INT | **Scoring** | أسهم خاطئة |
| `self_corrections` | INT | **Scoring** | مرات صحّح إجابته قبل التأكيد |
| `streak_max` | INT | **Scoring** | أطول سلسلة إجابات صحيحة متتالية |
| `avg_decision_time_ms` | FLOAT | **Diagnostic** | متوسط وقت اتخاذ القرار |
| `pattern_breaks` | INT | **Diagnostic** | عدد مرات كسر النمط الصحيح (تقرير الأب) |

#### لعبة 6: Find the Objects — Attention

| المقياس | النوع | الاستخدام | الوصف |
|---------|-------|-----------|-------|
| `objects_to_find` | INT | **Scoring** | عدد الأشياء المطلوب إيجادها |
| `objects_found` | INT | **Scoring** | عدد الأشياء اللي لقاها |
| `wrong_selections` | INT | **Scoring** | ضغطات على أشياء غلط |
| `objects_found_first_30s` | INT | **Scoring** | أشياء لقاها في أول 30 ثانية (الانتباه الأولي) |
| `attention_decay_rate` | FLOAT (0-1) | **Scoring** | معدل تباطؤ الأداء مع الوقت |
| `search_pattern` | ENUM | **Scoring** | `systematic` / `mixed` / `random` |
| `time_per_object_ms` | FLOAT | **Diagnostic** | متوسط الوقت لكل شيء |

#### لعبة 7: Sounds Sequence — Attention

| المقياس | النوع | الاستخدام | الوصف |
|---------|-------|-----------|-------|
| `sequence_length` | INT | **Scoring** | طول التسلسل الصوتي |
| `correct_sequence_items` | INT | **Scoring** | عناصر التسلسل اللي جابها صح |
| `longest_correct_run` | INT | **Scoring** | أطول سلسلة صحيحة متتالية من البداية |
| `error_position_ratio` | FLOAT (0-1) | **Scoring** | نسبة الأخطاء في النصف الثاني مقابل الأول |
| `replay_requests` | INT | **Scoring** | عدد مرات طلب إعادة السماع |
| `response_time_ms` | FLOAT | **Scoring** | الوقت بين سماع التسلسل وبداية الإجابة |
| `position_errors` | JSON | **Diagnostic** | مواضع الأخطاء في التسلسل |

---

## 3. هيكل قاعدة البيانات

```mermaid
erDiagram
    CHILD {
        uuid child_id PK
        string name
        date birth_date
        int age_months
        uuid parent_id
        timestamp created_at
    }

    PARENT {
        uuid parent_id PK
        string name
        string email
    }

    GAME_SESSION {
        uuid session_id PK
        uuid child_id FK
        string game_id
        int adventure_id
        int difficulty_level
        timestamp started_at
        timestamp ended_at
        float duration_seconds
        bool is_completed
        float normalized_score
        float weighted_score
        int hints_used
        int attempts
    }

    SKILL_PROFILE {
        uuid profile_id PK
        uuid child_id FK
        string skill_name
        float current_score
        float trend
        int total_sessions
        timestamp last_updated
    }

    CHILD ||--o{ GAME_SESSION : plays
    PARENT ||--o{ CHILD : has
    CHILD ||--o{ SKILL_PROFILE : has
```
*(تحتفظ كل جلسة بجدول المقاييس الخاص باللعبة عبر علاقة `1:1` مع `GAME_SESSION` بنفس الأسماء المحددة في القسم 2.2).*

---

## 4. خوارزمية حساب مستوى المهارة

### 4.1 الحد الزمني المخصص للعمر واللعبة (Age & Game Time Limit)

بدلاً من رقم ثابت لكل الألعاب والأعمار، يُحسب `time_limit` كالتالي:

```python
def get_age_multiplier(age_months: int) -> float:
    if age_months < 84:       # 4-6 سنوات
        return 1.30
    elif age_months < 120:    # 7-9 سنوات
        return 1.00
    else:                     # 10-12 سنة
        return 0.85

def get_time_limit(game_id: str, difficulty_level: int, age_months: int) -> float:
    base = BASE_TIME_LIMIT[game_id]  # من جدول القسم 1
    diff_scale = {1: 1.0, 2: 1.2, 3: 1.4}[difficulty_level]
    return base * diff_scale * get_age_multiplier(age_months)

time_bonus = max(0.0, 1.0 - (duration_seconds / time_limit))
```

### 4.2 حساب `normalized_score` (0-100) لكل لعبة

> [!IMPORTANT]
> **قاعدة عامة لكل الألعاب السبعة:**
> 1. كل لعبة تحتوي على `completion_bonus = 10 if is_completed else 0`.
> 2. إذا كانت `is_completed == False`، يتم وضع سقف للدرجة: `score = min(score, 45.0)` حتى لا يحصل الطفل عند الخروج المبكر على درجة عالية.

#### المتاهة (Maze)
```python
progress = 1.0 if is_completed else clamp(progress_ratio, 0.0, 1.0)
path_efficiency = clamp((optimal_path_length / max(optimal_path_length, actual_path_length)) * progress, 0.0, 1.0)
combined_errors = wrong_turns + 0.5 * backtrack_count + 0.5 * dead_ends_hit
error_factor = max(0.0, 1.0 - combined_errors / 15.0)
hint_factor = max(0.0, 1.0 - hints_used / 3.0)

score = (
    path_efficiency * 35 +
    hint_factor * 20 +
    error_factor * 20 +
    time_bonus * 15 +
    completion_bonus * 10
)
```

#### اكتشف المختلف (Spot Difference)
```python
completion_rate = found_differences / total_differences
accuracy_rate = found_differences / max(1, found_differences + wrong_taps)
tap_factor = max(0.0, 1.0 - wrong_taps / 10.0)
speed_factor = clamp(1.0 - time_per_difference_ms / 20000.0, 0.0, 1.0)
hint_factor = max(0.0, 1.0 - hints_used / 3.0)

score = (
    completion_rate * 25 +
    accuracy_rate * 25 +
    tap_factor * 20 +
    ((time_bonus + speed_factor) / 2.0) * 10 +
    hint_factor * 10 +
    completion_bonus * 10
)
```

#### تذكّر الصور (Image Memory)
```python
new_images = test_images_total - images_shown
correct_rejections = new_images - false_positives
hit_rate = correct_recognitions / max(1, correct_recognitions + false_negatives)
fa_rate = false_positives / max(1, new_images)
rec_accuracy = (correct_recognitions + correct_rejections) / test_images_total

d_prime = max(0.0, Z(clip(hit_rate, 0.01, 0.99)) - Z(clip(fa_rate, 0.01, 0.99)))
norm_d_prime = clamp(d_prime / 3.0, 0.0, 1.0)

# ربط fp_factor بـ hit_rate يمنع ثغرة "قول جديدة لكل الصور" (التي كانت تعطي 52 أعلى من التخمين العشوائي 47)
fp_factor = max(0.0, 1.0 - false_positives / max(1, new_images)) * hit_rate
resp_bonus = clamp(1.0 - response_time_per_image_ms / 8000.0, 0.0, 1.0)

score = (
    rec_accuracy * 20 +
    hit_rate * 20 +
    norm_d_prime * 30 +
    fp_factor * 10 +
    resp_bonus * 10 +
    completion_bonus * 10
)
```

#### Shopping Mission
```python
recall = correct_items_picked / items_to_remember
precision = correct_items_picked / max(1, correct_items_picked + wrong_items_picked)
wrong_factor = max(0.0, 1.0 - wrong_items_picked / (items_to_remember * 3.0))

score = (
    recall * 25 +
    precision * 25 +
    pick_order_accuracy * 15 +
    wrong_factor * 15 +
    time_bonus * 10 +
    completion_bonus * 10
)
```

#### Maze Arrows
```python
planning = correct_arrows / total_steps
streak_factor = streak_max / total_steps
wrong_factor = max(0.0, 1.0 - wrong_arrows / total_steps)
# الطفل المثالي (0 أخطاء و 0 تصحيحات) يحصل على 1.0 كاملة بدلاً من معاقبته
self_corr_bonus = 1.0 if (wrong_arrows == 0 and planning >= 1.0) else min(1.0, self_corrections / max(1, wrong_arrows))

score = (
    planning * 30 +
    streak_factor * 15 +
    wrong_factor * 20 +
    time_bonus * 15 +
    self_corr_bonus * 10 +
    completion_bonus * 10
)
```

#### Find the Objects
```python
accuracy_rate = objects_found / max(1, objects_found + wrong_selections)
first_30s_ratio = clamp(objects_found_first_30s / max(1.0, objects_to_find / 2.0), 0.0, 1.0)
sys_bonus = 1.0 if search_pattern == "systematic" else 0.5

score = (
    (objects_found / objects_to_find) * 25 +
    accuracy_rate * 25 +
    (1.0 - attention_decay_rate) * 15 +
    ((time_bonus + first_30s_ratio) / 2.0) * 15 +
    sys_bonus * 10 +
    completion_bonus * 10
)
```

#### Sounds Sequence
```python
seq_accuracy = correct_sequence_items / sequence_length
run_factor = longest_correct_run / sequence_length
replay_factor = max(0.0, 1.0 - replay_requests / 4.0)
resp_bonus = clamp(1.0 - response_time_ms / 8000.0, 0.0, 1.0)

score = (
    seq_accuracy * 25 +
    run_factor * 20 +
    (1.0 - error_position_ratio) * 20 +
    replay_factor * 15 +
    resp_bonus * 10 +
    completion_bonus * 10
)
```

---

### 4.3 حساب `weighted_score` (بدون تشويه سقف Easy)

استخدام معاملات متوازنة يمنع تصنيف الطفل المتوسط على `Easy` كـ "ضعيف" مع الحفاظ على مكافأة المستويات الأعلى:

```
weighted_score = normalized_score * difficulty_multiplier

difficulty_multiplier:
    Level 1 (Easy)   -> 0.80   (سقف Easy = 80)
    Level 2 (Medium) -> 0.92   (سقف Medium = 92)
    Level 3 (Hard)   -> 1.00   (سقف Hard = 100)
```

### 4.4 حساب `Skill Score` باستخدام `EMA`

```
EMA_t = 0.3 * latest_weighted_score + 0.7 * EMA_{t-1}
Skill Score = SUM(game_weight * EMA_game) / SUM(active_game_weights)
```
*(ملاحظة مهمة للباك اند: قسّم على مجموع أوزان الألعاب التي لعبها الطفل فعلياً فقط، حتى لا يُظلم الطفل قبل فتح Adventure 2).*

أوزان الألعاب:
- **Problem Solving:** `maze` (0.55)، `maze_arrows` (0.45)
- **Attention:** `spot_difference` (0.35)، `find_objects` (0.35)، `sounds_sequence` (0.30)
- **Memory:** `image_memory` (0.50)، `shopping_mission` (0.50)

### 4.5 حساب الـ `Trend` (مرتب زمنياً)

> [!CAUTION]
> **تنبيه هام للباك اند:** يجب ترتيب جلسات المهارة **زمنياً (`ORDER BY ended_at ASC`)** عبر كل ألعاب المهارة معاً قبل حساب الـ Trend، وليس تجميعها لعبة لعبة. كما يشترط وجود **6 جلسات على الأقل** (`last 3` مقابل `previous 3`).

```python
if len(skill_chrono_scores) < 6:
    trend_label = "Insufficient Data"
    trend_value = 0.0
else:
    trend_value = avg(skill_chrono_scores[-3:]) - avg(skill_chrono_scores[-6:-3])
```

---

## 5. نظام التوصيات Rule-Based

### 5.1 Cold Start (التقييم المبدئي)
لا ينتهي الـ Cold Start بمجرد لعب 3 جلسات عشوائية من نفس اللعبة؛ بل يشترط **جلسة واحدة على الأقل في كل لعبة من ألعاب Adventure 1 الثلاث** (`maze`، `spot_difference`، `image_memory`)، ويرشح النظام اللعبة التالية غير الملعوبة على مستوى `Easy (1)`.

### 5.2 القواعد الستة (Rules 1 to 6)

1. **القاعدة 1: تعديل مستوى الصعوبة (`recommend_difficulty`)**
   - `avg_score >= 80 AND completion_rate >= 0.67 AND current_level < 3` -> ترقية (`current_level + 1`).
   - `avg_score < 40 OR completion_rate < 0.33` -> تخفيض (`max(1, current_level - 1)`).
   - `current_level == 3 AND avg_score >= 80` -> ثبات على `Hard (3)` لتحدي الإتقان.
   - غير ذلك -> نفس المستوى.

2. **القاعدة 2: اختيار اللعبة التالية (`recommend_next_game`)**
   - تستقبل قائمة `excluded_games` (التي تشمل اللعبة المتكررة من القاعدة 6c).
   - تبحث عن المهارة الأضعف (`< 50`) وترشح الأقل لعباً فيها من خارج `excluded_games`.
   - إذا أصبحت المهارة الأضعف بلا ألعاب متاحة بعد الاستبعاد (مثلاً Adv 2 مغلق)، تنتقل تلقائياً **للمهارة الثانية الأضعف**.

3. **القاعدة 3: فتح Adventure 2 (مع منع الـ Deadlock)**
   - **المسار الطبيعي:** لعب وإكمال كل ألعاب Adv 1 مرة على الأقل + الوصول لمستوى `>= 2` في إحداها + `avg_skill >= 40`.
   - **مسار المثابرة (Safety Valve):** إكمال كل لعبة من ألعاب Adv 1 **مرتين على الأقل**، لمنع حبس الطفل الضعيف في 3 ألعاب للأبد.

4. **القاعدة 4: خطة تقوية المهارات الضعيفة**
   - لأي مهارة `< 50` (بشرط عدم تفعيل تنبيه الإحباط): توصية بألعابها مع مستوى مناسب (`best < 40 -> level - 1` بـ 3 جلسات، `40..59 -> نفس المستوى` بـ جلستين، `>= 60 -> level + 1`).

5. **القاعدة 5: نظام التحديات والإتقان (Challenge & Legend)**
   - يشترط `skill.total_sessions >= 6` و `current_score >= 75` و `trend >= 0`.
   - شارة **Master**: عند الوصول لـ `Hard (3)`.
   - شارة **Legend (Mastered)**: تشترط تحقيق `normalized_score >= 90` **في 3 جلسات على مستوى Hard** (وليس جلسة واحدة بالصدفة).

6. **القاعدة 6: حماية التفاعل (Engagement Protection)**
   - **6a (Boredom):** آخر 5 جلسات كلها `duration_seconds < 30` **AND** `normalized_score >= 75` -> رفع الصعوبة.
   - **6b (Frustration):** معدل عدم الإكمال في آخر 5 جلسات `>= 60%`:
     - إذا كان `current_level > 1`: خفض الصعوبة فوراً وإلغاء توصية `Rule 2/4`.
     - إذا كان `current_level == 1` (`Easy` بالفعل): تحويل الطفل فوراً إلى لعبة من **أقوى مهارة لديه** لاستعادة الثقة.
   - **6c (Repetition):** لعبة واحدة تكررت `>= 7` من آخر 10 جلسات -> إضافة اللعبة إلى `excluded_games` في `Rule 2`.
   - **6d (Inactivity):** مرور `>= 3` أيام على `last_session.ended_at` -> إرسال تذكير للأب.

---

## 6. تقرير الأب

يحتوي على:
- ملخص الفترة (`total_sessions`, `total_play_time_minutes`, `completion_rate_percent`, `adventure_2_unlocked`).
- تفاصيل المهارات الثلاث (`score`, `level`, `trend`, `breakdown` لكل لعبة).
- نقاط القوة ونقاط التحسين المستنتجة تلقائياً.
- التوصيات المرتبة بالأولوية ونصائح عملية للأب.

---

## 7. أمثلة عملية

- **طفل ضعيف في الانتباه:** `PS=80, ME=76, AT=28` -> `Rule 4` و `Rule 2` يوجهانه إلى `Spot Difference` و `Sounds Sequence` على مستوى `Easy`.
- **طفل محبط على `Easy`:** 3 جلسات غير مكتملة على مستوى `1` -> `Rule 6b` تنقله مؤقتاً للعبة من أقوى مهارة لديه بدلاً من إبقائه عالقاً في `Easy`.
- **طفل متفوق:** `total_sessions >= 6` ودرجات `>= 90` على `Hard` 3 مرات -> يحصل على `Legend Badge`.
- **طفل يكرر `Maze`:** 8 من آخر 10 جلسات `Maze` -> `Rule 6c` تستبعد `Maze` وتجبر `Rule 2` على اختيار لعبة أخرى حتى لو اضطرت للنزول للمهارة الثانية الأضعف.
