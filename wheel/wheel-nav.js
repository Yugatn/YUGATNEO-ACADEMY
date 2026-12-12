/* PSY-TOOLS: unified cross-wheel & methodology navigation + universal PNG/PDF export. */
(function (root) {
  "use strict";

  const SECTIONS = [
    {
      id: "nav",
      title: "Начало и навигация",
      items: [
        { label: "Главная PSY-TOOLS", path: "", cat: "nav", tags: "главная философия psy-tools" },
        { label: "Все колёса баланса (хаб)", path: "wheel/hub.html", cat: "wheels", tags: "колёса баланс хаб" },
        { label: "Личный кабинет колёс", path: "wheel/cabinet.html", cat: "wheels", tags: "кабинет колёса сводка история" },
        { label: "Каталог методик PSY-TOOLS", path: "psychology/", cat: "psy", tags: "психология каталог методики тесты" },
        { label: "Единый кабинет самонаблюдения", path: "psychology/profile-hub.html", cat: "psy", tags: "кабинет профиль архив json" },
        { label: "Батареи и маршруты (6 пакетов)", path: "psychology/batteries.html", cat: "psy", tags: "батареи маршруты пакеты комплекс" },
        { label: "Основное колесо баланса", path: "wheel/", cat: "wheels", tags: "основное колесо сферы жизни", keys: ["wheelBalanceV3Values"] },
        { label: "Своё колесо · конструктор", path: "wheel/custom/", cat: "wheels", tags: "конструктор своё колесо лучи", keys: ["wheelBalanceCustomV1"] }
      ]
    },
    {
      id: "spheres",
      title: "Сферы жизни (9 колёс)",
      items: [
        { label: "Здоровье", path: "wheel/health/", cat: "spheres", tags: "здоровье сон питание энергия", keys: ["wheelNestedV2_health_Values"] },
        { label: "Работа и карьера", path: "wheel/work/", cat: "spheres", tags: "работа карьера нагрузка коллеги", keys: ["wheelNestedV2_work_Values"] },
        { label: "Финансы", path: "wheel/finance/", cat: "spheres", tags: "финансы доход расходы устойчивость", keys: ["wheelNestedV2_finance_Values"] },
        { label: "Отношения и семья", path: "wheel/relationships/", cat: "spheres", tags: "отношения семья близость", keys: ["wheelNestedV2_relationships_Values"] },
        { label: "Социальная жизнь", path: "wheel/social/", cat: "spheres", tags: "друзья общение окружение", keys: ["wheelNestedV2_social_Values"] },
        { label: "Личное развитие", path: "wheel/development/", cat: "spheres", tags: "развитие обучение навыки", keys: ["wheelNestedV2_development_Values"] },
        { label: "Отдых и восстановление", path: "wheel/rest/", cat: "spheres", tags: "отдых восстановление пауза", keys: ["wheelNestedV2_rest_Values"] },
        { label: "Творчество и самореализация", path: "wheel/creativity/", cat: "spheres", tags: "творчество самореализация идеи", keys: ["wheelNestedV2_creativity_Values"] },
        { label: "Самоосознание и рефлексия", path: "wheel/self_awareness/", cat: "spheres", tags: "самоосознание рефлексия ценности", keys: ["wheelBalanceSelfAwarenessValues"] }
      ]
    },
    {
      id: "thematic",
      title: "Тематические колёса (6)",
      items: [
        { label: "Колесо привычек и зависимостей", path: "wheel/dependencies/", cat: "thematic", tags: "привычки зависимости частота контроль", keys: ["psyToolsHabitFrequencyV1"] },
        { label: "Колесо добродетелей (этика и VIA)", path: "wheel/virtues/", cat: "thematic", tags: "добродетели этика сократ аристотель via", keys: ["wheelBalanceVirtuesV1"] },
        { label: "Гибкие навыки детей (6–16 лет)", path: "wheel/soft-skills/", cat: "thematic", tags: "дети гибкие навыки soft skills", keys: ["psyToolsSoftSkillsV1"] },
        { label: "Колесо страхов", path: "wheel/fear/", cat: "thematic", tags: "страхи тревога выбор", keys: ["wheelFearV3Values"] },
        { label: "Колесо сексуальности", path: "wheel/sexuality/", cat: "thematic", tags: "сексуальность близость границы", keys: ["wheelSexualityV3Values"] },
        { label: "Колесо деструктивности", path: "wheel/destructiveness/", cat: "thematic", tags: "деструктивность импульсы реакции", keys: ["wheelDestructivenessV3Values"] }
      ]
    },
    {
      id: "psy",
      title: "Психологические методики PSY-TOOLS",
      items: [
        { label: "Баланс ресурсов и выгорания (JD-R)", path: "psychology/burnout-energy/", cat: "psy", tags: "выгорание стресс энергия ресурсы", keys: ["psy_burnout_history_v1"] },
        { label: "Стили поведения в конфликте", path: "psychology/conflict-styles/", cat: "psy", tags: "конфликт переговоры отношения", keys: ["psy_conflict_history_v1"] },
        { label: "Пятифакторный профиль (OCEAN)", path: "psychology/big-five-facets/", cat: "psy", tags: "big five ocean личность", keys: ["psy_big5_history_v1"] },
        { label: "Эмоциональный компас", path: "psychology/emotional-compass/", cat: "psy", tags: "эмоции чувства кейсы", keys: ["psy_emo_compass_hist_v1"] },
        { label: "Компас ценностей и действий", path: "psychology/values-compass/", cat: "psy", tags: "ценности шварц act", keys: ["psy_values_compass_hist_v1"] },
        { label: "Копинг-стратегии в стрессе", path: "psychology/coping-strategies/", cat: "psy", tags: "копинг стресс совладание", keys: ["psy_coping_hist_v1"] },
        { label: "Когнитивные искажения КПТ", path: "psychology/cognitive-traps/", cat: "psy", tags: "искажения кпт рефрейминг", keys: ["psy_cog_traps_hist_v1"] },
        { label: "Привязанность и границы", path: "psychology/attachment-boundaries/", cat: "psy", tags: "привязанность границы близость", keys: ["psy_attach_bounds_hist_v1"] },
        { label: "Прокрастинация и фокус", path: "psychology/procrastination-focus/", cat: "psy", tags: "прокрастинация фокус внимание", keys: ["psy_procrast_hist_v1"] },
        { label: "Устойчивость и адаптивность", path: "psychology/resilience-adaptability/", cat: "psy", tags: "устойчивость адаптивность кризис", keys: ["psy_resilience_hist_v1"] },
        { label: "Архитектура решений", path: "psychology/decision-biases/", cat: "psy", tags: "решения выбор эвристики премортем", keys: ["psy_decision_biases_hist_v1"] },
        { label: "Ритм восстановления и сна", path: "psychology/sleep-recovery/", cat: "psy", tags: "сон восстановление экраны", keys: ["psy_sleep_recovery_hist_v1"] },
        { label: "Компас диалога и обратной связи", path: "psychology/communication-compass/", cat: "psy", tags: "диалог эмпатия обратная связь", keys: ["psy_comm_compass_hist_v1"] },
        { label: "Мотивация по Герчикову (совр., %)", path: "psychology/gerchikov-modern/", cat: "psy", tags: "герчиков мотивация проценты круговая диаграмма", keys: ["psy_gerchikov_modern_hist_v1"] },
        { label: "Формула темперамента Белова (совр., %)", path: "psychology/belov-modern/", cat: "psy", tags: "белов темперамент формула проценты диаграмма", keys: ["psy_belov_modern_hist_v1"] },
        { label: "Профиль психотипов (8 радикалов)", path: "psychology/psychotypes/", cat: "psy", tags: "психотипы радикалы характер диаграмма", keys: ["psy_psychotypes_hist_v1"] },
        { label: "Ригидность и гибкость мышления", path: "psychology/cognitive-rigidity/", cat: "psy", tags: "ригидность гибкость мышление установки", keys: ["psy_cog_rigidity_hist_v1"] },
        { label: "Синдром самозванца и компетентность", path: "psychology/impostor-calibration/", cat: "psy", tags: "самозванец компетентность перфекционизм", keys: ["psy_impostor_hist_v1"] },
        { label: "Локус контроля и зона влияния", path: "psychology/locus-control/", cat: "psy", tags: "локус контроля интернальность экстернальность", keys: ["psy_locus_hist_v1"] },
        { label: "Карта триггеров стресса и тела", path: "psychology/stress-triggers/", cat: "psy", tags: "стресс триггеры тело стабилизация", keys: ["psy_stress_triggers_hist_v1"] },
        { label: "Профиль перфекционизма (адаптивный vs дезадаптивный)", path: "psychology/perfectionism-profile/", cat: "psy", tags: "перфекционизм стандарты страх ошибки критика идеальность", keys: ["psy_perfectionism_hist_v1"] },
        { label: "Исполнительные функции и рабочая память", path: "psychology/attention-executive/", cat: "psy", tags: "внимание исполнительные функции память фокус планирование", keys: ["psy_exec_func_hist_v1"] },
        { label: "Критическое мышление и информационная гигиена", path: "psychology/critical-thinking/", cat: "psy", tags: "критическое мышление факты источники манипуляции аргументы", keys: ["psy_crit_think_hist_v1"] },
        { label: "Метапознание и стратегии обучения", path: "psychology/learning-styles/", cat: "psy", tags: "обучение метапознание память учёба конспекты практика", keys: ["psy_learning_meta_hist_v1"] },
        { label: "Творческий стиль и дивергентное мышление", path: "psychology/creativity-divergent/", cat: "psy", tags: "креативность творчество идеи дивергентное мышление инновации", keys: ["psy_creativity_hist_v1"] },
        { label: "Толерантность к неопределённости", path: "psychology/uncertainty-tolerance/", cat: "psy", tags: "неопределённость неизвестность тревога планирование адаптация", keys: ["psy_uncertainty_hist_v1"] },
        { label: "Руминация, тревожные циклы и выход в действие", path: "psychology/rumination-worry/", cat: "psy", tags: "руминация тревога навязчивые мысли переживания жвачка", keys: ["psy_rumination_hist_v1"] },
        { label: "Цифровая гигиена и дофаминовая нагрузка", path: "psychology/digital-wellbeing/", cat: "psy", tags: "цифровая гигиена телефон дофамин скроллинг экран fomo соцсети", keys: ["psy_digital_well_hist_v1"] },
        { label: "Архитектура привычек и автоматизмов", path: "psychology/habit-architecture/", cat: "psy", tags: "привычки дисциплина автоматизмы триггеры система срывы", keys: ["psy_habit_arch_hist_v1"] },
        { label: "Хронотип и суточные окна продуктивности", path: "psychology/chronotype-energy/", cat: "psy", tags: "хронотип энергия жаворонок сова биоритмы продуктивность расписание", keys: ["psy_chronotype_hist_v1"] },
        { label: "Самосострадание vs внутренний критик (К. Нефф)", path: "psychology/self-compassion/", cat: "psy", tags: "самосострадание самокритик поддержка доброта нефф принятие", keys: ["psy_self_compassion_hist_v1"] },
        { label: "Временная перспектива (Ф. Зимбардо, совр.)", path: "psychology/time-perspective/", cat: "psy", tags: "временная перспектива зимбардо прошлое настоящее будущее баланс", keys: ["psy_time_persp_hist_v1"] },
        { label: "Поток и вовлечённость в деятельность", path: "psychology/flow-engagement/", cat: "psy", tags: "поток вовлечённость чиксентмихайи интерес вдохновение процесс", keys: ["psy_flow_eng_hist_v1"] },
        { label: "Ассертивность и уверенная коммуникация", path: "psychology/assertiveness-rights/", cat: "psy", tags: "ассертивность уверенность границы отказ нет просьба критика", keys: ["psy_assertiveness_hist_v1"] },
        { label: "Психологическая безопасность и доверие в команде", path: "psychology/trust-safety/", cat: "psy", tags: "психологическая безопасность доверие команда открытость ошибки коллектив", keys: ["psy_trust_safety_hist_v1"] },
        { label: "Контуры эмпатии и защита от эмоционального заражения", path: "psychology/empathy-contours/", cat: "psy", tags: "эмпатия сопереживание границы заражение понимание забота", keys: ["psy_empathy_hist_v1"] },
        { label: "Социальная батарейка и баланс интро-/экстраверсии", path: "psychology/social-energy/", cat: "psy", tags: "социальная батарейка интроверсия экстраверсия общение уединение", keys: ["psy_social_energy_hist_v1"] },
        { label: "Устойчивость к манипуляциям и газлайтингу", path: "psychology/manipulation-shield/", cat: "psy", tags: "манипуляции газлайтинг давление вина границы защита факты", keys: ["psy_manip_shield_hist_v1"] },
        { label: "Языки заботы, поддержки и признания", path: "psychology/love-care-languages/", cat: "psy", tags: "языки любви забота поддержка близость признание внимание время", keys: ["psy_care_lang_hist_v1"] },
        { label: "Переговорный профиль и поиск взаимовыгодных решений", path: "psychology/negotiation-style/", cat: "psy", tags: "переговоры сделки win-win интересы позиция аргументация", keys: ["psy_negotiation_hist_v1"] },
        { label: "Якоря карьеры (Э. Шейн, современная редакция)", path: "psychology/career-anchors/", cat: "psy", tags: "якоря карьеры шейн карьера профессия автономия управление стабильность", keys: ["psy_career_anchors_hist_v1"] },
        { label: "Современные стили лидерства и влияния", path: "psychology/leadership-styles/", cat: "psy", tags: "лидерство управление стиль влияния команда коучинг визионер", keys: ["psy_leadership_hist_v1"] },
        { label: "Командные роли (в традиции Белбина, совр.)", path: "psychology/team-roles/", cat: "psy", tags: "командные роли белбин команда генератор аналитик координатор реализатор", keys: ["psy_team_roles_hist_v1"] },
        { label: "Самоэффективность и агентность (А. Бандура)", path: "psychology/self-efficacy/", cat: "psy", tags: "самоэффективность агентность бандура уверенность преодоление инициатива", keys: ["psy_self_efficacy_hist_v1"] },
        { label: "Осмысленность жизни и горизонт целей", path: "psychology/meaning-purpose/", cat: "psy", tags: "смысл жизни цели франкл предназначение вклад горизонт", keys: ["psy_meaning_hist_v1"] },
        { label: "Готовность к переменам и навигация переходов", path: "psychology/change-readiness/", cat: "psy", tags: "перемены адаптация переходы гибкость трансформация кризис", keys: ["psy_change_ready_hist_v1"] },
        { label: "Финансовая психология и денежные сценарии", path: "psychology/financial-psychology/", cat: "psy", tags: "финансы деньги денежные сценарии траты тревога накопления бюджет", keys: ["psy_fin_psy_hist_v1"] },
        { label: "Аудит 5 контуров личных границ", path: "psychology/boundary-audit/", cat: "psy", tags: "границы аудит личные границы время работа цифровые тело эмоции", keys: ["psy_boundary_audit_hist_v1"] },
        { label: "Внутренние эго-состояния (Родитель / Взрослый / Ребёнок)", path: "psychology/inner-roles-transactional/", cat: "psy", tags: "эго-состояния берн родитель взрослый ребёнок транзактный анализ", keys: ["psy_ego_states_hist_v1"] },
        { label: "Индекс субъективного благополучия (PERMA+)", path: "psychology/life-satisfaction/", cat: "psy", tags: "благополучие счастье perma селигман удовлетворённость баланс жизни", keys: ["psy_perma_hist_v1"] },
        { label: "Тест на определение уровня IQ (32 задания + матрицы)", path: "psychology/iq-test/", cat: "psy", tags: "iq интеллект матрицы равен логика секундомер", keys: ["psy_iq_test_v1"] },
        { label: "Тест Сьюзен Деллингер (Психогеометрия)", path: "psychology/susan-dellinger/", cat: "psy", tags: "деллингер сьюзен психогеометрия фигуры проективная", keys: ["psy_susan_dellinger_v1"] },
        { label: "Проективный тест Роршаха (10 пятен)", path: "psychology/rorschach-inkblots/", cat: "psy", tags: "роршах пятна проективная ассоциации", keys: ["psy_rorschach_v1"] },
        { label: "Тематический апперцептивный тест (ТАТ — 8 сцен)", path: "psychology/tat-stories/", cat: "psy", tags: "тат сцены сюжеты мотивы проективная", keys: ["psy_tat_stories_v1"] },
        { label: "Проективный тест Сонди (8 факторов)", path: "psychology/szondi-portraits/", cat: "psy", tags: "сонди маски симпатии антипатии проективная", keys: ["psy_szondi_v1"] },
        { label: "Метафорические ассоциативные карты (МАК)", path: "psychology/metaphor-cards/", cat: "psy", tags: "мак карты метафорические проективная", keys: ["psy_metaphor_cards_v1"] },
        { label: "Проективный тест «Кактус» и «Дерево Коха»", path: "psychology/cactus-tree-test/", cat: "psy", tags: "кактус дерево коха рисунок холст проективная", keys: ["psy_cactus_tree_v1"] },
        { label: "Опросник Кеттелла (16PF)", path: "cattell/", cat: "psy", tags: "кеттелл 16pf", keys: ["cattell_history_v1", "cattell_saved_v2"] },
        { label: "Мотивация по Герчикову", path: "gerchikov/", cat: "psy", tags: "герчиков мотивация", keys: ["gerchikov_history_v1"] },
        { label: "Субъективная секунда (время)", path: "time-perception/", cat: "psy", tags: "время восприятие тайминг" },
        { label: "Психогеометрия Деллингер (расш.)", path: "dellinger/", cat: "psy", tags: "деллингер психогеометрия фигуры" },
        { label: "Цветовой тест + Темперамент Белова", path: "color-temperament-test/", cat: "psy", tags: "цвет темперамент белов предпочтения" },
        { label: "Колесо оценки кандидата", path: "candidate-wheel/", cat: "psy", tags: "кандидат оценка карьера компетенции собеседование" },
        { label: "Рефлексия гибких навыков", path: "skills/", cat: "psy", tags: "гибкие навыки soft skills компетенции" },
        { label: "Активность и здоровье", path: "activity-health/", cat: "psy", tags: "здоровье активность привычки энергия" },
        { label: "Трудовая деятельность и отношения", path: "work-relations/", cat: "psy", tags: "работа коллектив отношения карьера" },
        { label: "Adaptive Skill Trainer", path: "trainer/", cat: "psy", tags: "тренажёр навыки ситуации возраст" },
        { label: "Социометрия Морено", path: "psychology/moreno-sociometry/", cat: "psy", tags: "морено социометрия группа связи социограмма" },
        { label: "Тренажер Югатна — возрастная психология", path: "psychology/life-quest/", cat: "psy", tags: "возрастная квест развитие семья югатн" },
        { label: "PSY LAB — тренажёр психолога", path: "psychology/psychologist-lab/", cat: "psy", tags: "тренажёр психолог кейсы консультации" },
        { label: "Мотивация по Герчикову (30 п.)", path: "psychology/motivation-wheel/", cat: "psy", tags: "герчиков мотивация колесо работа" },
        { label: "Формула темперамента Белова (классика)", path: "psychology/belov-temperament/", cat: "psy", tags: "белов темперамент формула" },
        { label: "Психогеометрия (компактная)", path: "psychology/psychogeometry/", cat: "psy", tags: "психогеометрия фигуры деллингер" },
        { label: "Цветовой тест Люшера", path: "psychology/luscher-color/?v=2.3&mode=6", cat: "psy", tags: "люшер цвет предпочтения" },
        { label: "IQ Lab — тест мышления", path: "psychology/iq-lab/", cat: "psy", tags: "iq мышление логика задачи тренажёр" },
        { label: "Диалог с собой 2.0 — коучинг", path: "psychology/coaching/", cat: "psy", tags: "коучинг вопросы саморефлексия диалог" },
        { label: "Письменная рефлексия", path: "psychology/therapy-reflection/?v=7.1", cat: "psy", tags: "рефлексия дневник письменные вопросы" },
        { label: "Дом, дерево, человек (ДДЧ)", path: "psychology/house-tree-person/?v=2.1", cat: "psy", tags: "проективная рисунок дом дерево человек ддч" },
        { label: "Несуществующее животное", path: "psychology/imaginary-animal/?v=1.0", cat: "psy", tags: "проективная рисунок животное" },
        { label: "Человек под дождём", path: "psychology/person-in-rain/?v=1.0", cat: "psy", tags: "проективная рисунок дождь стресс" },
        { label: "Рисунок семьи", path: "psychology/family-drawing/?v=1.0", cat: "psy", tags: "проективная рисунок семья отношения" },
        { label: "Незаконченные предложения", path: "psychology/sentence-completion/?v=1.0", cat: "psy", tags: "проективная предложения письменная" },
        { label: "Таблицы Шульте и Горбова-Шульте (мс)", path: "psychology/schulte-tables/", cat: "psy", tags: "шульте горбов таблицы внимание скорость мс", keys: ["psy_schulte_v1"] },
        { label: "Тест Струпа (интерференция, мс)", path: "psychology/stroop-test/", cat: "psy", tags: "струп stroop интерференция контроль мс", keys: ["psy_stroop_v1"] },
        { label: "Тест N-back (рабочая память)", path: "psychology/n-back/", cat: "psy", tags: "n-back nback нбэк рабочая память dual", keys: ["psy_nback_v1"] },
        { label: "Фрустрационный тест Розенцвейга (12 сцен)", path: "psychology/rosenzweig-frustration/", cat: "psy", tags: "розенцвейг фрустрация проективная gcr", keys: ["psy_rosenzweig_v1"] },
        { label: "Пиктограмма А. Р. Лурии (холст + память)", path: "psychology/luria-pictogram/", cat: "psy", tags: "лурия пиктограмма проективная холст память", keys: ["psy_luria_pictogram_v1"] },
        { label: "Скрининг тревоги, настроения и стресса (GAD/PHQ/PSS)", path: "psychology/anxiety-mood-screening/", cat: "psy", tags: "скрининг gad phq pss тревога настроение стресс", keys: ["psy_anxiety_mood_hist_v1"] },
        { label: "Эмоциональный интеллект (EQ · 5 компетенций)", path: "psychology/eq-intelligence/", cat: "psy", tags: "eq эмоциональный интеллект гоулман эмпатия", keys: ["psy_eq_intel_hist_v1"] },
        { label: "Профиль ранних схем (Дж. Янг · 5 доменов)", path: "psychology/young-schemas/", cat: "psy", tags: "янг схемы схематерапия домены", keys: ["psy_young_schemas_hist_v1"] },
        { label: "Межличностный октант (Т. Лири · 8 стилей)", path: "psychology/leary-interpersonal/", cat: "psy", tags: "лири октант межличностный отношения", keys: ["psy_leary_octant_hist_v1"] },
        { label: "Карта зависимостей и привычек (24 фактора)", path: "psychology/addictions-habits/", cat: "psy", tags: "зависимость зависимости аддикции привычки алкоголь никотин кофе чай сахар мясо соцсети игры секс порно шопинг", keys: ["psy_addictions_hist_v1"] },
        { label: "QA-проверка публикации", path: "psychology/qa.html", cat: "psy", tags: "qa проверка тесты статус" },
        { label: "Все 100+ методик в каталоге →", path: "psychology/", cat: "psy", tags: "каталог все методики проективные тренажёры" }
      ]
    }
  ];

  const CHIPS = [
    { id: "all", label: "Все" },
    { id: "spheres", label: "Сферы жизни" },
    { id: "thematic", label: "Тематические" },
    { id: "wheels", label: "Хаб и кабинет" },
    { id: "psy", label: "Психология" }
  ];

  function detectBaseUrl() {
    if (typeof document === "undefined") return "../";
    const scripts = document.querySelectorAll("script[src]");
    for (let i = scripts.length - 1; i >= 0; i--) {
      const raw = scripts[i].getAttribute("src") || "";
      if (raw.indexOf("wheel-nav.js") !== -1) {
        try {
          const full = new URL(raw, location.href);
          return new URL("../", full).href;
        } catch (e) {}
      }
    }
    const idx = location.pathname.indexOf("/wheel/");
    if (idx !== -1) return location.origin + location.pathname.slice(0, idx + 1);
    if (location.pathname.indexOf("/YUGATNEO-ACADEMY/") === 0) return location.origin + "/YUGATNEO-ACADEMY/";
    return location.pathname.indexOf("/psy-tools/") === 0 ? location.origin + "/psy-tools/" : location.origin + "/";
  }

  function hasMeaningfulValue(raw) {
    if (!raw || raw.length <= 2 || raw === "[]" || raw === "{}") return false;
    try {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed)) {
        return parsed.some(function (v) { return v !== null && v !== undefined && v !== ""; });
      }
      if (parsed && typeof parsed === "object") {
        if (Array.isArray(parsed.wheels)) {
          return parsed.wheels.some(function (w) {
            return w && Array.isArray(w.rays) && w.rays.some(function (r) { return r && r.value !== null && r.value !== undefined; });
          });
        }
        if (parsed.records && typeof parsed.records === "object") return Object.keys(parsed.records).length > 0;
        if (parsed.entries && typeof parsed.entries === "object") return Object.keys(parsed.entries).length > 0;
        return Object.keys(parsed).length > 0;
      }
      return Boolean(parsed);
    } catch (e) {
      return raw.length > 2;
    }
  }

  function itemStatus(item) {
    if (typeof localStorage === "undefined" || !item.keys) return null;
    for (let i = 0; i < item.keys.length; i++) {
      try {
        if (hasMeaningfulValue(localStorage.getItem(item.keys[i]))) return "done";
      } catch (e) {}
    }
    return "none";
  }

  let cachedSearchEngine = null;
  function getSearchEngine() {
    if (root && root.PsySearch && typeof root.PsySearch.scoreMatch === "function") return root.PsySearch;
    if (cachedSearchEngine) return cachedSearchEngine;
    if (typeof require === "function") {
      try {
        cachedSearchEngine = require("../assets/psy-search.js");
        return cachedSearchEngine;
      } catch (e) {}
    }
    return null;
  }

  function fallbackNormalize(str) {
    return String(str || "")
      .toLowerCase()
      .replace(/ё/g, "е")
      .replace(/([а-яa-z])\1+/g, "$1")
      .replace(/[^a-zа-я0-9]+/g, " ")
      .trim();
  }

  function scoreItem(query, item) {
    const eng = getSearchEngine();
    if (eng) {
      return eng.scoreMatch(query, { title: item.label || "", tags: item.tags || "", path: item.path || "" });
    }
    const qTokens = fallbackNormalize(query).split(" ").filter(Boolean);
    if (!qTokens.length) return 1;
    const hay = fallbackNormalize((item.label || "") + " " + (item.tags || "") + " " + (item.path || ""));
    for (let i = 0; i < qTokens.length; i++) {
      if (hay.indexOf(qTokens[i]) === -1) return 0;
    }
    return fallbackNormalize(item.label || "").indexOf(qTokens[0]) !== -1 ? 100 : 50;
  }

  function filterSections(query, cat) {
    const q = String(query || "").trim();
    const active = cat || "all";
    const out = [];
    for (let s = 0; s < SECTIONS.length; s++) {
      const sec = SECTIONS[s];
      const scored = [];
      for (let i = 0; i < sec.items.length; i++) {
        const it = sec.items[i];
        const catOk = q.length > 0 || active === "all" || it.cat === active || (active === "wheels" && (it.cat === "wheels" || it.cat === "nav"));
        if (!catOk) continue;
        const sc = q.length > 0 ? scoreItem(q, it) : 1;
        if (sc > 0) scored.push({ item: it, score: sc, idx: i });
      }
      if (scored.length) {
        if (q.length > 0) scored.sort(function (a, b) { return b.score - a.score || a.idx - b.idx; });
        out.push({ id: sec.id, title: sec.title, topScore: scored[0].score, items: scored.map(function (x) { return x.item; }) });
      }
    }
    if (q.length > 0) out.sort(function (a, b) { return b.topScore - a.topScore; });
    return out;
  }

  function normalizePath(href) {
    try {
      return new URL(href, location.href).pathname.replace(/index\.html$/, "");
    } catch (e) {
      return href;
    }
  }

  let exportLoaderPromise = null;
  function ensurePsyExport(baseHref) {
    if (root.PsyExport) return Promise.resolve(root.PsyExport);
    if (exportLoaderPromise) return exportLoaderPromise;
    exportLoaderPromise = new Promise(function (resolve, reject) {
      const script = document.createElement("script");
      script.src = new URL("assets/psy-export.js", baseHref).href;
      script.onload = function () {
        if (root.PsyExport) resolve(root.PsyExport);
        else reject(new Error("PsyExport не инициализирован"));
      };
      script.onerror = function () {
        exportLoaderPromise = null;
        reject(new Error("Не удалось загрузить модуль экспорта assets/psy-export.js"));
      };
      document.head.appendChild(script);
    });
    return exportLoaderPromise;
  }

  function slugFromPath() {
    const segs = location.pathname.replace(/index\.html$/, "").split("/").filter(Boolean);
    const tail = segs[segs.length - 1] || "wheel-balance";
    return "psy-tools-" + tail.replace(/[^a-z0-9_-]+/gi, "-").toLowerCase() + "-" + new Date().toISOString().slice(0, 10);
  }

  function collectWheelMetrics() {
    const metrics = [];
    const rcCols = document.querySelectorAll("#resultsChart .rc-col");
    if (rcCols.length) {
      rcCols.forEach(function (col) {
        const lbl = col.querySelector(".rc-label");
        const val = col.querySelector(".rc-value");
        const goal = col.querySelector(".rc-goal-label");
        if (!lbl || !val) return;
        const labelText = lbl.textContent.trim();
        const rawVal = val.textContent.trim();
        const num = Number(rawVal.replace(",", "."));
        const goalTxt = goal && goal.textContent.trim() ? (" · цель " + goal.textContent.trim()) : "";
        metrics.push({
          label: labelText,
          value: (Number.isFinite(num) ? (rawVal + "/10") : rawVal) + goalTxt,
          pct: Number.isFinite(num) ? Math.max(0, Math.min(100, Math.round(num * 10))) : 0
        });
      });
    } else {
      const statCards = document.querySelectorAll(".stats .stat, .stat");
      statCards.forEach(function (st) {
        if (metrics.length >= 8) return;
        const valEl = st.querySelector("b, .stat-value, strong");
        const lblEl = st.querySelector("span, .stat-label, small");
        if (valEl && lblEl) {
          const l = lblEl.textContent.trim();
          const v = valEl.textContent.trim();
          if (l && v) metrics.push({ label: l, value: v });
        }
      });
    }
    return metrics;
  }

  function collectWheelNotes() {
    const notes = [];
    const subtitleEl = document.querySelector(".subtitle, .lead, main > p");
    if (subtitleEl && subtitleEl.textContent.trim()) {
      notes.push(subtitleEl.textContent.trim().slice(0, 220));
    }
    const statEls = document.querySelectorAll("#stats .stat, .stats .stat");
    if (statEls.length) {
      const parts = [];
      statEls.forEach(function (st) {
        const v = st.querySelector(".stat-value, b");
        const l = st.querySelector(".stat-label, span");
        if (v && l) parts.push(l.textContent.trim() + ": " + v.textContent.trim());
      });
      if (parts.length) notes.push("Сводка: " + parts.slice(0, 6).join(" · "));
    }
    notes.push("Принцип Остатка (UNKNOWN != ABSENT): неоценённые лучи не приравниваются к 0 и остаются открытыми для дальнейшей рефлексии.");
    return notes;
  }

  function mountWheelExport(baseHref) {
    const canvas = document.querySelector("canvas#wheel");
    const svg = !canvas ? document.querySelector("svg#chart, svg#wheel") : null;
    const diagram = canvas || svg;
    if (!diagram) return;

    const h1 = document.querySelector("h1");
    const pageTitle = (h1 ? h1.textContent.replace(/^[\s🌀◉●]+/, "").trim() : document.title) || "Колесо баланса";
    const disclaimer = "PSY-TOOLS · Колесо баланса · Инструмент самонаблюдения и рефлексии. Оценки отражают субъективное восприятие на момент заполнения и не являются диагнозом.";

    function runExport(mode, btn) {
      const orig = btn.textContent;
      btn.disabled = true;
      btn.textContent = mode === "pdf" ? "⏳ Готовим PDF…" : "⏳ Готовим PNG…";
      ensurePsyExport(baseHref)
        .then(function (exp) {
          const cfg = {
            charts: [{ el: diagram, caption: pageTitle }],
            title: pageTitle,
            subtitle: "Срез самонаблюдения · " + new Date().toLocaleDateString("ru-RU"),
            metrics: collectWheelMetrics(),
            notes: collectWheelNotes(),
            disclaimer: disclaimer,
            filename: slugFromPath()
          };
          return mode === "pdf" ? exp.exportPdf(cfg) : exp.exportPng(cfg);
        })
        .catch(function (err) {
          alert("Не удалось выполнить экспорт: " + (err && err.message ? err.message : err));
        })
        .finally(function () {
          btn.disabled = false;
          btn.textContent = orig;
        });
    }

    // 1) Classic canvas wheels (wheel/index.html, health, work, finance, etc.)
    const pngBtn = document.getElementById("pngBtn");
    if (canvas && pngBtn && !document.getElementById("pdfBtn")) {
      const pdfBtn = document.createElement("button");
      pdfBtn.type = "button";
      pdfBtn.id = "pdfBtn";
      pdfBtn.className = pngBtn.className || "main-button";
      pdfBtn.textContent = "📄 Экспорт PDF";
      pdfBtn.addEventListener("click", function () { runExport("pdf", pdfBtn); });
      pngBtn.insertAdjacentElement("afterend", pdfBtn);

      // Enhance modal with 1-click PNG file download
      const closeModal = document.getElementById("closeModal");
      if (closeModal && !document.getElementById("pngDirectDownloadBtn")) {
        const dlBtn = document.createElement("button");
        dlBtn.type = "button";
        dlBtn.id = "pngDirectDownloadBtn";
        dlBtn.className = "main-button primary";
        dlBtn.style.marginBottom = "8px";
        dlBtn.textContent = "⬇ Скачать PNG-отчёт";
        dlBtn.addEventListener("click", function () { runExport("png", dlBtn); });
        closeModal.insertAdjacentElement("beforebegin", dlBtn);
      }
      return;
    }

    // 2) Modern SVG wheels (custom, dependencies, virtues, soft-skills)
    if (svg && !document.getElementById("psyWheelExportBar")) {
      const bar = document.createElement("div");
      bar.id = "psyWheelExportBar";
      bar.style.cssText = "display:flex;gap:8px;flex-wrap:wrap;margin:12px 0 4px;justify-content:center";

      const mkBtn = function (id, text, primary) {
        const b = document.createElement("button");
        b.type = "button";
        b.id = id;
        b.textContent = text;
        b.style.cssText = "padding:9px 13px;border-radius:10px;border:1px solid " +
          (primary ? "#78ddd1" : "#3a5372") + ";background:" +
          (primary ? "#216e64" : "#15253b") + ";color:#fff;font:600 13.5px/1.2 system-ui,sans-serif;cursor:pointer;min-height:40px";
        return b;
      };

      const bPng = mkBtn("wheelExportPngBtn", "🖼 Скачать PNG", false);
      const bPdf = mkBtn("wheelExportPdfBtn", "📄 Экспорт PDF", true);
      const bSvg = mkBtn("wheelExportSvgBtn", "⬇ SVG", false);

      bPng.addEventListener("click", function () { runExport("png", bPng); });
      bPdf.addEventListener("click", function () { runExport("pdf", bPdf); });
      bSvg.addEventListener("click", function () {
        ensurePsyExport(baseHref).then(function (exp) {
          exp.exportSvg(svg, slugFromPath());
        });
      });

      bar.appendChild(bPng);
      bar.appendChild(bPdf);
      bar.appendChild(bSvg);
      svg.insertAdjacentElement("afterend", bar);
    }
  }

  function mount() {
    if (typeof document === "undefined" || document.getElementById("psyWheelQuickNav")) return;
    const baseHref = detectBaseUrl();
    const currentPath = normalizePath(location.href);

    const style = document.createElement("style");
    style.textContent = [
      "#psyWheelQuickNav{position:fixed;bottom:calc(14px + env(safe-area-inset-bottom,0px));right:14px;z-index:2147480000;color:#eaf5ff;font:14px/1.4 system-ui,-apple-system,BlinkMacSystemFont,Segoe UI,sans-serif}",
      "#psyWheelQuickNav *{box-sizing:border-box}",
      "#psyWheelQuickNav .wn-toggle{display:inline-flex;align-items:center;gap:8px;min-height:46px;padding:10px 15px;background:#216e64;color:#fff;border:2px solid #78ddd1;border-radius:99px;box-shadow:0 6px 22px #0009;font:inherit;font-weight:760;cursor:pointer;user-select:none}",
      "#psyWheelQuickNav .wn-toggle:hover{background:#298276}",
      "#psyWheelQuickNav .wn-toggle:focus-visible,#psyWheelQuickNav a:focus-visible,#psyWheelQuickNav button:focus-visible,#psyWheelQuickNav input:focus-visible{outline:3px solid #f4d583;outline-offset:2px}",
      "#psyWheelQuickNav .wheels-panel{position:fixed;bottom:calc(70px + env(safe-area-inset-bottom,0px));right:14px;width:min(380px,calc(100vw - 28px));max-height:min(76vh,640px);display:flex;flex-direction:column;background:#101d30;color:#eaf5ff;border:1px solid #4a627a;border-radius:16px;box-shadow:0 20px 65px #000c;overflow:hidden}",
      "#psyWheelQuickNav .wheels-panel[hidden]{display:none!important}",
      "#psyWheelQuickNav .wn-head{padding:12px 13px 10px;border-bottom:1px solid #2b425c;background:#0d1726}",
      "#psyWheelQuickNav .wn-head-row{display:flex;align-items:center;justify-content:space-between;gap:8px;margin-bottom:8px}",
      "#psyWheelQuickNav .wn-title{font-size:14px;font-weight:800;color:#9edbd4}",
      "#psyWheelQuickNav .wn-close{background:#182a42;border:1px solid #3c5978;color:#eaf5ff;border-radius:8px;min-height:30px;padding:2px 9px;font:inherit;font-size:13px;cursor:pointer}",
      "#psyWheelQuickNav .wn-search-wrap{position:relative;display:flex;align-items:center}",
      "#psyWheelQuickNav .wn-search{width:100%;padding:8px 32px 8px 11px;border-radius:10px;border:1px solid #3c5978;background:#09111d;color:#eaf5ff;font:inherit;font-size:13.5px}",
      "#psyWheelQuickNav .wn-clear{position:absolute;right:6px;background:#182a42;border:1px solid #3c5978;color:#eaf5ff;border-radius:7px;width:22px;height:22px;padding:0;line-height:1;font-size:12px;cursor:pointer;display:grid;place-items:center}",
      "#psyWheelQuickNav .wn-clear[hidden]{display:none!important}",
      "#psyWheelQuickNav .wn-hint{margin-top:6px;font-size:11.5px;color:#9edbd4}",
      "#psyWheelQuickNav .wn-hint[hidden]{display:none!important}",
      "#psyWheelQuickNav .wn-chips{display:flex;gap:5px;flex-wrap:wrap;margin-top:8px}",
      "#psyWheelQuickNav .wn-chip{padding:4px 9px;border-radius:999px;border:1px solid #35506d;background:#14253b;color:#b7cadf;font:inherit;font-size:11.5px;cursor:pointer}",
      "#psyWheelQuickNav .wn-chip[aria-pressed=true]{background:#216e64;color:#fff;border-color:#78ddd1;font-weight:700}",
      "#psyWheelQuickNav .wn-body{overflow:auto;overscroll-behavior:contain;padding:8px 12px 12px;flex:1}",
      "#psyWheelQuickNav h2{margin:11px 4px 5px!important;color:#9edbd4!important;font:bold 11px/1.25 system-ui,sans-serif!important;text-transform:uppercase!important;letter-spacing:.05em!important;text-align:left!important}",
      "#psyWheelQuickNav h2:first-child{margin-top:3px!important}",
      "#psyWheelQuickNav a{display:flex!important;align-items:center!important;justify-content:space-between!important;gap:8px!important;font:13.5px/1.35 system-ui,sans-serif!important;text-decoration:none!important;padding:8px 10px!important;color:#eaf5ff!important;background:transparent!important;border:0!important;border-radius:9px!important;transform:none!important;width:auto!important;height:auto!important;position:static!important;box-shadow:none!important}",
      "#psyWheelQuickNav a:hover,#psyWheelQuickNav a[aria-current=page]{background:#263e55!important;color:#fff!important}",
      "#psyWheelQuickNav a[aria-current=page]{font-weight:700!important}",
      "#psyWheelQuickNav .wn-dot{width:8px;height:8px;border-radius:50%;flex:0 0 8px}",
      "#psyWheelQuickNav .wn-dot.done{background:#78ddd1}",
      "#psyWheelQuickNav .wn-dot.none{background:#344a62}",
      "#psyWheelQuickNav .wn-foot{padding:8px 12px;border-top:1px solid #243850;background:#0b1422;font-size:11.5px;color:#98b0c9;display:flex;justify-content:space-between;gap:8px;flex-wrap:wrap}",
      "@media print{#psyWheelQuickNav,#psyWheelExportBar{display:none!important}}"
    ].join("\n");
    document.head.appendChild(style);

    const nav = document.createElement("nav");
    nav.id = "psyWheelQuickNav";
    nav.setAttribute("aria-label", "Меню колёс баланса и методик PSY-TOOLS");

    const toggle = document.createElement("button");
    toggle.type = "button";
    toggle.className = "wn-toggle";
    toggle.setAttribute("aria-expanded", "false");
    toggle.setAttribute("aria-controls", "psyWheelPanel");
    toggle.innerHTML = '<span aria-hidden="true">☰</span><span>Меню колёс и методик</span>';

    const panel = document.createElement("div");
    panel.id = "psyWheelPanel";
    panel.className = "wheels-panel";
    panel.hidden = true;

    const head = document.createElement("div");
    head.className = "wn-head";
    head.innerHTML =
      '<div class="wn-head-row"><span class="wn-title">Колёса баланса и методики · YUGATNEO</span><button type="button" class="wn-close" aria-label="Закрыть меню">✕</button></div>' +
      '<div class="wn-search-wrap"><input type="search" class="wn-search" placeholder="Поиск колеса или методики (IQ, Деллингер, здоровье, сон...)" aria-label="Поиск" autocomplete="off"><button type="button" class="wn-clear" aria-label="Очистить поиск" hidden>✕</button></div>' +
      '<div class="wn-hint" hidden>Поиск по всем колёсам и методикам (опечатки, ё/е, синонимы)</div>' +
      '<div class="wn-chips" role="group" aria-label="Фильтр"></div>';

    const body = document.createElement("div");
    body.className = "wn-body";

    const foot = document.createElement("div");
    foot.className = "wn-foot";
    foot.innerHTML = '<span>● есть оценки · ○ Остаток · Alt+M</span><span id="wnCount"></span>';

    panel.appendChild(head);
    panel.appendChild(body);
    panel.appendChild(foot);
    nav.appendChild(panel);
    nav.appendChild(toggle);
    document.body.appendChild(nav);

    const searchInput = head.querySelector(".wn-search");
    const clearBtn = head.querySelector(".wn-clear");
    const hintEl = head.querySelector(".wn-hint");
    const chipsBox = head.querySelector(".wn-chips");
    const closeBtn = head.querySelector(".wn-close");
    const countEl = foot.querySelector("#wnCount");

    let activeCat = "all";

    CHIPS.forEach(function (ch) {
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "wn-chip";
      btn.textContent = ch.label;
      btn.setAttribute("aria-pressed", String(ch.id === activeCat));
      btn.addEventListener("click", function () {
        activeCat = ch.id;
        if (searchInput.value) searchInput.value = "";
        chipsBox.querySelectorAll(".wn-chip").forEach(function (b, idx) {
          b.setAttribute("aria-pressed", String(CHIPS[idx].id === activeCat));
        });
        renderList();
      });
      chipsBox.appendChild(btn);
    });

    function renderList() {
      body.replaceChildren();
      const qVal = (searchInput.value || "").trim();
      clearBtn.hidden = !qVal;
      hintEl.hidden = !qVal;
      const filtered = filterSections(qVal, activeCat);
      let count = 0;
      if (!filtered.length) {
        const p = document.createElement("p");
        p.style.cssText = "color:#98b0c9;font-size:13px;padding:10px 6px;margin:0";
        p.textContent = "Ничего не найдено. Попробуйте очистить поиск.";
        body.appendChild(p);
        countEl.textContent = "0 пунктов";
        return;
      }
      filtered.forEach(function (sec) {
        const title = document.createElement("h2");
        title.textContent = sec.title;
        body.appendChild(title);
        sec.items.forEach(function (it) {
          count++;
          const a = document.createElement("a");
          const targetUrl = new URL(it.path, baseHref).href;
          a.href = targetUrl;
          if (normalizePath(targetUrl) === currentPath) a.setAttribute("aria-current", "page");
          const span = document.createElement("span");
          span.textContent = it.label;
          a.appendChild(span);
          const st = itemStatus(it);
          if (st) {
            const dot = document.createElement("span");
            dot.className = "wn-dot " + st;
            dot.title = st === "done" ? "Есть локальные оценки" : "Не заполнено (Остаток)";
            a.appendChild(dot);
          }
          body.appendChild(a);
        });
      });
      countEl.textContent = count + " пунктов";
    }

    function setOpen(open) {
      panel.hidden = !open;
      toggle.setAttribute("aria-expanded", String(open));
      if (open) {
        renderList();
        const cur = body.querySelector('[aria-current="page"]');
        if (cur && cur.scrollIntoView) {
          try { cur.scrollIntoView({ block: "nearest" }); } catch (e) {}
        }
        searchInput.focus();
      }
    }

    toggle.addEventListener("click", function () { setOpen(panel.hidden); });
    closeBtn.addEventListener("click", function () { setOpen(false); toggle.focus(); });
    searchInput.addEventListener("input", renderList);
    searchInput.addEventListener("keydown", function (ev) {
      if (ev.key === "Enter") {
        const firstLink = body.querySelector("a");
        if (firstLink) {
          ev.preventDefault();
          location.href = firstLink.href;
        }
      }
    });
    clearBtn.addEventListener("click", function () {
      searchInput.value = "";
      renderList();
      searchInput.focus();
    });

    if (!root.PsyShell && !document.getElementById("psy-shell-loader")) {
      const shs = document.createElement("script");
      shs.id = "psy-shell-loader";
      shs.src = new URL("assets/psy-shell.js?v=1", baseHref).href;
      document.head.appendChild(shs);
    }

    if (!root.PsySearch && !document.getElementById("psy-search-loader")) {
      const ss = document.createElement("script");
      ss.id = "psy-search-loader";
      ss.src = new URL("assets/psy-search.js?v=1", baseHref).href;
      ss.onload = function () {
        if (searchInput.value) renderList();
      };
      document.head.appendChild(ss);
    }

    document.addEventListener("pointerdown", function (event) {
      if (!panel.hidden && !nav.contains(event.target)) setOpen(false);
    });
    document.addEventListener("keydown", function (event) {
      if (event.key === "Escape" && !panel.hidden) {
        setOpen(false);
        toggle.focus();
      } else if (event.altKey && (event.key === "m" || event.key === "M" || event.key === "ь" || event.key === "Ь")) {
        event.preventDefault();
        setOpen(panel.hidden);
      }
    });

    root.PsyMethodMenu = {
      open: function () { setOpen(true); },
      close: function () { setOpen(false); },
      toggle: function () { setOpen(panel.hidden); },
      sections: SECTIONS,
      filterSections: filterSections
    };

    mountWheelExport(baseHref);
  }

  if (typeof module !== "undefined" && module.exports) {
    module.exports = {
      SECTIONS: SECTIONS,
      CHIPS: CHIPS,
      filterSections: filterSections,
      hasMeaningfulValue: hasMeaningfulValue
    };
  }

  if (typeof document !== "undefined") {
    if (document.readyState === "loading") {
      document.addEventListener("DOMContentLoaded", mount, { once: true });
    } else {
      mount();
    }
  }
})(typeof window !== "undefined" ? window : globalThis);
