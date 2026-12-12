(function (root) {
  "use strict";

  const MENU_SECTIONS = [
    {
      id: "nav",
      title: "Навигация",
      items: [
        { label: "Главная PSY-TOOLS", path: "", tags: "главная философия начало", cat: "all" },
        { label: "Каталог всех методик", path: "psychology/", tags: "каталог список все методики", cat: "all" },
        { label: "Кабинет самонаблюдения", path: "psychology/profile-hub.html", tags: "кабинет профиль архив json остаток", cat: "all" },
        { label: "Батареи и маршруты (6 пакетов)", path: "psychology/batteries.html", tags: "батареи маршруты пакеты комплекс план pdf", cat: "all" },
        { label: "Колёса баланса (хаб)", path: "wheel/hub.html", tags: "колёса баланс сферы жизни хаб", cat: "wheels" },
        { label: "Личный кабинет колёс", path: "wheel/cabinet.html", tags: "колёса кабинет сводка история экспорт", cat: "wheels" },
        { label: "Исследования (9 потоков)", path: "research/", tags: "исследования потоки сознание", cat: "all" },
        { label: "QA-проверка публикации", path: "psychology/qa.html", tags: "qa проверка тесты статус", cat: "all" }
      ]
    },
    {
      id: "wheels",
      title: "Колёса баланса (18)",
      items: [
        { label: "Основное колесо баланса", path: "wheel/", tags: "колесо баланса сферы жизни цели история", cat: "wheels", keys: ["wheelBalanceV3Values"] },
        { label: "Конструктор своего колеса", path: "wheel/custom/", tags: "конструктор своё колесо лучи каталог", cat: "wheels", keys: ["wheelBalanceCustomV1"] },
        { label: "Колесо: Здоровье", path: "wheel/health/", tags: "колесо здоровье сон питание энергия тело", cat: "wheels", keys: ["wheelNestedV2_health_Values"] },
        { label: "Колесо: Работа и карьера", path: "wheel/work/", tags: "колесо работа карьера нагрузка коллеги", cat: "wheels", keys: ["wheelNestedV2_work_Values"] },
        { label: "Колесо: Финансы", path: "wheel/finance/", tags: "колесо финансы доход расходы устойчивость", cat: "wheels", keys: ["wheelNestedV2_finance_Values"] },
        { label: "Колесо: Отношения и семья", path: "wheel/relationships/", tags: "колесо отношения семья близость партнёр", cat: "wheels", keys: ["wheelNestedV2_relationships_Values"] },
        { label: "Колесо: Друзья и общение", path: "wheel/social/", tags: "колесо друзья общение социальная жизнь", cat: "wheels", keys: ["wheelNestedV2_social_Values"] },
        { label: "Колесо: Личное развитие", path: "wheel/development/", tags: "колесо развитие обучение навыки рост", cat: "wheels", keys: ["wheelNestedV2_development_Values"] },
        { label: "Колесо: Отдых и восстановление", path: "wheel/rest/", tags: "колесо отдых восстановление досуг пауза", cat: "wheels", keys: ["wheelNestedV2_rest_Values"] },
        { label: "Колесо: Творчество и самореализация", path: "wheel/creativity/", tags: "колесо творчество самовыражение идеи", cat: "wheels", keys: ["wheelNestedV2_creativity_Values"] },
        { label: "Колесо: Самоосознание и рефлексия", path: "wheel/self_awareness/", tags: "колесо самоосознание рефлексия ценности", cat: "wheels", keys: ["wheelBalanceSelfAwarenessValues"] },
        { label: "Колесо привычек и зависимостей", path: "wheel/dependencies/", tags: "колесо привычки зависимости частота контроль", cat: "wheels", keys: ["psyToolsHabitFrequencyV1"] },
        { label: "Колесо добродетелей (этика и VIA)", path: "wheel/virtues/", tags: "колесо добродетели этика сократ аристотель via", cat: "wheels", keys: ["wheelBalanceVirtuesV1"] },
        { label: "Гибкие навыки детей (6–16 лет)", path: "wheel/soft-skills/", tags: "колесо дети гибкие навыки soft skills развитие", cat: "wheels", keys: ["psyToolsSoftSkillsV1"] },
        { label: "Колесо страхов", path: "wheel/fear/", tags: "колесо страхи тревога выбор опора", cat: "wheels", keys: ["wheelFearV3Values"] },
        { label: "Колесо сексуальности", path: "wheel/sexuality/", tags: "колесо сексуальность близость взаимность границы", cat: "wheels", keys: ["wheelSexualityV3Values"] },
        { label: "Колесо деструктивности", path: "wheel/destructiveness/", tags: "колесо деструктивность импульсы реакции самонаблюдение", cat: "wheels", keys: ["wheelDestructivenessV3Values"] },
        { label: "Хаб и QA всех колёс баланса", path: "wheel/hub.html", tags: "колесо хаб каталог все колёса", cat: "wheels" }
      ]
    },
    {
      id: "new",
      title: "Новые актуальные методики (50)",
      items: [
        { label: "Баланс ресурсов и выгорания (JD-R)", path: "psychology/burnout-energy/", tags: "выгорание усталость стресс энергия работа ресурсы", cat: "energy", keys: ["psy_burnout_history_v1"], draftKeys: ["psy_burnout_draft_v1"] },
        { label: "Стили поведения в конфликте", path: "psychology/conflict-styles/", tags: "конфликт спор переговоры отношения работа", cat: "relations", keys: ["psy_conflict_history_v1"], draftKeys: ["psy_conflict_draft_v1"] },
        { label: "Пятифакторный профиль (OCEAN)", path: "psychology/big-five-facets/", tags: "личность big five ocean черты характер", cat: "identity", keys: ["psy_big5_history_v1"], draftKeys: ["psy_big5_draft_v1"] },
        { label: "Эмоциональный компас", path: "psychology/emotional-compass/", tags: "эмоции чувства регуляция кейсы гранулярность", cat: "relations", keys: ["psy_emo_compass_hist_v1"], draftKeys: ["psy_emo_compass_draft_v1"] },
        { label: "Компас ценностей и действий", path: "psychology/values-compass/", tags: "ценности смысл шварц act выбор цели", cat: "identity", keys: ["psy_values_compass_hist_v1"], draftKeys: ["psy_values_compass_state_v1"] },
        { label: "Копинг-стратегии в стрессе", path: "psychology/coping-strategies/", tags: "копинг стресс совладание напряжение", cat: "energy", keys: ["psy_coping_hist_v1"], draftKeys: ["psy_coping_draft_v1"] },
        { label: "Когнитивные искажения и рефрейминг", path: "psychology/cognitive-traps/", tags: "искажения кпт мысли тревога рефрейминг", cat: "mind", keys: ["psy_cog_traps_hist_v1"], draftKeys: ["psy_cog_traps_draft_v1"] },
        { label: "Привязанность и личные границы", path: "psychology/attachment-boundaries/", tags: "привязанность границы близость отношения тревога", cat: "relations", keys: ["psy_attach_bounds_hist_v1"], draftKeys: ["psy_attach_bounds_draft_v1"] },
        { label: "Прокрастинация и архитектура внимания", path: "psychology/procrastination-focus/", tags: "прокрастинация фокус внимание откладывание таймер", cat: "mind", keys: ["psy_procrast_hist_v1"], draftKeys: ["psy_procrast_draft_v1"] },
        { label: "Психологическая устойчивость и адаптивность", path: "psychology/resilience-adaptability/", tags: "устойчивость адаптивность восстановление кризис опора", cat: "energy", keys: ["psy_resilience_hist_v1"], draftKeys: ["psy_resilience_draft_v1"] },
        { label: "Архитектура решений и искажения выбора", path: "psychology/decision-biases/", tags: "решения выбор эвристики риски премортем рациональность", cat: "mind", keys: ["psy_decision_biases_hist_v1"], draftKeys: ["psy_decision_biases_draft_v1"] },
        { label: "Ритм восстановления, сна и цифровой нагрузки", path: "psychology/sleep-recovery/", tags: "сон восстановление усталость экран циркадный режим", cat: "energy", keys: ["psy_sleep_recovery_hist_v1"], draftKeys: ["psy_sleep_recovery_draft_v1"] },
        { label: "Компас диалога, эмпатии и обратной связи", path: "psychology/communication-compass/", tags: "диалог общение эмпатия обратная связь просьба конфликт", cat: "relations", keys: ["psy_comm_compass_hist_v1"], draftKeys: ["psy_comm_compass_draft_v1"] },
        { label: "Трудовая мотивация по Герчикову (совр., %)", path: "psychology/gerchikov-modern/", tags: "герчиков мотивация работа проценты круговая диаграмма карьера", cat: "identity", keys: ["psy_gerchikov_modern_hist_v1"], draftKeys: ["psy_gerchikov_modern_draft_v1"] },
        { label: "Формула темперамента А. Белова (совр., %)", path: "psychology/belov-modern/", tags: "белов темперамент формула холерик сангвиник флегматик меланхолик проценты диаграмма", cat: "identity", keys: ["psy_belov_modern_hist_v1"], draftKeys: ["psy_belov_modern_draft_v1"] },
        { label: "Профиль психотипов (8 радикалов характера)", path: "psychology/psychotypes/", tags: "психотип психотипы радикалы характер личность проценты диаграмма", cat: "identity", keys: ["psy_psychotypes_hist_v1"], draftKeys: ["psy_psychotypes_draft_v1"] },
        { label: "Уровень ригидности и гибкости мышления", path: "psychology/cognitive-rigidity/", tags: "ригидность гибкость мышление установки инертность кейсы переключение", cat: "mind", keys: ["psy_cog_rigidity_hist_v1"], draftKeys: ["psy_cog_rigidity_draft_v1"] },
        { label: "Синдром самозванца и калибровка компетентности", path: "psychology/impostor-calibration/", tags: "самозванец компетентность перфекционизм обесценивание достижения карьера", cat: "mind", keys: ["psy_impostor_hist_v1"], draftKeys: ["psy_impostor_draft_v1"] },
        { label: "Локус контроля и зона влияния", path: "psychology/locus-control/", tags: "локус контроля интернальность экстернальность роттер влияние ответственность", cat: "mind", keys: ["psy_locus_hist_v1"], draftKeys: ["psy_locus_draft_v1"] },
        { label: "Карта триггеров стресса и телесных сигналов", path: "psychology/stress-triggers/", tags: "стресс триггеры тело сигналы стабилизация перегрузка", cat: "energy", keys: ["psy_stress_triggers_hist_v1"], draftKeys: ["psy_stress_triggers_draft_v1"] },
        { label: "Профиль перфекционизма (адаптивный vs дезадаптивный)", path: "psychology/perfectionism-profile/", tags: "перфекционизм стандарты страх ошибки критика идеальность", cat: "mind", keys: ["psy_perfectionism_hist_v1"], draftKeys: ["psy_perfectionism_draft_v1"] },
        { label: "Исполнительные функции и рабочая память", path: "psychology/attention-executive/", tags: "внимание исполнительные функции память фокус планирование", cat: "mind", keys: ["psy_exec_func_hist_v1"], draftKeys: ["psy_exec_func_draft_v1"] },
        { label: "Критическое мышление и информационная гигиена", path: "psychology/critical-thinking/", tags: "критическое мышление факты источники манипуляции аргументы", cat: "mind", keys: ["psy_crit_think_hist_v1"], draftKeys: ["psy_crit_think_draft_v1"] },
        { label: "Метапознание и стратегии обучения", path: "psychology/learning-styles/", tags: "обучение метапознание память учёба конспекты практика", cat: "mind", keys: ["psy_learning_meta_hist_v1"], draftKeys: ["psy_learning_meta_draft_v1"] },
        { label: "Творческий стиль и дивергентное мышление", path: "psychology/creativity-divergent/", tags: "креативность творчество идеи дивергентное мышление инновации", cat: "mind", keys: ["psy_creativity_hist_v1"], draftKeys: ["psy_creativity_draft_v1"] },
        { label: "Толерантность к неопределённости", path: "psychology/uncertainty-tolerance/", tags: "неопределённость неизвестность тревога планирование адаптация", cat: "mind", keys: ["psy_uncertainty_hist_v1"], draftKeys: ["psy_uncertainty_draft_v1"] },
        { label: "Руминация, тревожные циклы и выход в действие", path: "psychology/rumination-worry/", tags: "руминация тревога навязчивые мысли переживания жвачка", cat: "mind", keys: ["psy_rumination_hist_v1"], draftKeys: ["psy_rumination_draft_v1"] },
        { label: "Цифровая гигиена и дофаминовая нагрузка", path: "psychology/digital-wellbeing/", tags: "цифровая гигиена телефон дофамин скроллинг экран fomo соцсети", cat: "energy", keys: ["psy_digital_well_hist_v1"], draftKeys: ["psy_digital_well_draft_v1"] },
        { label: "Архитектура привычек и автоматизмов", path: "psychology/habit-architecture/", tags: "привычки дисциплина автоматизмы триггеры система срывы", cat: "energy", keys: ["psy_habit_arch_hist_v1"], draftKeys: ["psy_habit_arch_draft_v1"] },
        { label: "Хронотип и суточные окна продуктивности", path: "psychology/chronotype-energy/", tags: "хронотип энергия жаворонок сова биоритмы продуктивность расписание", cat: "energy", keys: ["psy_chronotype_hist_v1"], draftKeys: ["psy_chronotype_draft_v1"] },
        { label: "Самосострадание vs внутренний критик (К. Нефф)", path: "psychology/self-compassion/", tags: "самосострадание самокритик поддержка доброта нефф принятие", cat: "energy", keys: ["psy_self_compassion_hist_v1"], draftKeys: ["psy_self_compassion_draft_v1"] },
        { label: "Временная перспектива (Ф. Зимбардо, совр.)", path: "psychology/time-perspective/", tags: "временная перспектива зимбардо прошлое настоящее будущее баланс", cat: "energy", keys: ["psy_time_persp_hist_v1"], draftKeys: ["psy_time_persp_draft_v1"] },
        { label: "Поток и вовлечённость в деятельность", path: "psychology/flow-engagement/", tags: "поток вовлечённость чиксентмихайи интерес вдохновение процесс", cat: "energy", keys: ["psy_flow_eng_hist_v1"], draftKeys: ["psy_flow_eng_draft_v1"] },
        { label: "Ассертивность и уверенная коммуникация", path: "psychology/assertiveness-rights/", tags: "ассертивность уверенность границы отказ нет просьба критика", cat: "relations", keys: ["psy_assertiveness_hist_v1"], draftKeys: ["psy_assertiveness_draft_v1"] },
        { label: "Психологическая безопасность и доверие в команде", path: "psychology/trust-safety/", tags: "психологическая безопасность доверие команда открытость ошибки коллектив", cat: "relations", keys: ["psy_trust_safety_hist_v1"], draftKeys: ["psy_trust_safety_draft_v1"] },
        { label: "Контуры эмпатии и защита от эмоционального заражения", path: "psychology/empathy-contours/", tags: "эмпатия сопереживание границы заражение понимание забота", cat: "relations", keys: ["psy_empathy_hist_v1"], draftKeys: ["psy_empathy_draft_v1"] },
        { label: "Социальная батарейка и баланс интро-/экстраверсии", path: "psychology/social-energy/", tags: "социальная батарейка интроверсия экстраверсия общение уединение", cat: "relations", keys: ["psy_social_energy_hist_v1"], draftKeys: ["psy_social_energy_draft_v1"] },
        { label: "Устойчивость к манипуляциям и газлайтингу", path: "psychology/manipulation-shield/", tags: "манипуляции газлайтинг давление вина границы защита факты", cat: "relations", keys: ["psy_manip_shield_hist_v1"], draftKeys: ["psy_manip_shield_draft_v1"] },
        { label: "Языки заботы, поддержки и признания", path: "psychology/love-care-languages/", tags: "языки любви забота поддержка близость признание внимание время", cat: "relations", keys: ["psy_care_lang_hist_v1"], draftKeys: ["psy_care_lang_draft_v1"] },
        { label: "Переговорный профиль и поиск взаимовыгодных решений", path: "psychology/negotiation-style/", tags: "переговоры сделки win-win интересы позиция аргументация", cat: "relations", keys: ["psy_negotiation_hist_v1"], draftKeys: ["psy_negotiation_draft_v1"] },
        { label: "Якоря карьеры (Э. Шейн, современная редакция)", path: "psychology/career-anchors/", tags: "якоря карьеры шейн карьера профессия автономия управление стабильность", cat: "identity", keys: ["psy_career_anchors_hist_v1"], draftKeys: ["psy_career_anchors_draft_v1"] },
        { label: "Современные стили лидерства и влияния", path: "psychology/leadership-styles/", tags: "лидерство управление стиль влияния команда коучинг визионер", cat: "identity", keys: ["psy_leadership_hist_v1"], draftKeys: ["psy_leadership_draft_v1"] },
        { label: "Командные роли (в традиции Белбина, совр.)", path: "psychology/team-roles/", tags: "командные роли белбин команда генератор аналитик координатор реализатор", cat: "identity", keys: ["psy_team_roles_hist_v1"], draftKeys: ["psy_team_roles_draft_v1"] },
        { label: "Самоэффективность и агентность (А. Бандура)", path: "psychology/self-efficacy/", tags: "самоэффективность агентность бандура уверенность преодоление инициатива", cat: "identity", keys: ["psy_self_efficacy_hist_v1"], draftKeys: ["psy_self_efficacy_draft_v1"] },
        { label: "Осмысленность жизни и горизонт целей", path: "psychology/meaning-purpose/", tags: "смысл жизни цели франкл предназначение вклад горизонт", cat: "identity", keys: ["psy_meaning_hist_v1"], draftKeys: ["psy_meaning_draft_v1"] },
        { label: "Готовность к переменам и навигация переходов", path: "psychology/change-readiness/", tags: "перемены адаптация переходы гибкость трансформация кризис", cat: "identity", keys: ["psy_change_ready_hist_v1"], draftKeys: ["psy_change_ready_draft_v1"] },
        { label: "Финансовая психология и денежные сценарии", path: "psychology/financial-psychology/", tags: "финансы деньги денежные сценарии траты тревога накопления бюджет", cat: "practice", keys: ["psy_fin_psy_hist_v1"], draftKeys: ["psy_fin_psy_draft_v1"] },
        { label: "Аудит 5 контуров личных границ", path: "psychology/boundary-audit/", tags: "границы аудит личные границы время работа цифровые тело эмоции", cat: "practice", keys: ["psy_boundary_audit_hist_v1"], draftKeys: ["psy_boundary_audit_draft_v1"] },
        { label: "Внутренние эго-состояния (Родитель / Взрослый / Ребёнок)", path: "psychology/inner-roles-transactional/", tags: "эго-состояния берн родитель взрослый ребёнок транзактный анализ", cat: "practice", keys: ["psy_ego_states_hist_v1"], draftKeys: ["psy_ego_states_draft_v1"] },
        { label: "Индекс субъективного благополучия (PERMA+)", path: "psychology/life-satisfaction/", tags: "благополучие счастье perma селигман удовлетворённость баланс жизни", cat: "practice", keys: ["psy_perma_hist_v1"], draftKeys: ["psy_perma_draft_v1"] }
      ]
    },
    {
      id: "core",
      title: "Базовые методики PSY-TOOLS (10)",
      items: [
        { label: "Опросник Кеттелла (16PF · 185 п.)", path: "cattell/", tags: "кеттелл 16pf личность факторы", cat: "identity", keys: ["cattell_history_v1", "cattell_saved_v2"], draftKeys: ["cattell_draft_v3"] },
        { label: "Мотивация по Герчикову (25 п.)", path: "gerchikov/", tags: "герчиков мотивация работа карьера", cat: "identity", keys: ["gerchikov_history_v1"], draftKeys: ["psyGerbV4"] },
        { label: "Психогеометрия Деллингер (расш.)", path: "dellinger/", tags: "деллингер психогеометрия фигуры", cat: "identity", keys: ["dellinger_history_v1"] },
        { label: "Цветовой тест + Темперамент Белова", path: "color-temperament-test/", tags: "цвет темперамент белов предпочтения", cat: "identity", keys: ["color_temp_history_v1"], draftKeys: ["eugene_color_temp_test_v3"] },
        { label: "Колесо оценки кандидата", path: "candidate-wheel/", tags: "кандидат оценка карьера компетенции собеседование", cat: "identity", keys: ["candidate_wheel_records_v1"] },
        { label: "Рефлексия гибких навыков", path: "skills/", tags: "гибкие навыки soft skills компетенции", cat: "identity", keys: ["psyV6A", "psyV6"] },
        { label: "Активность и здоровье", path: "activity-health/", tags: "здоровье активность привычки энергия", cat: "energy", keys: ["activityHealthWheelV1Journal", "activityHealthWheelV1Values"] },
        { label: "Трудовая деятельность и отношения", path: "work-relations/", tags: "работа коллектив отношения карьера", cat: "relations", keys: ["workRelationsWheelV1Journal", "workRelationsWheelV1Values"] },
        { label: "Лаборатория субъективного времени", path: "time-perception/", tags: "время восприятие хронометрия эксперимент", cat: "mind" },
        { label: "Adaptive Skill Trainer", path: "trainer/", tags: "тренажёр навыки ситуации возраст", cat: "practice" }
      ]
    },
    {
      id: "yugatneo",
      title: "IQ, тренажёры и рефлексия (11)",
      items: [
        { label: "Тест на определение уровня IQ (32 задания + матрицы 3×3)", path: "psychology/iq-test/", tags: "iq интеллект матрицы равен логика числа вербалика секундомер", cat: "mind", keys: ["psy_iq_test_v1"] },
        { label: "Социометрия Морено", path: "psychology/moreno-sociometry/", tags: "морено социометрия группа связи социограмма", cat: "relations" },
        { label: "Тренажер Югатна — возрастная психология", path: "psychology/life-quest/", tags: "возрастная квест развитие семья", cat: "practice", keys: ["yugatna-life-quest-experiments-v1"] },
        { label: "PSY LAB — тренажёр психолога", path: "psychology/psychologist-lab/", tags: "тренажёр психолог кейсы консультации", cat: "practice" },
        { label: "Мотивация по Герчикову (30 п.)", path: "psychology/motivation-wheel/", tags: "герчиков мотивация колесо работа", cat: "identity", draftKeys: ["yugatneo-motivation-wheel-v2"] },
        { label: "Формула темперамента Белова", path: "psychology/belov-temperament/", tags: "белов темперамент формула", cat: "identity" },
        { label: "Психогеометрия (компактная)", path: "psychology/psychogeometry/", tags: "психогеометрия фигуры деллингер", cat: "identity" },
        { label: "Цветовой тест Люшера", path: "psychology/luscher-color/?v=2.3&mode=6", tags: "люшер цвет предпочтения", cat: "identity" },
        { label: "IQ Lab — тест мышления", path: "psychology/iq-lab/", tags: "iq мышление логика задачи тренажёр", cat: "mind", keys: ["yugatneo-iq-v2-history"], draftKeys: ["yugatneo-iq-v2"] },
        { label: "Диалог с собой 2.0 — коучинг", path: "psychology/coaching/", tags: "коучинг вопросы саморефлексия диалог", cat: "practice" },
        { label: "Письменная рефлексия", path: "psychology/therapy-reflection/?v=7.1", tags: "рефлексия дневник письменные вопросы", cat: "practice" },
        { label: "Таблицы Шульте и Горбова-Шульте (мс)", path: "psychology/schulte-tables/", tags: "шульте горбов таблицы внимание скорость секундомер мс", cat: "mind", keys: ["psy_schulte_v1"] },
        { label: "Тест Струпа (интерференция, мс)", path: "psychology/stroop-test/", tags: "струп stroop интерференция контроль внимание мс", cat: "mind", keys: ["psy_stroop_v1"] },
        { label: "Тест N-back (рабочая память, Dual)", path: "psychology/n-back/", tags: "n-back nback нбэк рабочая память внимание dual", cat: "mind", keys: ["psy_nback_v1"] },
        { label: "Скрининг тревоги, настроения и стресса (GAD/PHQ/PSS)", path: "psychology/anxiety-mood-screening/", tags: "скрининг gad phq pss тревога настроение депрессия стресс", cat: "energy", keys: ["psy_anxiety_mood_hist_v1"], draftKeys: ["psy_anxiety_mood_draft_v1"] },
        { label: "Эмоциональный интеллект (EQ · 5 компетенций)", path: "psychology/eq-intelligence/", tags: "eq эмоциональный интеллект гоулман эмпатия саморегуляция", cat: "relations", keys: ["psy_eq_intel_hist_v1"], draftKeys: ["psy_eq_intel_draft_v1"] },
        { label: "Профиль ранних схем (Дж. Янг · 5 доменов)", path: "psychology/young-schemas/", tags: "янг схемы схематерапия домены убеждения", cat: "identity", keys: ["psy_young_schemas_hist_v1"], draftKeys: ["psy_young_schemas_draft_v1"] },
        { label: "Межличностный октант (Т. Лири · 8 стилей)", path: "psychology/leary-interpersonal/", tags: "лири октант межличностный доминирование дружелюбие отношения", cat: "relations", keys: ["psy_leary_octant_hist_v1"], draftKeys: ["psy_leary_octant_draft_v1"] },
        { label: "Карта зависимостей и привычек (24 фактора)", path: "psychology/addictions-habits/", tags: "зависимость зависимости аддикции привычки алкоголь никотин курение кофе чай сахар мясо соцсети игры секс порно шопинг трудоголизм", cat: "energy", keys: ["psy_addictions_hist_v1"], draftKeys: ["psy_addictions_draft_v1"] },
        { label: "Мировые часы (часовые пояса)", path: "mini-apps/world-clock/", tags: "мировые часы время часовые пояса встречи", cat: "practice" },
        { label: "Песочные часы (таймер)", path: "mini-apps/sand-clock/", tags: "песочные часы интервальный таймер фокус", cat: "practice" },
        { label: "Таймер упражнений", path: "mini-apps/exercise-timer/", tags: "таймер упражнений интервалы спорт цели", cat: "practice" },
        { label: "Возраст и стаж (калькулятор)", path: "mini-apps/age-tenure/", tags: "возраст стаж календарный калькулятор работа", cat: "practice" },
        { label: "Квадрат Пифагора", path: "mini-apps/pythagoras/", tags: "квадрат пифагора нумерология дата рождения", cat: "practice" },
        { label: "Натальная карта", path: "mini-apps/natal-chart/", tags: "натальная карта астрология планеты", cat: "practice" },
        { label: "Время и звонки · CRM", path: "mini-apps/client-desk/", tags: "время звонки crm клиенты расписание", cat: "practice" },
        { label: "Конструктор сообщений · CRM", path: "mini-apps/message-builder/", tags: "конструктор сообщений crm шаблоны возражения", cat: "practice" }
      ]
    },
    {
      id: "projective",
      title: "Проективные методики (13)",
      items: [
        { label: "Тест Сьюзен Деллингер (Психогеометрия + 15 ситуаций)", path: "psychology/susan-dellinger/", tags: "деллингер сьюзен психогеометрия фигуры квадрат треугольник круг зигзаг проективная", cat: "identity", keys: ["psy_susan_dellinger_v1"] },
        { label: "Проективный тест Роршаха (10 симметричных пятен)", path: "psychology/rorschach-inkblots/", tags: "роршах пятна проективная ассоциации детерминанты", cat: "practice", keys: ["psy_rorschach_v1"] },
        { label: "Тематический апперцептивный тест (ТАТ — 8 сцен)", path: "psychology/tat-stories/", tags: "тат сцены сюжеты мотивы проективная", cat: "practice", keys: ["psy_tat_stories_v1"] },
        { label: "Проективный тест Сонди (выбор симпатий и антипатий)", path: "psychology/szondi-portraits/", tags: "сонди портреты маски симпатии антипатии проективная", cat: "practice", keys: ["psy_szondi_v1"] },
        { label: "Метафорические ассоциативные карты (МАК — 24 карты)", path: "psychology/metaphor-cards/", tags: "мак метафорические карты расклад проективная ассоциации", cat: "practice", keys: ["psy_metaphor_cards_v1"] },
        { label: "Проективный тест «Кактус» и «Дерево Коха» (холст)", path: "psychology/cactus-tree-test/", tags: "кактус дерево коха рисунок холст проективная", cat: "practice", keys: ["psy_cactus_tree_v1"] },
        { label: "Дом, дерево, человек", path: "psychology/house-tree-person/?v=2.1", tags: "проективная рисунок дом дерево человек", cat: "practice" },
        { label: "Несуществующее животное", path: "psychology/imaginary-animal/?v=1.0", tags: "проективная рисунок животное", cat: "practice" },
        { label: "Человек под дождём", path: "psychology/person-in-rain/?v=1.0", tags: "проективная рисунок дождь стресс", cat: "practice" },
        { label: "Рисунок семьи", path: "psychology/family-drawing/?v=1.0", tags: "проективная рисунок семья отношения", cat: "practice" },
        { label: "Незаконченные предложения", path: "psychology/sentence-completion/?v=1.0", tags: "проективная предложения письменная", cat: "practice" },
        { label: "Фрустрационный тест Розенцвейга (12 сцен)", path: "psychology/rosenzweig-frustration/", tags: "розенцвейг фрустрация проективная сцены gcr", cat: "practice", keys: ["psy_rosenzweig_v1"] },
        { label: "Пиктограмма А. Р. Лурии (память и образы)", path: "psychology/luria-pictogram/", tags: "лурия пиктограмма проективная рисунок холст память", cat: "practice", keys: ["psy_luria_pictogram_v1"] }
      ]
    }
  ];

  const CATEGORY_CHIPS = [
    { id: "all", label: "Все" },
    { id: "wheels", label: "Колёса баланса" },
    { id: "energy", label: "Стресс и сон" },
    { id: "mind", label: "Мысли и решения" },
    { id: "relations", label: "Отношения и диалог" },
    { id: "identity", label: "Личность и карьера" },
    { id: "practice", label: "Проективные и тренажёры" }
  ];

  function detectBaseUrl() {
    if (typeof document === "undefined") return "./";
    const scripts = document.querySelectorAll("script[src]");
    for (let i = scripts.length - 1; i >= 0; i--) {
      const raw = scripts[i].getAttribute("src") || "";
      if (raw.indexOf("assets/psy-menu.js") !== -1) {
        try {
          const full = new URL(raw, location.href);
          return new URL("../", full).href;
        } catch (e) {}
      }
    }
    if (location.pathname.indexOf("/YUGATNEO-ACADEMY/") === 0) return location.origin + "/YUGATNEO-ACADEMY/";
    return location.pathname.indexOf("/psy-tools/") === 0 ? location.origin + "/psy-tools/" : location.origin + "/";
  }

  function hasMeaningfulValue(raw) {
    if (!raw || raw.length <= 2 || raw === "[]" || raw === "{}") return false;
    try {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed)) {
        return parsed.some(function (v) {
          return v !== null && v !== undefined && v !== "";
        });
      }
      if (parsed && typeof parsed === "object") {
        if (Array.isArray(parsed.wheels)) {
          return parsed.wheels.some(function (w) {
            return w && Array.isArray(w.rays) && w.rays.some(function (r) { return r && r.value !== null && r.value !== undefined; });
          });
        }
        if (parsed.records && typeof parsed.records === "object") {
          return Object.keys(parsed.records).length > 0;
        }
        if (parsed.entries && typeof parsed.entries === "object") {
          return Object.keys(parsed.entries).length > 0;
        }
        return Object.keys(parsed).length > 0;
      }
      return Boolean(parsed);
    } catch (e) {
      return raw.length > 2;
    }
  }

  function itemLocalStatus(item) {
    if (typeof localStorage === "undefined") return "none";
    const keys = item.keys || [];
    for (let i = 0; i < keys.length; i++) {
      try {
        if (hasMeaningfulValue(localStorage.getItem(keys[i]))) return "done";
      } catch (e) {}
    }
    const dKeys = item.draftKeys || [];
    for (let i = 0; i < dKeys.length; i++) {
      try {
        if (hasMeaningfulValue(localStorage.getItem(dKeys[i]))) return "draft";
      } catch (e) {}
    }
    return "none";
  }

  let cachedSearchEngine = null;
  function getSearchEngine() {
    if (root && root.PsySearch && typeof root.PsySearch.scoreMatch === "function") {
      return root.PsySearch;
    }
    if (cachedSearchEngine) return cachedSearchEngine;
    if (typeof require === "function") {
      try {
        cachedSearchEngine = require("./psy-search.js");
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
      return eng.scoreMatch(query, {
        title: item.label || "",
        tags: item.tags || "",
        path: item.path || ""
      });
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
    const activeCat = cat || "all";
    const out = [];
    for (let s = 0; s < MENU_SECTIONS.length; s++) {
      const sec = MENU_SECTIONS[s];
      const scored = [];
      for (let i = 0; i < sec.items.length; i++) {
        const it = sec.items[i];
        // When typing a search query, search across ALL categories so nothing gets hidden by a chip lock
        const catOk = q.length > 0 || activeCat === "all" || it.cat === activeCat || sec.id === "nav";
        if (!catOk) continue;
        const sc = q.length > 0 ? scoreItem(q, it) : 1;
        if (sc > 0) scored.push({ item: it, score: sc, idx: i });
      }
      if (scored.length) {
        if (q.length > 0) {
          scored.sort(function (a, b) { return b.score - a.score || a.idx - b.idx; });
        }
        out.push({
          id: sec.id,
          title: sec.title,
          topScore: scored[0].score,
          items: scored.map(function (x) { return x.item; })
        });
      }
    }
    if (q.length > 0) {
      out.sort(function (a, b) { return b.topScore - a.topScore; });
    }
    return out;
  }

  function normalizePath(href) {
    try {
      const u = new URL(href, location.href);
      return u.pathname.replace(/index\.html$/, "");
    } catch (e) {
      return href;
    }
  }

  function mount() {
    if (typeof document === "undefined" || document.getElementById("psyMethodMenu")) return;
    const baseHref = detectBaseUrl();
    const currentPath = normalizePath(location.href);

    const style = document.createElement("style");
    style.textContent = [
      "#psyMethodMenu{position:fixed;bottom:calc(14px + env(safe-area-inset-bottom,0px));right:14px;z-index:2147480500;font:14px/1.4 system-ui,-apple-system,Segoe UI,sans-serif;color:#eef6f1}",
      "#psyMethodMenu *{box-sizing:border-box}",
      "#psyMethodMenu .pm-toggle{display:inline-flex;align-items:center;gap:8px;min-height:46px;padding:10px 16px;background:#19422a;color:#fff;border:2px solid #83e9a5;border-radius:999px;box-shadow:0 8px 26px rgba(0,0,0,.55);font:inherit;font-weight:700;cursor:pointer}",
      "#psyMethodMenu .pm-toggle:hover{background:#215838}",
      "#psyMethodMenu .pm-toggle:focus-visible,#psyMethodMenu a:focus-visible,#psyMethodMenu button:focus-visible,#psyMethodMenu input:focus-visible{outline:3px solid #83e9a5;outline-offset:2px}",
      "#psyMethodMenu .pm-drawer{position:fixed;bottom:calc(70px + env(safe-area-inset-bottom,0px));right:14px;width:min(390px,calc(100vw - 28px));max-height:min(78vh,680px);display:flex;flex-direction:column;background:#0d1410;border:1px solid #3c6d4d;border-radius:18px;box-shadow:0 24px 70px rgba(0,0,0,.78);overflow:hidden}",
      "#psyMethodMenu .pm-drawer[hidden]{display:none!important}",
      "#psyMethodMenu .pm-head{padding:13px 14px 10px;border-bottom:1px solid #264230;background:#101b14}",
      "#psyMethodMenu .pm-head-row{display:flex;align-items:center;justify-content:space-between;gap:8px;margin-bottom:8px}",
      "#psyMethodMenu .pm-title{font-size:14.5px;font-weight:800;color:#83e9a5;letter-spacing:.03em}",
      "#psyMethodMenu .pm-close{background:#18271e;border:1px solid #31583e;color:#dcebe2;border-radius:8px;min-height:30px;padding:2px 9px;font:inherit;font-size:13px;cursor:pointer}",
      "#psyMethodMenu .pm-search-wrap{position:relative;display:flex;align-items:center}",
      "#psyMethodMenu .pm-search{width:100%;padding:8px 32px 8px 11px;border-radius:10px;border:1px solid #31583e;background:#080d0a;color:#eef6f1;font:inherit;font-size:13.5px}",
      "#psyMethodMenu .pm-clear{position:absolute;right:6px;background:#1a2d22;border:1px solid #31583e;color:#cfe7d8;border-radius:7px;width:22px;height:22px;padding:0;line-height:1;font-size:12px;cursor:pointer;display:grid;place-items:center}",
      "#psyMethodMenu .pm-clear[hidden]{display:none!important}",
      "#psyMethodMenu .pm-hint{margin-top:6px;font-size:11.5px;color:#83e9a5}",
      "#psyMethodMenu .pm-hint[hidden]{display:none!important}",
      "#psyMethodMenu .pm-empty-btn{margin-top:8px;padding:7px 11px;border-radius:9px;border:1px solid #83e9a5;background:#19422a;color:#fff;font:inherit;font-size:12.5px;font-weight:700;cursor:pointer}",
      "#psyMethodMenu .pm-chips{display:flex;gap:5px;flex-wrap:wrap;margin-top:8px}",
      "#psyMethodMenu .pm-chip{padding:4px 9px;border-radius:999px;border:1px solid #2b4a36;background:#142019;color:#a7bcc0;font:inherit;font-size:11.5px;cursor:pointer}",
      "#psyMethodMenu .pm-chip[aria-pressed=true]{background:#204b30;color:#fff;border-color:#83e9a5;font-weight:700}",
      "#psyMethodMenu .pm-body{overflow:auto;overscroll-behavior:contain;padding:8px 12px 14px;flex:1}",
      "#psyMethodMenu .pm-sec-title{margin:11px 4px 5px!important;font:700 11px/1.25 system-ui,sans-serif!important;text-transform:uppercase!important;letter-spacing:.06em!important;color:#83e9a5!important}",
      "#psyMethodMenu .pm-sec-title:first-child{margin-top:3px!important}",
      "#psyMethodMenu .pm-link{display:flex!important;align-items:center!important;justify-content:space-between!important;gap:8px!important;padding:8px 10px!important;border-radius:10px!important;text-decoration:none!important;color:#e8f3ec!important;font:13.5px/1.35 system-ui,sans-serif!important;background:transparent!important;border:0!important;margin:1px 0!important}",
      "#psyMethodMenu .pm-link:hover{background:#192d21!important;color:#fff!important}",
      "#psyMethodMenu .pm-link[aria-current=page]{background:#204b30!important;color:#fff!important;font-weight:700!important}",
      "#psyMethodMenu .pm-dot{width:8px;height:8px;border-radius:50%;flex:0 0 8px}",
      "#psyMethodMenu .pm-dot.done{background:#83e9a5}",
      "#psyMethodMenu .pm-dot.draft{background:#f5c57a}",
      "#psyMethodMenu .pm-dot.none{background:#304238}",
      "#psyMethodMenu .pm-foot{padding:8px 12px;border-top:1px solid #223b2b;background:#0b110d;font-size:11.5px;color:#93a89d;display:flex;justify-content:space-between;gap:8px;flex-wrap:wrap}",
      "@media print{#psyMethodMenu{display:none!important}}"
    ].join("\n");
    document.head.appendChild(style);

    const wrap = document.createElement("nav");
    wrap.id = "psyMethodMenu";
    wrap.setAttribute("aria-label", "Меню выбора психологической методики и колёс баланса");

    const toggle = document.createElement("button");
    toggle.type = "button";
    toggle.className = "pm-toggle";
    toggle.setAttribute("aria-expanded", "false");
    toggle.setAttribute("aria-controls", "psyMethodDrawer");
    toggle.innerHTML = '<span aria-hidden="true">☰</span><span>Меню методик</span>';

    const drawer = document.createElement("div");
    drawer.id = "psyMethodDrawer";
    drawer.className = "pm-drawer";
    drawer.hidden = true;

    const head = document.createElement("div");
    head.className = "pm-head";
    head.innerHTML =
      '<div class="pm-head-row"><span class="pm-title">Выбор методики · YUGATNEO / PSY-TOOLS</span><button type="button" class="pm-close" aria-label="Закрыть меню">✕</button></div>' +
      '<div class="pm-search-wrap"><input type="search" class="pm-search" placeholder="Поиск: IQ, Деллингер, Герчиков, Белов, Роршах, МАК, колесо..." aria-label="Поиск методики" autocomplete="off"><button type="button" class="pm-clear" aria-label="Очистить поиск" hidden>✕</button></div>' +
      '<div class="pm-hint" hidden>Поиск идёт по всем методикам (с учётом опечаток, ё/е и синонимов)</div>' +
      '<div class="pm-chips" role="group" aria-label="Фильтр по теме"></div>';

    const body = document.createElement("div");
    body.className = "pm-body";

    const foot = document.createElement("div");
    foot.className = "pm-foot";
    foot.innerHTML = '<span>● есть замеры · ◐ черновик · Alt+M</span><span id="psyMenuCount"></span>';

    drawer.appendChild(head);
    drawer.appendChild(body);
    drawer.appendChild(foot);
    wrap.appendChild(drawer);
    wrap.appendChild(toggle);
    document.body.appendChild(wrap);

    const searchInput = head.querySelector(".pm-search");
    const clearBtn = head.querySelector(".pm-clear");
    const hintEl = head.querySelector(".pm-hint");
    const chipsBox = head.querySelector(".pm-chips");
    const closeBtn = head.querySelector(".pm-close");
    const countEl = foot.querySelector("#psyMenuCount");

    let activeCat = "all";

    CATEGORY_CHIPS.forEach(function (ch) {
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "pm-chip";
      btn.textContent = ch.label;
      btn.setAttribute("aria-pressed", String(ch.id === activeCat));
      btn.addEventListener("click", function () {
        activeCat = ch.id;
        if (searchInput.value) searchInput.value = "";
        chipsBox.querySelectorAll(".pm-chip").forEach(function (b, idx) {
          b.setAttribute("aria-pressed", String(CATEGORY_CHIPS[idx].id === activeCat));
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
      let totalShown = 0;
      if (!filtered.length) {
        const emptyWrap = document.createElement("div");
        emptyWrap.style.cssText = "color:#9da9bb;font-size:13px;padding:12px 6px";
        const empty = document.createElement("p");
        empty.style.margin = "0";
        empty.textContent = "По запросу «" + qVal + "» ничего не найдено. Попробуйте другое слово или сбросьте поиск.";
        const resetB = document.createElement("button");
        resetB.type = "button";
        resetB.className = "pm-empty-btn";
        resetB.textContent = "Показать все методики";
        resetB.addEventListener("click", function () {
          searchInput.value = "";
          activeCat = "all";
          chipsBox.querySelectorAll(".pm-chip").forEach(function (b, idx) {
            b.setAttribute("aria-pressed", String(CATEGORY_CHIPS[idx].id === "all"));
          });
          renderList();
          searchInput.focus();
        });
        emptyWrap.appendChild(empty);
        emptyWrap.appendChild(resetB);
        body.appendChild(emptyWrap);
        countEl.textContent = "0 найдено";
        return;
      }
      filtered.forEach(function (sec) {
        const h = document.createElement("div");
        h.className = "pm-sec-title";
        h.textContent = sec.title;
        body.appendChild(h);
        sec.items.forEach(function (it) {
          totalShown++;
          const a = document.createElement("a");
          a.className = "pm-link";
          const targetUrl = new URL(it.path, baseHref).href;
          a.href = targetUrl;
          if (normalizePath(targetUrl) === currentPath) {
            a.setAttribute("aria-current", "page");
          }
          const span = document.createElement("span");
          span.textContent = it.label;
          a.appendChild(span);

          if (it.keys || it.draftKeys) {
            const st = itemLocalStatus(it);
            const dot = document.createElement("span");
            dot.className = "pm-dot " + st;
            dot.title = st === "done" ? "Есть локальные замеры" : (st === "draft" ? "Есть черновик" : "Ещё не пройдено (Остаток)");
            a.appendChild(dot);
          }
          body.appendChild(a);
        });
      });
      countEl.textContent = totalShown + " пунктов";
    }

    function setOpen(open) {
      drawer.hidden = !open;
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

    toggle.addEventListener("click", function () {
      setOpen(drawer.hidden);
    });
    closeBtn.addEventListener("click", function () {
      setOpen(false);
      toggle.focus();
    });
    searchInput.addEventListener("input", renderList);
    searchInput.addEventListener("keydown", function (ev) {
      if (ev.key === "Enter") {
        const firstLink = body.querySelector("a.pm-link");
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
    } else if (root.PsyShell && typeof root.PsyShell.mountShellControlsIntoMenu === "function") {
      root.PsyShell.mountShellControlsIntoMenu();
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

    document.addEventListener("pointerdown", function (ev) {
      if (!drawer.hidden && !wrap.contains(ev.target)) {
        setOpen(false);
      }
    });
    document.addEventListener("keydown", function (ev) {
      if (ev.key === "Escape" && !drawer.hidden) {
        setOpen(false);
        toggle.focus();
      } else if (ev.altKey && (ev.key === "m" || ev.key === "M" || ev.key === "ь" || ev.key === "Ь")) {
        ev.preventDefault();
        setOpen(drawer.hidden);
      }
    });

    if (typeof document !== "undefined" && document.documentElement.getAttribute("data-psy-native-timer") !== "true") {
      if (root.PsyTimer && typeof root.PsyTimer.autoMount === "function") {
        root.PsyTimer.autoMount();
      } else if (!document.getElementById("psy-timer-loader")) {
        var ts = document.createElement("script");
        ts.id = "psy-timer-loader";
        ts.src = new URL("assets/psy-timer.js?v=1", baseHref).href;
        ts.onload = function () {
          if (root.PsyTimer && typeof root.PsyTimer.autoMount === "function") {
            root.PsyTimer.autoMount();
          }
        };
        document.head.appendChild(ts);
      }
    }

    root.PsyMethodMenu = {
      open: function () { setOpen(true); },
      close: function () { setOpen(false); },
      toggle: function () { setOpen(drawer.hidden); },
      sections: MENU_SECTIONS,
      filterSections: filterSections
    };
  }

  if (typeof module !== "undefined" && module.exports) {
    module.exports = {
      MENU_SECTIONS: MENU_SECTIONS,
      CATEGORY_CHIPS: CATEGORY_CHIPS,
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
