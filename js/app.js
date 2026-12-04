// QuestDay – Main Application Logic, WebAudio SFX & Interactive UI

(function () {
  const STORAGE_KEY = 'questday_state_v4';

  // Deterministic pseudo-random generator (same date -> same Basar position & items all day long)
  function seededRandom(seedStr) {
    let h = 2166136261;
    for (let i = 0; i < seedStr.length; i++) {
      h ^= seedStr.charCodeAt(i);
      h = Math.imul(h, 16777619);
    }
    return function () {
      h += 0x6d2b79f5;
      let t = h;
      t = Math.imul(t ^ (t >>> 15), t | 1);
      t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  function escapeHtml(str) {
    return String(str == null ? '' : str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function uid(prefix) {
    return prefix + '-' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
  }

  // Synthesized Cozy Game Sound Effects (Web Audio API - zero external files required)
  const SoundFX = {
    ctx: null,
    enabled: true,
    init() {
      if (!this.ctx && (window.AudioContext || window.webkitAudioContext)) {
        const AudioCtx = window.AudioContext || window.webkitAudioContext;
        this.ctx = new AudioCtx();
      }
    },
    playTone(freq, type, duration, delay = 0, vol = 0.12) {
      if (!this.enabled) return;
      try {
        this.init();
        if (!this.ctx) return;
        if (this.ctx.state === 'suspended') this.ctx.resume();
        const osc = this.ctx.createOscillator();
        const gain = this.ctx.createGain();
        osc.type = type;
        osc.frequency.setValueAtTime(freq, this.ctx.currentTime + delay);
        gain.gain.setValueAtTime(vol, this.ctx.currentTime + delay);
        gain.gain.exponentialRampToValueAtTime(
          0.001,
          this.ctx.currentTime + delay + duration
        );
        osc.connect(gain);
        gain.connect(this.ctx.destination);
        osc.start(this.ctx.currentTime + delay);
        osc.stop(this.ctx.currentTime + delay + duration);
      } catch (e) {}
    },
    coin() {
      // Classic Mario-inspired B5 -> E6 chime
      this.playTone(987.77, 'sine', 0.09, 0, 0.14);
      this.playTone(1318.51, 'sine', 0.28, 0.08, 0.14);
    },
    bossHit() {
      this.playTone(220, 'triangle', 0.12, 0, 0.18);
      this.playTone(440, 'sine', 0.18, 0.08, 0.15);
      this.playTone(659.25, 'sine', 0.25, 0.16, 0.15);
    },
    bossDefeat() {
      [523.25, 659.25, 783.99, 1046.5].forEach((f, i) => {
        this.playTone(f, 'triangle', 0.22, i * 0.09, 0.16);
      });
    },
    campfire() {
      this.playTone(392.0, 'sine', 0.25, 0, 0.1);
      this.playTone(493.88, 'sine', 0.35, 0.12, 0.1);
    }
  };

  function createStarterState() {
    const todayStr = window.QuestScheduler.toDateStr(new Date());

    return {
      todayStr,
      selectedDayIndex: 0,
      activeTab: 'overworld', // 'overworld' | 'calendar' | 'add' | 'projects' | 'settings'
      ambitionMode: 'medium', // 'relaxed' | 'medium' | 'ambitious'
      chronotype: 'balanced', // 'lark' | 'balanced' | 'owl'
      capacityMultiplier: 1.0,
      categoryMultipliers: {
        work: 1.0,
        home: 1.0,
        finance: 1.0,
        health: 1.0,
        social: 1.0,
        project: 1.0
      },
      coins: 0,
      xp: 0,
      level: 1,
      streak: 0,
      soundEnabled: true,
      gcalConnected: false,
      gcalAccount: '',
      shieldedDays: {},
      dailyChallengeState: {
        dateStr: todayStr,
        challengeIndex: 0,
        completed: false,
        rerollsLeft: 1
      },
      feedbackHistory: [],
      events: [],
      tasks: [],
      projects: [],
      bonusLog: [],
      bonusWorldIndex: 0,
      archivedWorlds: [],
      worldView: 'day', // 'day' | 'bonus'
      rewards: window.QUESTDAY_DATA.defaultRewards.map((r) => ({ ...r })),
      inventory: {}, // itemId -> count (Power-ups & Belohnungs-Gutscheine)
      shopState: { dateStr: todayStr, purchases: {} },
      breakBoosts: {},
      coinStarActive: 0
    };
  }

  function createDemoState() {
    const todayStr = window.QuestScheduler.toDateStr(new Date());
    const d1 = window.QuestScheduler.addDays(todayStr, 1);
    const d2 = window.QuestScheduler.addDays(todayStr, 2);
    const d3 = window.QuestScheduler.addDays(todayStr, 3);
    const d4 = window.QuestScheduler.addDays(todayStr, 4);
    const d5 = window.QuestScheduler.addDays(todayStr, 5);
    const d14 = window.QuestScheduler.addDays(todayStr, 14);
    const d19 = window.QuestScheduler.addDays(todayStr, 19);
    const d42 = window.QuestScheduler.addDays(todayStr, 42);

    return {
      ...createStarterState(),
      coins: 140,
      xp: 320,
      level: 4,
      streak: 5,
      gcalConnected: true,
      gcalAccount: 'mein.kalender@gmail.com',
      events: [
        {
          id: 'ev-1',
          title: 'Team-Sync / Vorlesung',
          date: todayStr,
          startTime: '10:00',
          endTime: '11:00',
          source: 'gcal',
          category: 'work'
        },
        {
          id: 'ev-2',
          title: 'Zahnarzt-Kontrolle',
          date: d1,
          startTime: '14:00',
          endTime: '15:00',
          source: 'gcal',
          category: 'health'
        },
        {
          id: 'ev-3',
          title: 'Sport / Training',
          date: d2,
          startTime: '17:30',
          endTime: '18:45',
          source: 'gcal',
          category: 'health'
        }
      ],
      tasks: [
        {
          id: 't-1',
          title: 'Kurzer Tages-Check & Mails sichten',
          category: 'work',
          importance: 'normal',
          timeAvailability: 'tight',
          deadline: todayStr,
          durationMinutes: 20,
          completed: true,
          completedDate: todayStr,
          scheduledStart: '08:30',
          scheduledEnd: '08:50'
        },
        {
          id: 't-2',
          title: 'Lernblock: Neues Kapitel & Übungsaufgaben',
          category: 'study',
          importance: 'critical',
          timeAvailability: 'tight',
          deadline: todayStr,
          durationMinutes: 90,
          hpTotal: 90,
          hpRemaining: 60,
          completed: false
        },
        {
          id: 't-3',
          title: 'Wocheneinkauf & Küche klarschiff machen',
          category: 'home',
          importance: 'normal',
          timeAvailability: 'flexible',
          deadline: todayStr,
          durationMinutes: 40,
          completed: false
        },
        {
          id: 't-4',
          title: 'Präsentation für Freitag vorbereiten',
          category: 'work',
          importance: 'critical',
          timeAvailability: 'tight',
          deadline: d2,
          durationMinutes: 90,
          hpTotal: 90,
          hpRemaining: 90,
          completed: false
        },
        {
          id: 't-5',
          title: 'Wohnung saugen & Wäsche waschen',
          category: 'home',
          importance: 'normal',
          timeAvailability: 'flexible',
          deadline: d3,
          durationMinutes: 40,
          completed: false
        },
        {
          id: 't-6',
          title: 'Geschenk für Geburtstagsfeier besorgen',
          category: 'social',
          importance: 'high',
          timeAvailability: 'flexible',
          deadline: d4,
          durationMinutes: 35,
          completed: false
        }
      ],
      projects: [
        {
          id: 'proj-ba',
          kind: 'big',
          title: 'Bachelorarbeit – Kapitel 1 bis 3',
          deadline: d42,
          sessionMinutes: 60,
          sessionsPerWeek: 3,
          completed: false,
          createdAt: lastWeek(-12),
          milestones: [
            { id: 'ms-ba-1', title: 'Literaturrecherche', deadline: d5, totalSessions: 4, completedSessions: 3 },
            { id: 'ms-ba-2', title: 'Gliederung & Methodik', deadline: d19, totalSessions: 5, completedSessions: 0 },
            { id: 'ms-ba-3', title: 'Rohfassung Kapitel 3', deadline: d42, totalSessions: 7, completedSessions: 0 }
          ]
        },
        {
          id: 'proj-balkon',
          kind: 'medium',
          title: 'Balkon-Makeover',
          deadline: d14,
          sessionMinutes: 30,
          sessionsPerWeek: 2,
          completed: false,
          createdAt: lastWeek(-3),
          milestones: [
            { id: 'ms-balkon', title: 'Balkon-Makeover', deadline: d14, totalSessions: 4, completedSessions: 1 }
          ]
        }
      ],
      bonusLog: [
        seedSession('proj-ba', 'ms-ba-1', 'Bachelorarbeit – Kapitel 1 bis 3', 'Literaturrecherche', 1, 4, lastWeek(-5)),
        seedSession('proj-ba', 'ms-ba-1', 'Bachelorarbeit – Kapitel 1 bis 3', 'Literaturrecherche', 2, 4, lastWeek(-5)),
        seedSession('proj-balkon', 'ms-balkon', 'Balkon-Makeover', 'Balkon-Makeover', 1, 4, lastWeek(-3)),
        seedSession('proj-ba', 'ms-ba-1', 'Bachelorarbeit – Kapitel 1 bis 3', 'Literaturrecherche', 3, 4, lastWeek(-2))
      ]
    };
  }

  // Sessions in the starter log are dated in the previous calendar week, so this week's quota stays open
  function lastWeek(offsetDays) {
    const mondayThisWeek = window.QuestScheduler.weekKey(
      window.QuestScheduler.toDateStr(new Date())
    );
    return window.QuestScheduler.addDays(mondayThisWeek, offsetDays);
  }

  function seedSession(projectId, milestoneId, projectTitle, milestoneTitle, num, total, date) {
    return {
      id: uid('log'),
      type: 'session',
      projectId,
      milestoneId,
      projectTitle,
      milestoneTitle,
      label: `${milestoneTitle} (Session ${num}/${total})`,
      date,
      weekKey: window.QuestScheduler.weekKey(date),
      startTime: '09:00',
      endTime: '10:00',
      minutes: 60,
      worldIndex: 0
    };
  }

  // Clean custom SVG UI Icons (1.8px crisp stroke, replaces noisy standard emojis in chrome & nav)
  const UI_ICONS = {
    map: (cls = 'w-4 h-4') =>
      `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" class="${cls}"><polygon points="3 6 9 3 15 6 21 3 21 18 15 21 9 18 3 21"/><line x1="9" y1="3" x2="9" y2="18"/><line x1="15" y1="6" x2="15" y2="21"/></svg>`,
    triforce: (cls = 'w-4 h-4') =>
      `<svg viewBox="0 0 24 24" fill="currentColor" class="${cls}"><polygon points="12,3 16.5,11 7.5,11"/><polygon points="7.5,11 12,19 3,19"/><polygon points="16.5,11 21,19 12,19"/></svg>`,
    systemAlert: (cls = 'w-4 h-4') =>
      `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" class="${cls}"><circle cx="12" cy="12" r="9"/><line x1="12" y1="7.5" x2="12" y2="13"/><circle cx="12" cy="16.5" r="0.8" fill="currentColor"/></svg>`,
    portal: (cls = 'w-4 h-4') =>
      `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" class="${cls}"><path d="M12 3a9 9 0 1 0 9 9"/><path d="M12 7a5 5 0 1 0 5 5"/><circle cx="12" cy="12" r="1.5" fill="currentColor"/></svg>`,
    calendar: (cls = 'w-4 h-4') =>
      `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" class="${cls}"><rect x="3" y="4" width="18" height="17" rx="3"/><line x1="8" y1="2.5" x2="8" y2="6"/><line x1="16" y1="2.5" x2="16" y2="6"/><line x1="3" y1="9.5" x2="21" y2="9.5"/><path d="M8 14h.01M12 14h.01M16 14h.01M8 17.5h.01M12 17.5h.01"/></svg>`,
    plus: (cls = 'w-4 h-4') =>
      `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round" class="${cls}"><circle cx="12" cy="12" r="9"/><line x1="12" y1="8" x2="12" y2="16"/><line x1="8" y1="12" x2="16" y2="12"/></svg>`,
    projects: (cls = 'w-4 h-4') =>
      `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" class="${cls}"><polygon points="12 2 2 7 12 12 22 7 12 2"/><polyline points="2 12 12 17 22 12"/><polyline points="2 17 12 22 22 17"/></svg>`,
    settings: (cls = 'w-4 h-4') =>
      `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" class="${cls}"><line x1="4" y1="21" x2="4" y2="14"/><line x1="4" y1="10" x2="4" y2="3"/><line x1="12" y1="21" x2="12" y2="12"/><line x1="12" y1="8" x2="12" y2="3"/><line x1="20" y1="21" x2="20" y2="16"/><line x1="20" y1="12" x2="20" y2="3"/><line x1="1" y1="14" x2="7" y2="14"/><line x1="9" y1="8" x2="15" y2="8"/><line x1="17" y1="16" x2="23" y2="16"/></svg>`,
    backpack: (cls = 'w-[18px] h-[18px]') =>
      `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" class="${cls}"><path d="M5 10a5 5 0 0 1 5-5h4a5 5 0 0 1 5 5v9a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2v-9Z"/><path d="M9 5V4a3 3 0 0 1 6 0v1"/><rect x="8" y="13" width="8" height="5" rx="1.5"/><line x1="8" y1="10" x2="16" y2="10"/></svg>`,
    gift: (cls = 'w-[18px] h-[18px]') =>
      `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" class="${cls}"><rect x="3" y="8" width="18" height="4" rx="1"/><path d="M12 8v13"/><path d="M19 12v7a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2v-7"/><path d="M7.5 8a2.5 2.5 0 0 1 0-5C10 3 12 8 12 8s2-5 4.5-5a2.5 2.5 0 0 1 0 5"/></svg>`,
    shop: (cls = 'w-4 h-4') =>
      `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" class="${cls}"><path d="M6 2 3 6v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2V6l-3-4Z"/><line x1="3" y1="6" x2="21" y2="6"/><path d="M16 10a4 4 0 0 1-8 0"/></svg>`,
    check: (cls = 'w-3.5 h-3.5') =>
      `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round" class="${cls}"><polyline points="20 6 9 17 4 12"/></svg>`,
    chevron: (cls = 'w-4 h-4') =>
      `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" class="${cls}"><polyline points="6 9 12 15 18 9"/></svg>`
  };

  function getActiveThemeId() {
    const t = state && state.theme;
    return t === 'zelda' || t === 'solo' ? t : 'paper';
  }

  function getActiveThemeMeta() {
    const id = getActiveThemeId();
    return (
      (window.QUESTDAY_DATA.themes && window.QUESTDAY_DATA.themes[id]) || {
        id: 'paper',
        name: 'Paper Mario Craft',
        metaColor: '#f6f1e6',
        shopName: 'Toads Basar',
        bonusName: 'Bonuswelt',
        dayViewName: 'Overworld',
        backpackName: 'Rucksack'
      }
    );
  }

  function getHunterRank(level) {
    const lvl = level || 1;
    if (lvl >= 15) return 'S-RANK';
    if (lvl >= 10) return 'A-RANK';
    if (lvl >= 7) return 'B-RANK';
    if (lvl >= 5) return 'C-RANK';
    if (lvl >= 3) return 'D-RANK';
    return 'E-RANK';
  }

  function applyThemeToDom() {
    const id = getActiveThemeId();
    const meta = getActiveThemeMeta();
    document.documentElement.setAttribute('data-theme', id);
    if (document.body) document.body.setAttribute('data-theme', id);
    const metaTag = document.getElementById('meta-theme-color');
    if (metaTag && meta.metaColor) metaTag.setAttribute('content', meta.metaColor);
  }

  // Fill in fields that older saves may not have yet
  function ensureStateShape(s) {
    s.theme = s.theme === 'zelda' || s.theme === 'solo' ? s.theme : 'paper';
    s.projects = (s.projects || []).filter((p) => Array.isArray(p.milestones));
    s.bonusLog = s.bonusLog || [];
    s.bonusWorldIndex = s.bonusWorldIndex || 0;
    s.archivedWorlds = s.archivedWorlds || [];
    s.worldView = s.worldView || 'day';
    s.rewards = s.rewards || window.QUESTDAY_DATA.defaultRewards.map((r) => ({ ...r }));
    s.inventory = s.inventory || {};
    s.breakBoosts = s.breakBoosts || {};
    s.completedCampfires = s.completedCampfires || {};
    s.lastActiveDate = s.lastActiveDate || null;
    s.lastEventDate = s.lastEventDate || null;
    s.coinStarActive = s.coinStarActive || 0;
    if (!s.shopState || s.shopState.dateStr !== s.todayStr) {
      s.shopState = { dateStr: s.todayStr, purchases: {} };
    }
    return s;
  }

  let state = loadState();
  let currentSchedule = null;
  let selectedModalNode = null;
  let activeTimerInterval = null;
  let activeTimerSeconds = 0;

  // Ephemeral UI state that survives re-renders without resetting accordions or focus
  const uiState = {
    manageTasksOpen: false,
    manageEventsOpen: false,
    calendarView: 'day', // 'day' | 'week'
    shouldFocusCurrentNode: true
  };

  function loadState() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        const todayStr = window.QuestScheduler.toDateStr(new Date());
        parsed.todayStr = todayStr;
        if (!parsed.dailyChallengeState || parsed.dailyChallengeState.dateStr !== todayStr) {
          parsed.dailyChallengeState = {
            dateStr: todayStr,
            challengeIndex: Math.floor(
              Math.random() * window.QUESTDAY_DATA.dailyChallenges.length
            ),
            completed: false
          };
        }
        return ensureStateShape(parsed);
      }
    } catch (e) {}
    return ensureStateShape(createStarterState());
  }

  function saveState() {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch (e) {}
  }

  function awardRewards(coinsDelta, xpDelta, reasonText) {
    // Münz-Stern (Power-up): doubles the next coin reward
    if (state.coinStarActive > 0 && coinsDelta > 0) {
      coinsDelta *= 2;
      state.coinStarActive -= 1;
      reasonText += ' (⭐ Münz-Stern x2!)';
    }
    state.coins = Math.max(0, (state.coins || 0) + coinsDelta);
    state.xp = Math.max(0, (state.xp || 0) + xpDelta);
    if ((coinsDelta > 0 || xpDelta > 0) && state.lastActiveDate !== state.todayStr) {
      state.streak = (state.streak || 0) + 1;
      state.lastActiveDate = state.todayStr;
    }
    const newLevel = Math.floor(state.xp / 100) + 1;
    const leveledUp = newLevel > state.level;
    state.level = newLevel;
    saveState();
    showToast(
      leveledUp
        ? `🎉 LEVEL UP (Stufe ${state.level})! +${coinsDelta} 🪙 • ${reasonText}`
        : `+${coinsDelta} 🪙  +${xpDelta} XP • ${reasonText}`
    );
  }

  function showToast(msg) {
    const container = document.getElementById('toast-container');
    if (!container) return;
    const el = document.createElement('div');
    el.className =
      'bg-slate-900/95 text-white text-xs font-bold px-3.5 py-2.5 rounded-2xl shadow-lg border border-emerald-400/40 flex items-center gap-2 transition-all duration-300 transform translate-y-0';
    el.innerHTML = `<span>✨</span><span>${msg}</span>`;
    container.appendChild(el);
    setTimeout(() => {
      el.style.opacity = '0';
      el.style.transform = 'translateY(-10px)';
      setTimeout(() => el.remove(), 300);
    }, 2800);
  }

  function formatGermanDate(dateStr, index) {
    const [y, m, d] = dateStr.split('-').map(Number);
    const dt = new Date(y, m - 1, d);
    const weekdays = ['So', 'Mo', 'Di', 'Mi', 'Do', 'Fr', 'Sa'];
    const fullWeekdays = [
      'Sonntag',
      'Montag',
      'Dienstag',
      'Mittwoch',
      'Donnerstag',
      'Freitag',
      'Samstag'
    ];
    return {
      shortDay: weekdays[dt.getDay()],
      fullDay: index === 0 ? 'Heute (' + fullWeekdays[dt.getDay()] + ')' : fullWeekdays[dt.getDay()],
      dayMonth: `${d < 10 ? '0' + d : d}.${m < 10 ? '0' + m : m}.`,
      worldName: `Welt ${index + 1}`
    };
  }

  // Main Render Function
  function render() {
    applyThemeToDom();
    SoundFX.enabled = state.soundEnabled !== false;
    currentSchedule = window.QuestScheduler.buildWeeklySchedule(state);

    const mainEl = document.getElementById('main-viewport');
    const prevScrollTop = mainEl ? mainEl.scrollTop : 0;
    const preserveScroll = state.activeTab !== 'overworld';

    renderTopHUD();
    renderMainViewport();
    renderBottomNav();
    renderActiveModal();

    if (preserveScroll && mainEl) {
      mainEl.scrollTop = prevScrollTop;
    } else if (
      state.activeTab === 'overworld' &&
      getActiveThemeId() !== 'solo' &&
      uiState.shouldFocusCurrentNode &&
      !selectedModalNode
    ) {
      uiState.shouldFocusCurrentNode = false;
      requestAnimationFrame(() => {
        const activeNodeEl = document.getElementById('overworld-current-node');
        if (activeNodeEl && typeof activeNodeEl.scrollIntoView === 'function') {
          activeNodeEl.scrollIntoView({ behavior: 'smooth', block: 'center' });
        }
      });
    }
  }

  function renderTopHUD() {
    const hud = document.getElementById('top-hud');
    if (!hud) return;

    const themeId = getActiveThemeId();
    const themeMeta = getActiveThemeMeta();
    const xpInLevel = state.xp % 100;
    const ambition = window.QUESTDAY_DATA.ambitionModes[state.ambitionMode];
    const overflowCount = currentSchedule.overflowTasks.length;
    const chState = state.dailyChallengeState || { challengeIndex: 0, completed: false };
    const invCount = inventoryCount();

    const dayIcon =
      themeId === 'zelda'
        ? UI_ICONS.triforce('w-3.5 h-3.5')
        : themeId === 'solo'
        ? UI_ICONS.systemAlert('w-3.5 h-3.5')
        : UI_ICONS.map('w-3.5 h-3.5');

    const daySelectorHtml = `
      <!-- 7-Day World Selector -->
      <div class="flex gap-1.5 overflow-x-auto pb-0.5 no-scrollbar">
        ${currentSchedule.weekDays
          .map((d, idx) => {
            const info = formatGermanDate(d.dateStr, idx);
            const active = idx === state.selectedDayIndex;
            const taskNodes = d.nodes.filter(
              (n) => n.type === 'task' || n.type === 'hard' || n.type === 'boss'
            );
            const doneCount = taskNodes.filter((n) => n.completed).length;
            const allDone = taskNodes.length > 0 && doneCount === taskNodes.length;
            const hasPortal = d.nodes.some((n) => n.type === 'project');

            const dotHtml = d.isShielded
              ? `<span class="text-[10px]">🛡️</span>`
              : `<span class="w-1.5 h-1.5 rounded-full ${
                  allDone
                    ? 'bg-sky-400'
                    : taskNodes.length > 0
                    ? themeId === 'zelda'
                      ? 'bg-amber-400'
                      : themeId === 'solo'
                      ? 'bg-cyan-400'
                      : 'bg-rose-400'
                    : 'bg-current opacity-30'
                }"></span>`;

            return `
              <button onclick="window.QuestApp.selectDay(${idx})" class="qd-day-pill ${
              active ? 'is-active font-extrabold' : 'font-semibold'
            }">
                <span class="text-[10.5px] opacity-80 leading-tight">${idx === 0 ? 'Heute' : info.shortDay}</span>
                <span class="text-[11px] font-bold flex items-center gap-1 mt-0.5 font-mono leading-tight">
                  ${dotHtml}${doneCount}/${taskNodes.length}${hasPortal ? '<span class="text-purple-400 text-[9px]">◆</span>' : ''}
                </span>
              </button>
            `;
          })
          .join('')}
      </div>
    `;

    // Minimal, uncluttered Overworld HUD: ONLY Day/Bonusworld switch + Top-right Backpack & Gift icons + Day switch!
    if (state.activeTab === 'overworld') {
      hud.innerHTML = `
        <div class="flex items-center justify-between gap-2 mb-2">
          <!-- Tages-Overworld / Bonuswelt Switch -->
          <div class="flex-1 qd-segment">
            <button onclick="window.QuestApp.setWorldView('day')" class="qd-seg-btn ${
              state.worldView !== 'bonus' ? 'is-active' : ''
            }">
              ${dayIcon}
              <span>${themeMeta.dayViewName}</span>
            </button>
            <button onclick="window.QuestApp.setWorldView('bonus')" class="qd-seg-btn ${
              state.worldView === 'bonus' ? 'is-active-bonus' : ''
            }">
              ${UI_ICONS.portal('w-3.5 h-3.5')}
              <span>${themeMeta.bonusName}</span>
            </button>
          </div>

          <!-- Top-Right Compact Icons: Rucksack & Geschenk (Tages-Challenge) -->
          <div class="flex items-center gap-1.5 flex-shrink-0">
            <button onclick="window.QuestApp.openBackpack()" class="qd-icon-btn" title="${themeMeta.backpackName}">
              ${UI_ICONS.backpack()}
              ${
                invCount > 0
                  ? `<span class="absolute -top-1.5 -right-1.5 min-w-[17px] h-[17px] px-1 rounded-full bg-rose-500 text-white text-[10px] font-extrabold flex items-center justify-center shadow">${invCount}</span>`
                  : ''
              }
            </button>
            <button onclick="window.QuestApp.openChallengeModal()" class="qd-icon-btn ${
              !chState.completed ? 'is-highlight' : ''
            }" title="Tages-Geschenk (Challenge)">
              ${UI_ICONS.gift()}
              ${
                chState.completed
                  ? `<span class="absolute -top-1 -right-1 w-4 h-4 rounded-full bg-emerald-500 text-white flex items-center justify-center shadow">${UI_ICONS.check('w-2.5 h-2.5')}</span>`
                  : `<span class="absolute -top-0.5 -right-0.5 w-2.5 h-2.5 rounded-full ${
                      themeId === 'solo' ? 'bg-cyan-300 shadow-[0_0_8px_#00e5ff]' : 'bg-amber-400'
                    } ring-2 ring-black/20"></span>`
              }
            </button>
          </div>
        </div>

        ${
          overflowCount > 0
            ? `
          <button onclick="window.QuestApp.openOverflowModal()" class="w-full mb-1.5 px-2.5 py-1.5 rounded-xl bg-rose-50 border border-rose-300 text-rose-900 flex items-center justify-between text-[11px] font-bold transition-colors">
            <span>⚠️ ${overflowCount} Aufgabe(n) passen nicht in diese Woche</span>
            <span class="underline text-rose-700">Aussortieren →</span>
          </button>
        `
            : ''
        }

        ${daySelectorHtml}
      `;
      return;
    }

    // Standard HUD for Kalender, Eintragen, Projekte & Einstellungen tabs
    const badgeStyle =
      themeId === 'solo'
        ? 'bg-cyan-500/20 border border-cyan-400/70 text-cyan-200 font-display text-[11px] shadow-[0_0_12px_rgba(0,216,255,0.25)]'
        : themeId === 'zelda'
        ? 'bg-amber-400/20 border border-amber-400/65 text-amber-200 font-display text-xs'
        : 'bg-emerald-600 border border-emerald-700 text-white shadow-sm text-xs';

    const barFill =
      themeId === 'solo'
        ? 'from-cyan-400 to-indigo-400'
        : themeId === 'zelda'
        ? 'from-amber-400 to-sky-400'
        : 'from-emerald-500 to-teal-500';

    const brandTitle =
      themeId === 'solo'
        ? getHunterRank(state.level)
        : themeId === 'zelda'
        ? 'Hyrule Slate'
        : 'QuestDay';

    hud.innerHTML = `
      <div class="flex items-center justify-between gap-1.5 ${state.activeTab === 'calendar' || overflowCount > 0 ? 'mb-2' : ''}">
        <div class="flex items-center gap-2 min-w-0">
          <div class="w-9 h-9 rounded-xl ${badgeStyle} flex items-center justify-center font-extrabold flex-shrink-0">
            L${state.level}
          </div>
          <div class="min-w-0">
            <div class="flex items-center gap-1.5">
              <span class="font-display font-bold text-xs tracking-tight whitespace-nowrap" style="color: var(--text-primary);">${brandTitle}</span>
              <button onclick="window.QuestApp.cycleAmbition()" class="px-1.5 py-0.5 rounded-full text-[10px] font-bold whitespace-nowrap transition-colors" style="background: var(--accent-soft); color: var(--accent-text); border: 1px solid var(--surface-border);" title="Wochen-Ambition wechseln">
                ${ambition.emoji} ${ambition.name}
              </button>
            </div>
            <div class="w-24 h-1.5 rounded-full overflow-hidden mt-1" style="background: var(--surface-soft); border: 1px solid var(--surface-border);">
              <div class="h-full bg-gradient-to-r ${barFill} rounded-full transition-all duration-300" style="width: ${xpInLevel}%"></div>
            </div>
          </div>
        </div>

        <div class="flex items-center gap-1.5">
          <div class="px-2 py-1 rounded-lg font-mono font-bold text-[11px] flex items-center gap-1" style="background: var(--surface-soft); border: 1px solid var(--surface-border); color: var(--text-primary);">
            <span>🔥</span><span>${state.streak}</span>
          </div>
          <div class="px-2 py-1 rounded-lg font-mono font-bold text-[11px] flex items-center gap-1" style="background: var(--surface-soft); border: 1px solid var(--surface-border); color: var(--text-primary);">
            <span>🪙</span><span>${state.coins}</span>
          </div>
          <button onclick="window.QuestApp.openBackpack()" class="qd-icon-btn !w-8 !h-8" title="${themeMeta.backpackName}">
            ${UI_ICONS.backpack('w-4 h-4')}
            ${
              invCount > 0
                ? `<span class="absolute -top-1.5 -right-1.5 min-w-[16px] h-[16px] px-1 rounded-full bg-rose-500 text-white text-[9px] font-extrabold flex items-center justify-center">${invCount}</span>`
                : ''
            }
          </button>
        </div>
      </div>

      ${
        overflowCount > 0
          ? `
        <button onclick="window.QuestApp.openOverflowModal()" class="w-full ${state.activeTab === 'calendar' ? 'mb-2' : ''} px-3 py-1.5 rounded-xl bg-rose-50 border border-rose-300 text-rose-900 flex items-center justify-between text-xs font-bold transition-colors">
          <span>⚠️ ${overflowCount} Aufgabe(n) passen nicht in diese Woche!</span>
          <span class="underline text-rose-700">Aussortieren →</span>
        </button>
      `
          : ''
      }

      ${state.activeTab === 'calendar' ? daySelectorHtml : ''}
    `;
  }

  function renderMainViewport() {
    const main = document.getElementById('main-viewport');
    if (!main) return;

    if (state.activeTab === 'overworld') {
      main.innerHTML = renderOverworldTab();
    } else if (state.activeTab === 'calendar') {
      main.innerHTML = renderCalendarTab();
    } else if (state.activeTab === 'add') {
      main.innerHTML = renderAddTab();
    } else if (state.activeTab === 'projects') {
      main.innerHTML = renderProjectsTab();
    } else if (state.activeTab === 'settings') {
      main.innerHTML = renderSettingsTab();
    }
  }

  // 7 Distinct Paper Mario Craft World Biomes (One for each day of the week)
  const WORLD_BIOMES = [
    {
      id: 'meadow',
      name: 'Pilz-Wiesen',
      sub: 'Port Prisma Dorf & Flussbrücke',
      icon: '🍄',
      photoBg: './assets/paper-meadow.jpg',
      hasPhotoRiver: true,
      bannerGrad: 'from-emerald-600 via-teal-600 to-sky-600',
      paperCanvasBg: 'linear-gradient(180deg, #a7d8a8 0%, #c8e6a3 32%, #a3d99c 68%, #8bcf8a 100%)',
      zonePatchA: '#993e3e',
      zonePatchB: '#7ab874',
      hillBack: '#65b368',
      hillFront: '#3c994a',
      hillSpot: '#a8e6a1',
      waterColor: '#5fa8d3',
      roadBorder: '#64748b',
      roadFill: '#e2e8f0',
      roadShine: '#ffffff',
      roadDoneBorder: '#065f46',
      roadDoneFill: '#6ee7b7',
      decoLeft: '🍄',
      decoRight: '🌻',
      treeIcon: '🌲'
    },
    {
      id: 'beach',
      name: 'Yoshi-Lagune',
      sub: 'Türkise Bucht & Sonnen-Inseln',
      icon: '🏝️',
      bannerGrad: 'from-cyan-600 via-sky-600 to-blue-600',
      paperCanvasBg: 'linear-gradient(180deg, #93d5e6 0%, #e7d7b1 28%, #9be0d6 65%, #e3cfa0 100%)',
      zonePatchA: '#3b82b6',
      zonePatchB: '#ebd6a7',
      hillBack: '#2ca9a0',
      hillFront: '#1f8a85',
      hillSpot: '#99f6e4',
      waterColor: '#38bdf8',
      roadBorder: '#92400e',
      roadFill: '#fef3c7',
      roadShine: '#ffffff',
      roadDoneBorder: '#0f766e',
      roadDoneFill: '#5eead4',
      decoLeft: '🐚',
      decoRight: '🏖️',
      treeIcon: '🌴'
    },
    {
      id: 'forest',
      name: 'Flüster-Wald',
      sub: 'Tannen-Diorama & Waldhütten',
      icon: '🌲',
      photoBg: './assets/paper-forest.jpg',
      hasPhotoRiver: false,
      bannerGrad: 'from-teal-700 via-emerald-700 to-green-700',
      paperCanvasBg: 'linear-gradient(180deg, #82b591 0%, #6da37f 35%, #5c916d 70%, #4b7d5b 100%)',
      zonePatchA: '#3d694b',
      zonePatchB: '#95bfa1',
      hillBack: '#39734f',
      hillFront: '#285c3d',
      hillSpot: '#6bb886',
      waterColor: '#4895b5',
      roadBorder: '#78350f',
      roadFill: '#f3e1b8',
      roadShine: '#fffbeb',
      roadDoneBorder: '#065f46',
      roadDoneFill: '#6ee7b7',
      decoLeft: '🍄',
      decoRight: '🪵',
      treeIcon: '🌲'
    },
    {
      id: 'desert',
      name: 'Gold-Dünen',
      sub: 'Papp-Canyon & Wüsten-Lokomotive',
      icon: '🏜️',
      bannerGrad: 'from-amber-600 via-orange-600 to-yellow-600',
      paperCanvasBg: 'linear-gradient(180deg, #e7c99b 0%, #dfb881 35%, #d6a96e 70%, #cca064 100%)',
      zonePatchA: '#b87642',
      zonePatchB: '#edd7b4',
      hillBack: '#c98849',
      hillFront: '#a66832',
      hillSpot: '#f3d4a0',
      waterColor: '#56a3a6',
      roadBorder: '#78350f',
      roadFill: '#f8ebd2',
      roadShine: '#ffffff',
      roadDoneBorder: '#b45309',
      roadDoneFill: '#fde047',
      decoLeft: '🌵',
      decoRight: '🚂',
      treeIcon: '🏜️'
    },
    {
      id: 'clouds',
      name: 'Wolken-Gipfel',
      sub: 'Schwebende Papier-Inseln & Origami',
      icon: '☁️',
      bannerGrad: 'from-sky-500 via-indigo-500 to-purple-600',
      paperCanvasBg: 'linear-gradient(180deg, #b8cef2 0%, #dbeafe 35%, #c7d9f7 70%, #e0ebff 100%)',
      zonePatchA: '#9bb5e6',
      zonePatchB: '#f8fafc',
      hillBack: '#94a3e6',
      hillFront: '#7283d4',
      hillSpot: '#e0e7ff',
      waterColor: '#7dd3fc',
      roadBorder: '#4f46e5',
      roadFill: '#eef2ff',
      roadShine: '#ffffff',
      roadDoneBorder: '#0284c7',
      roadDoneFill: '#7dd3fc',
      decoLeft: '🎈',
      decoRight: '🌈',
      treeIcon: '☁️'
    },
    {
      id: 'sakura',
      name: 'Kirschblüten-Tal',
      sub: 'Papier-Pagode & Rote Bogenbrücke',
      icon: '🌸',
      bannerGrad: 'from-pink-500 via-rose-500 to-fuchsia-600',
      paperCanvasBg: 'linear-gradient(180deg, #f3d5df 0%, #d4e4c7 35%, #f5dde6 70%, #cbe0bd 100%)',
      zonePatchA: '#d97a99',
      zonePatchB: '#b8d1a7',
      hillBack: '#e387a6',
      hillFront: '#c96285',
      hillSpot: '#fce7f3',
      waterColor: '#67b7cf',
      roadBorder: '#9d174d',
      roadFill: '#fdf2f8',
      roadShine: '#ffffff',
      roadDoneBorder: '#be185d',
      roadDoneFill: '#fbcfe8',
      decoLeft: '🌸',
      decoRight: '🏮',
      treeIcon: '🌸'
    },
    {
      id: 'galaxy',
      name: 'Sternen-Festung',
      sub: 'Astral-Karton & Kristall-Türme',
      icon: '🌌',
      bannerGrad: 'from-indigo-800 via-purple-800 to-fuchsia-800',
      paperCanvasBg: 'linear-gradient(180deg, #3b3570 0%, #4b418c 35%, #5b3f91 70%, #3d336e 100%)',
      zonePatchA: '#2a2452',
      zonePatchB: '#6e52a8',
      hillBack: '#5e439c',
      hillFront: '#46307a',
      hillSpot: '#a78bfa',
      waterColor: '#7c3aed',
      roadBorder: '#d97706',
      roadFill: '#fef3c7',
      roadShine: '#ffffff',
      roadDoneBorder: '#f59e0b',
      roadDoneFill: '#fde047',
      decoLeft: '✨',
      decoRight: '🪐',
      treeIcon: '🔮'
    }
  ];

  // Paper Mario Diorama Top Centerpiece Scene (unique rich papercraft scenery per world!)
  function renderPaperTopDiorama(biome) {
    const id = biome.id || 'meadow';

    if (id === 'meadow') {
      // Port Prisma inspired Paper Village + Watermill + Pipe + Meadow Hills!
      return `
        <svg viewBox="0 0 400 138" preserveAspectRatio="none" class="w-full h-36 block">
          <!-- Torn Paper Zone Backing -->
          <path d="M0,0 L400,0 L400,62 Q330,74 260,58 Q195,45 120,66 Q50,78 0,60 Z" fill="#9c4242" stroke="#fffdf7" stroke-width="2.5"/>
          <!-- Back Cardboard Pines -->
          <g class="paper-sticker">
            <rect x="26" y="34" width="6" height="16" fill="#78350f"/>
            <polygon points="14,36 29,12 44,36" fill="#15803d" stroke="#fff" stroke-width="2"/>
            <polygon points="17,24 29,5 41,24" fill="#22c55e" stroke="#fff" stroke-width="1.5"/>

            <rect x="362" y="32" width="6" height="16" fill="#78350f"/>
            <polygon points="350,34 365,10 380,34" fill="#15803d" stroke="#fff" stroke-width="2"/>
            <polygon points="353,22 365,4 377,22" fill="#22c55e" stroke="#fff" stroke-width="1.5"/>
          </g>

          <!-- Port Prisma Style Papercraft Village Centerpiece -->
          <g class="paper-sticker">
            <!-- Left Watermill House -->
            <rect x="122" y="42" width="38" height="34" rx="2" fill="#2dd4bf" stroke="#fff" stroke-width="2"/>
            <polygon points="118,43 141,26 164,43" fill="#b45309" stroke="#fff" stroke-width="2"/>
            <circle cx="132" cy="64" r="10" fill="#92400e" stroke="#fde68a" stroke-width="2"/>
            <!-- Main Red Brick Town Hall with Cream Bell Dome -->
            <rect x="162" y="36" width="68" height="42" rx="2" fill="#b91c1c" stroke="#fff" stroke-width="2"/>
            <rect x="182" y="20" width="28" height="22" fill="#fef3c7" stroke="#fff" stroke-width="2"/>
            <path d="M180,22 Q196,3 212,22 Z" fill="#dc2626" stroke="#fff" stroke-width="2"/>
            <rect x="191" y="54" width="10" height="24" rx="5" fill="#451a03"/>
            <rect x="169" y="45" width="7" height="9" rx="1" fill="#fef08a"/>
            <rect x="216" y="45" width="7" height="9" rx="1" fill="#fef08a"/>
            <!-- Right Mustard Tower -->
            <rect x="232" y="34" width="26" height="44" rx="2" fill="#eab308" stroke="#fff" stroke-width="2"/>
            <polygon points="229,34 245,18 261,34" fill="#ea580c" stroke="#fff" stroke-width="2"/>
            <rect x="241" y="44" width="8" height="11" rx="4" fill="#78350f"/>
            <!-- Fluffy Paper Bushes in front of Town -->
            <circle cx="132" cy="79" r="9" fill="#16a34a" stroke="#fff" stroke-width="1.5"/>
            <circle cx="148" cy="80" r="10" fill="#22c55e" stroke="#fff" stroke-width="1.5"/>
            <circle cx="244" cy="80" r="10" fill="#16a34a" stroke="#fff" stroke-width="1.5"/>
            <circle cx="258" cy="81" r="8" fill="#22c55e" stroke="#fff" stroke-width="1.5"/>
          </g>

          <!-- Paper Cutout Clouds & Sun (static so focus stays on current level) -->
          <g>
            <rect x="64" y="10" width="44" height="16" rx="8" fill="#ffffff" stroke="#e2e8f0" stroke-width="2"/>
            <circle cx="77" cy="12" r="9" fill="#ffffff"/>
            <circle cx="92" cy="10" r="10" fill="#ffffff"/>
          </g>
          <g>
            <circle cx="326" cy="22" r="13" fill="#fde047" stroke="#ffffff" stroke-width="2.5"/>
          </g>

          <!-- Layered Domed Paper Hills Bottom Rim -->
          <path d="M-10,138 Q65,78 135,138 Z" fill="${biome.hillBack}" stroke="#fff" stroke-width="2.5"/>
          <path d="M270,138 Q340,76 410,138 Z" fill="${biome.hillBack}" stroke="#fff" stroke-width="2.5"/>
          <rect x="0" y="128" width="400" height="10" fill="rgba(255,255,255,0.22)"/>
        </svg>
      `;
    }

    if (id === 'beach') {
      // Yoshi Lagoon: Blue Cliff, Pipe on Wood Tile, Striped Beach Umbrella, Palm & Ocean Cove!
      return `
        <svg viewBox="0 0 400 138" preserveAspectRatio="none" class="w-full h-36 block">
          <!-- Ocean Cove Backdrop -->
          <rect x="0" y="0" width="400" height="84" fill="#38bdf8"/>
          <path d="M0,78 Q70,62 150,80 Q240,95 320,76 Q370,64 400,76 L400,138 L0,138 Z" fill="#ebd6a7" stroke="#ffffff" stroke-width="3"/>
          <!-- Left Paper Cliff + Wooden Tile + Green Warp Pipe (straight from Paper Mario!) -->
          <g class="paper-sticker">
            <polygon points="18,86 38,24 98,28 112,86" fill="#1e3a8a" stroke="#fff" stroke-width="2.5"/>
            <polygon points="38,24 72,26 68,86 18,86" fill="#2563eb"/>
            <!-- Wooden Plaque & Pipe -->
            <rect x="74" y="64" width="38" height="22" rx="3" fill="#d97706" stroke="#fef3c7" stroke-width="2"/>
            <rect x="81" y="44" width="24" height="24" fill="#16a34a" stroke="#fff" stroke-width="2"/>
            <rect x="77" y="38" width="32" height="10" rx="2" fill="#22c55e" stroke="#fff" stroke-width="2"/>
          </g>
          <!-- Striped Beach Umbrella & Lounge Chair -->
          <g class="paper-sticker">
            <line x1="274" y1="62" x2="274" y2="96" stroke="#78350f" stroke-width="3"/>
            <path d="M248,65 Q274,40 300,65 Z" fill="#2563eb" stroke="#fff" stroke-width="2"/>
            <path d="M261,65 Q274,45 287,65 Z" fill="#e0f2fe"/>
            <rect x="296" y="82" width="28" height="10" rx="2" fill="#bae6fd" stroke="#fff" stroke-width="2" transform="rotate(-12 310 87)"/>
          </g>
          <!-- Paper Palm Tree -->
          <g class="paper-sticker">
            <path d="M342,96 Q336,68 348,46" fill="none" stroke="#92400e" stroke-width="7" stroke-linecap="round"/>
            <path d="M348,46 Q324,38 318,54 Q334,52 348,46 Z" fill="#16a34a" stroke="#fff" stroke-width="1.5"/>
            <path d="M348,46 Q374,38 380,54 Q362,52 348,46 Z" fill="#22c55e" stroke="#fff" stroke-width="1.5"/>
            <path d="M348,46 Q344,24 366,30 Q356,40 348,46 Z" fill="#4ade80" stroke="#fff" stroke-width="1.5"/>
          </g>
          <!-- Paper Sailboat -->
          <g class="paper-sticker">
            <polygon points="180,50 218,50 208,62 188,62" fill="#b45309" stroke="#fff" stroke-width="2"/>
            <polygon points="198,20 198,48 218,46" fill="#fef08a" stroke="#fff" stroke-width="2"/>
          </g>
        </svg>
      `;
    }

    if (id === 'desert') {
      // Gold-Dünen: Corrugated Cardboard Mesa Steps + Steam Locomotive on Tracks (straight from screenshot!)
      return `
        <svg viewBox="0 0 400 138" preserveAspectRatio="none" class="w-full h-36 block">
          <!-- Warm Kraft Sky -->
          <rect x="0" y="0" width="400" height="70" fill="#f3c677"/>
          <path d="M0,68 Q110,54 210,72 Q310,84 400,66 L400,138 L0,138 Z" fill="#dfb881" stroke="#fff" stroke-width="2.5"/>
          <!-- Stepped Cardboard Canyon Mesas -->
          <g class="paper-sticker">
            <rect x="16" y="42" width="66" height="44" rx="2" fill="#b87642" stroke="#fef3c7" stroke-width="2"/>
            <rect x="28" y="24" width="40" height="22" rx="2" fill="#d99a5b" stroke="#fef3c7" stroke-width="2"/>
            <rect x="305" y="34" width="76" height="48" rx="2" fill="#a66832" stroke="#fef3c7" stroke-width="2"/>
            <rect x="322" y="18" width="44" height="22" rx="2" fill="#c98849" stroke="#fef3c7" stroke-width="2"/>
          </g>
          <!-- Wooden Tracks + Cardboard Steam Train Locomotive -->
          <g class="paper-sticker">
            <line x1="120" y1="88" x2="290" y2="88" stroke="#78350f" stroke-width="3"/>
            <line x1="120" y1="95" x2="290" y2="95" stroke="#78350f" stroke-width="3"/>
            <rect x="158" y="60" width="42" height="24" rx="3" fill="#92400e" stroke="#fef3c7" stroke-width="2"/>
            <rect x="196" y="50" width="24" height="34" rx="2" fill="#b45309" stroke="#fef3c7" stroke-width="2"/>
            <rect x="164" y="44" width="10" height="16" fill="#451a03" stroke="#fef3c7" stroke-width="1.5"/>
            <circle cx="170" cy="86" r="6" fill="#451a03" stroke="#fde68a" stroke-width="1.5"/>
            <circle cx="188" cy="86" r="6" fill="#451a03" stroke="#fde68a" stroke-width="1.5"/>
            <circle cx="208" cy="86" r="6" fill="#451a03" stroke="#fde68a" stroke-width="1.5"/>
            <circle cx="164" cy="34" r="6" fill="#ffffff" opacity="0.85"/>
            <circle cx="154" cy="24" r="8" fill="#ffffff" opacity="0.7"/>
          </g>
          <!-- Saguaro Paper Cactus -->
          <g class="paper-sticker">
            <rect x="94" y="56" width="10" height="32" rx="5" fill="#15803d" stroke="#fff" stroke-width="2"/>
            <rect x="84" y="64" width="10" height="6" rx="3" fill="#15803d"/>
            <rect x="104" y="60" width="10" height="6" rx="3" fill="#15803d"/>
          </g>
        </svg>
      `;
    }

    // Forest, Clouds, Sakura, Galaxy craft dioramas (clean parameterized paper craft vignettes)
    const accentRoof =
      id === 'forest'
        ? '#b45309'
        : id === 'clouds'
        ? '#6366f1'
        : id === 'sakura'
        ? '#e11d48'
        : '#f59e0b';
    const centerEmblem =
      id === 'forest'
        ? '🪵'
        : id === 'clouds'
        ? '🎈'
        : id === 'sakura'
        ? '⛩️'
        : '🏰';

    return `
      <svg viewBox="0 0 400 138" preserveAspectRatio="none" class="w-full h-36 block">
        <path d="M0,0 L400,0 L400,66 Q300,82 200,64 Q100,48 0,70 Z" fill="${biome.zonePatchA}" stroke="#ffffff" stroke-width="2.5"/>
        <!-- Left & Right Papercraft Triangle Pines / Towers -->
        <g class="paper-sticker">
          <rect x="44" y="48" width="8" height="24" fill="#78350f"/>
          <polygon points="24,52 48,14 72,52" fill="${biome.hillFront}" stroke="#fff" stroke-width="2.2"/>
          <polygon points="28,36 48,6 68,36" fill="${biome.hillBack}" stroke="#fff" stroke-width="2"/>
          <rect x="342" y="48" width="8" height="24" fill="#78350f"/>
          <polygon points="322,52 346,14 370,52" fill="${biome.hillFront}" stroke="#fff" stroke-width="2.2"/>
          <polygon points="326,36 346,6 366,36" fill="${biome.hillBack}" stroke="#fff" stroke-width="2"/>
        </g>
        <!-- Center Cardboard Landmark Plaque -->
        <g class="paper-sticker">
          <rect x="164" y="34" width="72" height="44" rx="6" fill="#fef9eb" stroke="#78350f" stroke-width="2.5"/>
          <polygon points="154,36 200,10 246,36" fill="${accentRoof}" stroke="#ffffff" stroke-width="2.2"/>
          <text x="200" y="64" text-anchor="middle" font-size="22">${centerEmblem}</text>
        </g>
        <!-- Origami Clouds -->
        <g>
          <rect x="86" y="14" width="42" height="16" rx="8" fill="#ffffff" stroke="#e2e8f0" stroke-width="1.5"/>
        </g>
        <g>
          <rect x="276" y="16" width="38" height="14" rx="7" fill="#ffffff" stroke="#e2e8f0" stroke-width="1.5"/>
        </g>
        <!-- Torn Paper Grass/Cloud Hills -->
        <path d="M-10,138 Q75,80 155,138 Z" fill="${biome.hillBack}" stroke="#fff" stroke-width="2.5"/>
        <path d="M245,138 Q325,80 410,138 Z" fill="${biome.hillBack}" stroke="#fff" stroke-width="2.5"/>
      </svg>
    `;
  }

  // Side Papercraft Scenery SVG beside each path row so the vertical scroll feels like a dense Paper Mario diorama
  function renderPaperSideProps(biome, rowIndex) {
    const id = biome.id || 'meadow';
    const alt = rowIndex % 2 === 0;

    // Right/left cutout cardboard pine or palm or mesa rock
    const leftTree =
      id === 'desert'
        ? `<svg viewBox="0 0 56 56" class="w-12 h-12 paper-sticker"><rect x="10" y="22" width="34" height="24" rx="2" fill="#c98849" stroke="#fef3c7" stroke-width="2"/><rect x="18" y="10" width="20" height="16" rx="2" fill="#dfb881" stroke="#fef3c7" stroke-width="2"/></svg>`
        : id === 'beach'
        ? `<svg viewBox="0 0 56 56" class="w-12 h-12 paper-sticker"><path d="M26,48 Q22,30 30,16" stroke="#92400e" stroke-width="5" fill="none" stroke-linecap="round"/><path d="M30,16 Q12,12 10,24 Z" fill="#16a34a" stroke="#fff" stroke-width="1.5"/><path d="M30,16 Q48,12 48,24 Z" fill="#22c55e" stroke="#fff" stroke-width="1.5"/></svg>`
        : `<svg viewBox="0 0 56 56" class="w-12 h-12 paper-sticker"><rect x="24" y="38" width="8" height="12" fill="#78350f"/><polygon points="10,40 28,14 46,40" fill="${biome.hillFront}" stroke="#fff" stroke-width="2"/><polygon points="14,27 28,5 42,27" fill="${biome.hillBack}" stroke="#fff" stroke-width="2"/></svg>`;

    const rightProp =
      alt
        ? `<svg viewBox="0 0 60 56" class="w-13 h-12 paper-sticker"><rect x="12" y="26" width="34" height="22" rx="2" fill="#fef3c7" stroke="#78350f" stroke-width="2"/><polygon points="8,27 29,11 50,27" fill="${biome.zonePatchA}" stroke="#fff" stroke-width="2"/><rect x="25" y="35" width="8" height="13" fill="#78350f"/><circle cx="48" cy="44" r="7" fill="${biome.hillFront}" stroke="#fff" stroke-width="1.5"/></svg>`
        : `<svg viewBox="0 0 56 56" class="w-11 h-11 paper-sticker"><line x1="10" y1="34" x2="46" y2="34" stroke="#78350f" stroke-width="4"/><line x1="10" y1="43" x2="46" y2="43" stroke="#78350f" stroke-width="4"/><rect x="14" y="28" width="6" height="22" fill="#b45309" stroke="#fef3c7" stroke-width="1.5"/><rect x="36" y="28" width="6" height="22" fill="#b45309" stroke="#fef3c7" stroke-width="1.5"/><circle cx="28" cy="42" r="6" fill="#22c55e" stroke="#fff" stroke-width="1.5"/></svg>`;

    return `
      <div class="absolute left-2 top-3 pointer-events-none opacity-95">${leftTree}</div>
      <div class="absolute right-2 top-5 pointer-events-none opacity-95">${rightProp}</div>
    `;
  }

  // 4 Bonus World Themes (only switches when a full Großprojekt is completed!)
  const BONUS_WORLD_THEMES = [
    {
      name: 'Sternen-Odyssee',
      sub: 'Durchgängige Projekt-Kampagne im Kosmos',
      icon: '🌌',
      bannerGrad: 'from-indigo-700 via-purple-700 to-fuchsia-700',
      skyGrad: 'linear-gradient(180deg, #1e1b4b 0%, #312e81 30%, #4c1d95 68%, #581c87 100%)',
      roadBorder: '#fbbf24',
      roadFill: '#fde68a',
      roadDots: '#a855f7'
    },
    {
      name: 'Kristall-Zitadelle',
      sub: 'Leuchtende Gipfel & Äther-Brücken',
      icon: '🔮',
      bannerGrad: 'from-cyan-700 via-blue-700 to-indigo-800',
      skyGrad: 'linear-gradient(180deg, #082f49 0%, #0c4a6e 32%, #1e3a8a 68%, #312e81 100%)',
      roadBorder: '#38bdf8',
      roadFill: '#e0f2fe',
      roadDots: '#0284c7'
    },
    {
      name: 'Goldene Himmels-Arche',
      sub: 'Schwebende Tempel über den Wolken',
      icon: '🏛️',
      bannerGrad: 'from-amber-600 via-orange-600 to-rose-700',
      skyGrad: 'linear-gradient(180deg, #7c2d12 0%, #9a3412 32%, #b45309 68%, #78350f 100%)',
      roadBorder: '#fde047',
      roadFill: '#fef3c7',
      roadDots: '#d97706'
    }
  ];

  function inventoryCount() {
    return Object.values(state.inventory || {}).reduce((acc, v) => acc + (v || 0), 0);
  }

  function getCatalogItem(itemId) {
    const pu = (window.QUESTDAY_DATA.powerUps || []).find((p) => p.id === itemId);
    if (pu) return { ...pu, cost: pu.cost ?? pu.price ?? 50 };
    const rw = (state.rewards || []).find((r) => r.id === itemId);
    if (rw) return { ...rw, cost: rw.cost ?? rw.price ?? 80 };
    const def = (window.QUESTDAY_DATA.defaultRewards || []).find((r) => r.id === itemId);
    return def ? { ...def, cost: def.cost ?? def.price ?? 80 } : null;
  }

  // Deterministic Toad-Basar for a given date: 3 random items (max 2 each) + random position on the path
  function getDailyToadShop(dateStr, taskCount) {
    const rng = seededRandom('toad-bazaar-' + dateStr);
    const powerUps = [...(window.QUESTDAY_DATA.powerUps || [])];
    const rewards = [...(state.rewards || window.QUESTDAY_DATA.defaultRewards || [])];
    const picked = [];

    if (rewards.length > 0) {
      const rIdx = Math.floor(rng() * rewards.length);
      picked.push(rewards.splice(rIdx, 1)[0]);
    }
    if (powerUps.length > 0) {
      const pIdx = Math.floor(rng() * powerUps.length);
      picked.push(powerUps.splice(pIdx, 1)[0]);
    }

    const pool = [...rewards, ...powerUps];
    while (picked.length < (window.QUESTDAY_DATA.shopConfig?.itemsPerShop || 3) && pool.length > 0) {
      const idx = Math.floor(rng() * pool.length);
      picked.push(pool.splice(idx, 1)[0]);
    }

    const maxPos = Math.max(0, taskCount - 1);
    const afterTaskIndex = maxPos <= 1 ? 0 : Math.floor(rng() * Math.min(2, maxPos));
    const purchases =
      state.shopState && state.shopState.dateStr === dateStr
        ? state.shopState.purchases || {}
        : {};

    return {
      dateStr,
      items: picked.map((it) => ({ ...it, cost: it.cost ?? it.price ?? 80 })),
      offers: picked.map((it) => it.id),
      purchased: purchases,
      maxPerItem: window.QUESTDAY_DATA.shopConfig?.maxPerItem || 2,
      afterTaskIndex
    };
  }

  // Cute Paper Mario Hero Cutout standing on the active level dot so eyes lock onto it immediately
  function renderPaperHeroCutout() {
    return `
      <svg viewBox="0 0 44 52" class="w-10 h-12 paper-sticker paper-hero-bounce pointer-events-none">
        <!-- Red Cap -->
        <path d="M12,18 C12,8 32,8 32,18 Z" fill="#dc2626" stroke="#ffffff" stroke-width="2.2"/>
        <rect x="14" y="16" width="20" height="5" rx="2.5" fill="#b91c1c" stroke="#ffffff" stroke-width="1.5"/>
        <circle cx="22" cy="13" r="3" fill="#ffffff"/>
        <!-- Face -->
        <circle cx="22" cy="23" r="7" fill="#fed7aa" stroke="#78350f" stroke-width="1.5"/>
        <circle cx="20" cy="22" r="1.3" fill="#1c1917"/>
        <circle cx="25" cy="22" r="1.3" fill="#1c1917"/>
        <!-- Blue Overalls & Red Shirt -->
        <rect x="14" y="30" width="16" height="12" rx="4" fill="#2563eb" stroke="#ffffff" stroke-width="2"/>
        <circle cx="18" cy="34" r="1.6" fill="#fde047"/>
        <circle cx="26" cy="34" r="1.6" fill="#fde047"/>
        <!-- Boots -->
        <ellipse cx="17" cy="45" rx="4.5" ry="3" fill="#78350f" stroke="#ffffff" stroke-width="1.5"/>
        <ellipse cx="27" cy="45" rx="4.5" ry="3" fill="#78350f" stroke="#ffffff" stroke-width="1.5"/>
      </svg>
    `;
  }

  // Miniature Paper Mario Map Landmarks placed BESIDE special level dots (keeping the dot itself pure Blue/Red!)
  function renderMapLandmarkBesideNode(node) {
    if (node.type === 'event') {
      // Green Warp Pipe beside Röhrenlevel (Termin)
      return `
        <svg viewBox="0 0 48 48" class="w-11 h-11 paper-sticker pointer-events-none">
          <rect x="10" y="38" width="28" height="7" rx="2" fill="#d97706" stroke="#fef3c7" stroke-width="1.5"/>
          <rect x="14" y="18" width="20" height="22" fill="#16a34a" stroke="#ffffff" stroke-width="2"/>
          <rect x="17" y="18" width="5" height="22" fill="#86efac" opacity="0.7"/>
          <rect x="10" y="9" width="28" height="10" rx="2.5" fill="#22c55e" stroke="#ffffff" stroke-width="2"/>
          <rect x="14" y="11" width="5" height="6" fill="#bbf7d0" opacity="0.8"/>
        </svg>
      `;
    }

    if (node.type === 'boss') {
      // Paper Mario Boss Castle beside Boss-Level
      return `
        <svg viewBox="0 0 60 54" class="w-13 h-12 paper-sticker pointer-events-none">
          <rect x="6" y="18" width="13" height="30" rx="2" fill="${node.completed ? '#2563eb' : '#9f1239'}" stroke="#ffffff" stroke-width="2"/>
          <rect x="41" y="18" width="13" height="30" rx="2" fill="${node.completed ? '#2563eb' : '#9f1239'}" stroke="#ffffff" stroke-width="2"/>
          <polygon points="4,18 12.5,6 21,18" fill="#facc15" stroke="#ffffff" stroke-width="1.5"/>
          <polygon points="39,18 47.5,6 56,18" fill="#facc15" stroke="#ffffff" stroke-width="1.5"/>
          <rect x="16" y="22" width="28" height="26" rx="2" fill="${node.completed ? '#3b82f6' : '#dc2626'}" stroke="#ffffff" stroke-width="2"/>
          <rect x="18" y="16" width="5" height="7" fill="#ffffff"/>
          <rect x="27.5" y="16" width="5" height="7" fill="#ffffff"/>
          <rect x="37" y="16" width="5" height="7" fill="#ffffff"/>
          <path d="M 24 48 L 24 35 A 6 6 0 0 1 36 35 L 36 48 Z" fill="#450a0a" stroke="#fde047" stroke-width="1.8"/>
        </svg>
      `;
    }

    if (node.type === 'hard') {
      // Miniature Paper Fortress Tower beside Hard Focus Level
      return `
        <svg viewBox="0 0 50 48" class="w-11 h-11 paper-sticker pointer-events-none">
          <rect x="11" y="15" width="28" height="29" rx="3" fill="${node.completed ? '#3b82f6' : '#b91c1c'}" stroke="#ffffff" stroke-width="2"/>
          <polygon points="11,15 16,6 21,15" fill="#fde047" stroke="#ffffff" stroke-width="1.3"/>
          <polygon points="20,15 25,5 30,15" fill="#fde047" stroke="#ffffff" stroke-width="1.3"/>
          <polygon points="29,15 34,6 39,15" fill="#fde047" stroke="#ffffff" stroke-width="1.3"/>
          <rect x="21" y="29" width="8" height="15" rx="4" fill="#450a0a" stroke="#fef08a" stroke-width="1.5"/>
        </svg>
      `;
    }

    if (node.type === 'shop') {
      // Paper Toad Mushroom Bazaar House beside Shop dot
      return `
        <svg viewBox="0 0 56 50" class="w-12 h-11 paper-sticker pointer-events-none">
          <rect x="14" y="25" width="28" height="19" rx="3" fill="#fef3c7" stroke="#ffffff" stroke-width="2"/>
          <rect x="23" y="32" width="10" height="12" rx="2" fill="#b45309"/>
          <path d="M 6 27 C 6 8, 50 8, 50 27 Z" fill="#ef4444" stroke="#ffffff" stroke-width="2"/>
          <circle cx="19" cy="19" r="4" fill="#ffffff"/>
          <circle cx="36" cy="18" r="4.5" fill="#ffffff"/>
          <circle cx="28" cy="12" r="3" fill="#ffffff"/>
        </svg>
      `;
    }

    if (node.type === 'portal') {
      // Swirling Dimensional Portal beside Bonus World entry dot
      return `
        <svg viewBox="0 0 50 50" class="w-11 h-11 paper-sticker pointer-events-none">
          <circle cx="25" cy="25" r="20" fill="#581c87" stroke="#ffffff" stroke-width="2.2"/>
          <circle cx="25" cy="25" r="14" fill="none" stroke="#c084fc" stroke-width="3" stroke-dasharray="6 4"/>
          <circle cx="25" cy="25" r="7" fill="#38bdf8" stroke="#ffffff" stroke-width="1.5"/>
        </svg>
      `;
    }

    if (node.type === 'campfire') {
      // Cozy Paper Campfire beside Break dot
      return `
        <svg viewBox="0 0 46 44" class="w-10 h-9 paper-sticker pointer-events-none">
          <rect x="11" y="31" width="24" height="5" rx="2.5" fill="#78350f" transform="rotate(-12 23 33)"/>
          <rect x="11" y="31" width="24" height="5" rx="2.5" fill="#92400e" transform="rotate(12 23 33)"/>
          <path d="M 23 8 C 31 17, 34 26, 23 32 C 12 26, 15 17, 23 8 Z" fill="#f97316" stroke="#ffffff" stroke-width="1.8"/>
          <path d="M 23 16 C 27 21, 28 26, 23 30 C 18 26, 19 21, 23 16 Z" fill="#fde047"/>
        </svg>
      `;
    }

    return '';
  }

  // Build the daily Overworld path with Portal grouping (for project sessions) & 1 random Toad-Basar
  function buildDayOverworldDisplayNodes(day) {
    const rawNodes = day.nodes || [];
    const grouped = [];

    for (let i = 0; i < rawNodes.length; i++) {
      const n = rawNodes[i];
      if (n.type === 'project') {
        const sessions = [n];
        let j = i + 1;
        while (j < rawNodes.length) {
          const next = rawNodes[j];
          if (next.type === 'project' && next.projectId === n.projectId) {
            sessions.push(next);
            j++;
          } else if (next.type === 'campfire' && next.linkedProjectId === n.projectId) {
            j++;
          } else {
            break;
          }
        }
        i = j - 1;

        const allDone = sessions.every((s) => s.completed);
        const anyActive = sessions.some((s) => s.isActiveNext);
        const totalMins = sessions.reduce((acc, s) => acc + (s.durationMinutes || 60), 0);
        const first = sessions[0];
        const last = sessions[sessions.length - 1];

        grouped.push({
          id: 'node-portal-' + first.projectId + '-' + first.startTime,
          type: 'portal',
          projectId: first.projectId,
          milestoneId: first.milestoneId,
          projectTitle: first.projectTitle || first.title,
          milestoneTitle: first.milestoneTitle || first.title,
          sessionsCount: sessions.length,
          sessions,
          title: `Portal: ${first.milestoneTitle || first.projectTitle || first.title}`,
          startTime: first.startTime,
          endTime: last.endTime,
          durationMinutes: totalMins,
          completed: allDone,
          isActiveNext: anyActive,
          dateStr: day.dateStr
        });
      } else {
        grouped.push(n);
      }
    }

    // Inject 1 daily Toad-Basar at a deterministic random position after a task/portal
    const actionableIndices = [];
    grouped.forEach((n, idx) => {
      if (n.type === 'task' || n.type === 'hard' || n.type === 'boss' || n.type === 'portal') {
        actionableIndices.push(idx);
      }
    });

    if (actionableIndices.length > 0) {
      const shop = getDailyToadShop(day.dateStr, actionableIndices.length);
      const chosenTaskOrder = Math.min(shop.afterTaskIndex, actionableIndices.length - 1);
      const insertAfterIdx = actionableIndices[chosenTaskOrder];
      const gateNode = grouped[insertAfterIdx];
      const unlocked = Boolean(gateNode && gateNode.completed);

      const shopNode = {
        id: 'node-shop-' + day.dateStr,
        type: 'shop',
        title: `${getActiveThemeMeta().shopName} (Power-ups & Belohnungen)`,
        startTime: gateNode ? gateNode.endTime : '12:00',
        endTime: gateNode ? gateNode.endTime : '12:15',
        durationMinutes: 0,
        unlocked,
        gateTitle: gateNode ? gateNode.title : '',
        shopData: shop,
        completed: unlocked,
        dateStr: day.dateStr
      };

      grouped.splice(insertAfterIdx + 1, 0, shopNode);
    }

    return grouped;
  }

  // Helper: identify Current (active) and Next node index so ONLY those two show descriptions
  function findCurrentAndNextIndices(displayNodes) {
    let currentIdx = displayNodes.findIndex((n) => n.isActiveNext);
    if (currentIdx === -1) {
      currentIdx = displayNodes.findIndex((n) => !n.completed && n.type !== 'shop');
    }
    if (currentIdx === -1) {
      currentIdx = displayNodes.findIndex((n) => !n.completed);
    }
    let nextIdx = -1;
    if (currentIdx >= 0) {
      nextIdx = displayNodes.findIndex((n, idx) => idx > currentIdx && !n.completed);
      if (nextIdx === -1 && currentIdx + 1 < displayNodes.length) {
        nextIdx = currentIdx + 1;
      }
    }
    return { currentIdx, nextIdx };
  }

  // ============================================================================
  // THEME 2 RENDERER: THE LEGEND OF ZELDA (Hyrule Warriors / Sheikah Slate Map)
  // ============================================================================
  function renderZeldaCornerFiligree() {
    const cornerSvg = (rot) => `
      <svg viewBox="0 0 64 64" class="w-12 h-12 pointer-events-none opacity-80" style="transform: rotate(${rot}deg);">
        <path d="M2,44 L2,10 C2,5 5,2 10,2 L44,2" fill="none" stroke="#d4b26a" stroke-width="2.2"/>
        <path d="M8,32 L8,14 C8,10 10,8 14,8 L32,8" fill="none" stroke="#38bdf8" stroke-width="1.3" opacity="0.72"/>
        <circle cx="14" cy="14" r="3" fill="none" stroke="#38bdf8" stroke-width="1.2"/>
        <circle cx="14" cy="14" r="1.2" fill="#facc15"/>
        <path d="M20,2 L24,8 M2,20 L8,24" stroke="#d4b26a" stroke-width="1.1" opacity="0.65"/>
      </svg>
    `;
    return `
      <div class="absolute top-1.5 left-1.5 z-20 pointer-events-none">${cornerSvg(0)}</div>
      <div class="absolute top-1.5 right-1.5 z-20 pointer-events-none">${cornerSvg(90)}</div>
      <div class="absolute bottom-1.5 right-1.5 z-20 pointer-events-none">${cornerSvg(180)}</div>
      <div class="absolute bottom-1.5 left-1.5 z-20 pointer-events-none">${cornerSvg(270)}</div>
    `;
  }

  function renderZeldaLandmarkBeside(node) {
    const col = node.completed ? '#7dd3fc' : '#fde047';
    const stroke = 'rgba(10,14,15,0.9)';
    if (node.type === 'boss') {
      return `
        <svg viewBox="0 0 40 36" class="w-8 h-8 pointer-events-none drop-shadow-[0_2px_6px_rgba(0,0,0,0.85)]">
          <path d="M6,30 L6,12 L11,12 L11,16 L16,16 L16,8 L20,4 L24,8 L24,16 L29,16 L29,12 L34,12 L34,30 Z" fill="${col}" stroke="${stroke}" stroke-width="2"/>
          <path d="M16,30 L16,22 A4,4 0 0 1 24,22 L24,30 Z" fill="#0c1112"/>
        </svg>
      `;
    }
    if (node.type === 'hard') {
      return `
        <svg viewBox="0 0 36 36" class="w-7 h-7 pointer-events-none drop-shadow-[0_2px_6px_rgba(0,0,0,0.85)]">
          <path d="M8,28 L26,10 M22,8 L28,14 M28,28 L10,10 M14,8 L8,14" stroke="${col}" stroke-width="2.6" stroke-linecap="round"/>
          <circle cx="18" cy="18" r="2.2" fill="#ffffff"/>
        </svg>
      `;
    }
    if (node.type === 'event') {
      return `
        <svg viewBox="0 0 36 36" class="w-7 h-7 pointer-events-none drop-shadow-[0_2px_6px_rgba(0,0,0,0.85)]">
          <path d="M8,29 L8,14 C8,8 28,8 28,14 L28,29" fill="none" stroke="${col}" stroke-width="3" stroke-linecap="round"/>
          <path d="M5,13 L31,13" stroke="${col}" stroke-width="2.4" stroke-linecap="round"/>
          <circle cx="18" cy="21" r="2.8" fill="${col}"/>
        </svg>
      `;
    }
    if (node.type === 'shop') {
      return `
        <svg viewBox="0 0 38 34" class="w-7 h-7 pointer-events-none drop-shadow-[0_2px_6px_rgba(0,0,0,0.85)]">
          <polygon points="19,5 34,18 4,18" fill="${col}" stroke="${stroke}" stroke-width="1.8"/>
          <rect x="9" y="18" width="20" height="11" fill="rgba(14,18,19,0.88)" stroke="${col}" stroke-width="1.8"/>
          <path d="M16,29 L16,22 L22,22 L22,29" fill="${col}"/>
        </svg>
      `;
    }
    if (node.type === 'portal') {
      return `
        <svg viewBox="0 0 36 36" class="w-7 h-7 pointer-events-none drop-shadow-[0_0_8px_rgba(56,189,248,0.8)]">
          <circle cx="18" cy="18" r="12" fill="none" stroke="#38bdf8" stroke-width="2" stroke-dasharray="5 3"/>
          <polygon points="18,9 26,18 18,27 10,18" fill="rgba(56,189,248,0.28)" stroke="#bae6fd" stroke-width="1.5"/>
          <circle cx="18" cy="18" r="2.5" fill="#ffffff"/>
        </svg>
      `;
    }
    if (node.type === 'campfire') {
      return `
        <svg viewBox="0 0 36 36" class="w-6 h-6 pointer-events-none drop-shadow-[0_2px_5px_rgba(0,0,0,0.85)]">
          <path d="M18,7 C24,14 25,21 18,26 C11,21 12,14 18,7 Z" fill="${node.completed ? '#7dd3fc' : '#fbbf24'}" stroke="${stroke}" stroke-width="1.5"/>
          <line x1="10" y1="29" x2="26" y2="27" stroke="#d4b26a" stroke-width="2.4" stroke-linecap="round"/>
          <line x1="10" y1="27" x2="26" y2="29" stroke="#a68446" stroke-width="2.4" stroke-linecap="round"/>
        </svg>
      `;
    }
    return '';
  }

  function renderZeldaBonusWorld(day, info) {
    const themeIdx = (state.bonusWorldIndex || 0) % BONUS_WORLD_THEMES.length;
    const eraNames = ['Antike Tiefen', 'Astral-Schrein', 'Goldene Zitadelle'];
    const eraTitle = eraNames[themeIdx % eraNames.length];
    const currentEraLogs = (state.bonusLog || []).filter(
      (e) => (e.worldIndex || 0) === (state.bonusWorldIndex || 0)
    );
    const todayOpen = (day.nodes || []).filter((n) => n.type === 'project' && !n.completed);
    const weekOpen = [];
    currentSchedule.weekDays.forEach((d, dIdx) => {
      const dInfo = formatGermanDate(d.dateStr, dIdx);
      (d.nodes || []).forEach((n) => {
        if (n.type === 'project' && !n.completed) {
          weekOpen.push({ ...n, dayLabel: dInfo.shortDay, dayIndex: dIdx });
        }
      });
    });
    const activeSessions = todayOpen.length > 0 ? todayOpen : weekOpen;
    const xOffsets = [0, -46, 46, -40, 42, -34, 38];
    const bonusBg = window.QUESTDAY_DATA.zeldaBonusMap || './assets/zelda-bonus.jpg';

    return `
      <div class="pb-4">
        <div class="zelda-map-canvas min-h-[560px] px-3 pt-4 pb-8" style="background-image: url('${bonusBg}');">
          <div class="absolute inset-0 bg-gradient-to-b from-black/35 via-transparent to-black/50 pointer-events-none"></div>
          ${renderZeldaCornerFiligree()}

          <div class="relative z-10 flex flex-col items-center">
            <!-- Region Banner -->
            <div class="w-full max-w-[340px] zelda-region-banner px-3.5 py-2 mb-5 flex items-center justify-between">
              <div>
                <div class="font-display text-xs font-bold text-sky-100 tracking-wider uppercase">${eraTitle}</div>
                <div class="font-lore italic text-[12px] text-amber-200/90">Ära ${(state.bonusWorldIndex || 0) + 1} • Durchgängiger Schrein-Pfad</div>
              </div>
              <span class="font-mono text-[11px] font-bold text-sky-300">${currentEraLogs.length} Siegel</span>
            </div>

            ${
              currentEraLogs.length === 0 && activeSessions.length === 0
                ? `
              <div class="zelda-tooltip px-5 py-6 text-center max-w-xs mt-14">
                <div class="text-sky-300 flex justify-center mb-2">${UI_ICONS.triforce('w-7 h-7')}</div>
                <div class="font-display text-sm font-bold text-amber-100">Der Schrein ruht</div>
                <div class="zelda-tooltip-divider my-2"></div>
                <p class="font-lore italic text-[13px] text-stone-300">Starte ein Projekt im Tab „Projekte“, um deinen antiken Kampagnen-Pfad zu erwecken.</p>
              </div>
            `
                : `
              <div class="flex flex-col items-center w-full">
                ${currentEraLogs
                  .map((entry, idx) => {
                    const currX = xOffsets[idx % xOffsets.length];
                    const prevX = idx === 0 ? 0 : xOffsets[(idx - 1) % xOffsets.length];
                    const sx = 150 + prevX;
                    const ex = 150 + currX;
                    const segSvg =
                      idx > 0
                        ? `
                      <svg width="300" height="36" viewBox="0 0 300 36" class="overflow-visible pointer-events-none -my-1">
                        <path d="M ${sx} 0 C ${sx} 18, ${ex} 18, ${ex} 36" fill="none" stroke="rgba(0,0,0,0.65)" stroke-width="5"/>
                        <path d="M ${sx} 0 C ${sx} 18, ${ex} 18, ${ex} 36" fill="none" stroke="#38bdf8" stroke-width="2.2" stroke-dasharray="5 4"/>
                      </svg>`
                        : '';
                    if (entry.type === 'milestone_complete') {
                      return `
                        ${segSvg}
                        <div class="my-1 zelda-tooltip px-3.5 py-2 text-center max-w-[230px]" style="transform: translateX(${currX}px); border-color: rgba(250,204,21,0.75);">
                          <div class="font-display text-[10px] tracking-widest text-amber-300 uppercase">★ Meilenstein-Siegel ★</div>
                          <div class="font-display text-xs font-bold text-amber-50 mt-0.5">${escapeHtml(entry.milestoneTitle || entry.projectTitle)}</div>
                        </div>
                      `;
                    }
                    return `
                      ${segSvg}
                      <div class="my-1" style="transform: translateX(${currX}px)" title="${escapeHtml(entry.label)}">
                        <div class="zelda-pin-btn zelda-pin-blue !w-6 !h-6 pointer-events-none"></div>
                      </div>
                    `;
                  })
                  .join('')}

                ${activeSessions
                  .map((sess, sIdx) => {
                    const totalIdx = currentEraLogs.length + sIdx;
                    const currX = xOffsets[totalIdx % xOffsets.length];
                    const prevX = totalIdx === 0 ? 0 : xOffsets[(totalIdx - 1) % xOffsets.length];
                    const sx = 150 + prevX;
                    const ex = 150 + currX;
                    const isCurrent = sIdx === 0;
                    const isNext = sIdx === 1;
                    const h = isCurrent ? 54 : 42;
                    return `
                      ${
                        totalIdx > 0
                          ? `
                        <svg width="300" height="${h}" viewBox="0 0 300 ${h}" class="overflow-visible pointer-events-none -my-1">
                          <path d="M ${sx} 0 C ${sx} ${h / 2}, ${ex} ${h / 2}, ${ex} ${h}" fill="none" stroke="rgba(0,0,0,0.7)" stroke-width="5.5"/>
                          <path d="M ${sx} 0 C ${sx} ${h / 2}, ${ex} ${h / 2}, ${ex} ${h}" fill="none" stroke="#facc15" stroke-width="2.4" stroke-dasharray="6 4"/>
                        </svg>`
                          : ''
                      }
                      <div ${isCurrent ? 'id="overworld-current-node"' : ''} class="flex flex-col items-center relative z-20 ${isCurrent ? 'my-2' : 'my-1'}" style="transform: translateX(${currX}px)">
                        <div class="relative flex items-center justify-center">
                          ${
                            isCurrent
                              ? `<svg viewBox="0 0 68 68" class="zelda-reticle"><polygon points="34,4 64,34 34,64 4,34" fill="none" stroke="#facc15" stroke-width="1.4" stroke-dasharray="8 6" opacity="0.88"/><circle cx="34" cy="34" r="24" fill="none" stroke="#38bdf8" stroke-width="1" opacity="0.5"/></svg>`
                              : ''
                          }
                          <button onclick="window.QuestApp.openNodeModal('${sess.id}', ${sess.dayIndex != null ? sess.dayIndex : state.selectedDayIndex})" class="zelda-pin-btn zelda-pin-yellow ${isCurrent ? 'zelda-pin-current' : ''}"></button>
                        </div>
                        ${
                          isCurrent || isNext
                            ? `
                          <div onclick="window.QuestApp.openNodeModal('${sess.id}', ${sess.dayIndex != null ? sess.dayIndex : state.selectedDayIndex})" class="zelda-tooltip ${isCurrent ? 'is-current' : 'opacity-85 scale-[0.94]'} mt-3 cursor-pointer px-3.5 py-2 max-w-[250px] text-left">
                            <div class="flex items-center justify-between gap-2 text-[10px] font-bold tracking-wider uppercase ${isCurrent ? 'text-amber-300' : 'text-stone-400'}">
                              <span>${isCurrent ? '◆ Aktuelle Prüfung' : 'Nächste Prüfung'}</span>
                              <span class="font-mono">${sess.dayLabel ? sess.dayLabel + ' ' : ''}${sess.startTime}</span>
                            </div>
                            <div class="font-display text-xs font-bold text-amber-50 mt-0.5 leading-snug">${escapeHtml(sess.title)}</div>
                            <div class="zelda-tooltip-divider my-1.5"></div>
                            <div class="font-lore italic text-[12px] text-stone-300">${escapeHtml(sess.projectTitle || '')} • ${sess.durationMinutes} Min</div>
                          </div>
                        `
                            : ''
                        }
                      </div>
                    `;
                  })
                  .join('')}
              </div>
            `
            }
          </div>
        </div>
      </div>
    `;
  }

  function renderZeldaOverworld(day, info) {
    const regions = window.QUESTDAY_DATA.zeldaRegions || [];
    const region = regions[state.selectedDayIndex % Math.max(1, regions.length)] || {
      name: 'Zentral-Hyrule',
      sub: 'Ebene & Schlossgraben',
      image: './assets/zelda-central.jpg'
    };

    const displayNodes = buildDayOverworldDisplayNodes(day);
    const { currentIdx, nextIdx } = findCurrentAndNextIndices(displayNodes);
    const taskNodes = displayNodes.filter((n) => n.type === 'task' || n.type === 'hard' || n.type === 'boss' || n.type === 'portal');
    const doneTasks = taskNodes.filter((n) => n.completed).length;
    const progressPct = taskNodes.length ? Math.round((doneTasks / taskNodes.length) * 100) : 0;
    const xNumericOffsets = [0, -54, 52, -48, 54, -44, 42, -38];

    return `
      <div class="pb-4">
        <div class="zelda-map-canvas min-h-[560px] px-3 pt-4 pb-8" style="background-image: url('${region.image}');">
          <!-- Subtle vignette overlay to guarantee jewel-like pin & trail legibility -->
          <div class="absolute inset-0 bg-gradient-to-b from-black/38 via-black/14 to-black/48 pointer-events-none"></div>
          ${renderZeldaCornerFiligree()}

          <!-- Region Header Bar (inspired by Hyrule Warriors "Central Hyrule" ribbon) -->
          <div class="relative z-10 flex items-center justify-between zelda-region-banner px-3.5 py-2 mb-4 mx-1">
            <div>
              <div class="font-display text-[12.5px] font-bold text-amber-50 tracking-wider leading-tight">
                ${region.name}
              </div>
              <div class="font-lore italic text-[12px] text-sky-200/90 leading-tight mt-0.5">
                ${region.sub} • ${info.dayMonth}
              </div>
            </div>
            <div class="text-right min-w-[78px]">
              <div class="font-mono text-[10.5px] font-bold text-sky-200">${doneTasks} / ${taskNodes.length} ★</div>
              <div class="w-20 h-1.5 bg-black/55 rounded-full overflow-hidden mt-1 border border-sky-400/40">
                <div class="h-full bg-gradient-to-r from-sky-400 to-cyan-200 transition-all duration-300" style="width: ${progressPct}%"></div>
              </div>
            </div>
          </div>

          ${
            day.isShielded
              ? `
            <div class="relative z-20 mx-3 my-16 zelda-tooltip p-5 text-center" style="border-color: rgba(56,189,248,0.65);">
              <div class="text-3xl mb-2">🛡️</div>
              <h3 class="font-display text-sm font-bold text-sky-100">Schutzschild von Hyrule aktiv</h3>
              <div class="zelda-tooltip-divider my-2"></div>
              <p class="font-lore italic text-[13px] text-stone-300 leading-relaxed">
                Alle offenen Aufgaben wurden schuldfrei auf die übrigen Regionen dieser Woche verteilt.
              </p>
              <button onclick="window.QuestApp.toggleShield('${day.dateStr}')" class="mt-3 btn-3d btn-3d-sky px-4 py-2 rounded-lg text-xs font-bold">
                Schild aufheben
              </button>
            </div>
          `
              : displayNodes.length === 0
              ? `
            <div class="relative z-20 mx-3 my-20 zelda-tooltip p-5 text-center">
              <div class="text-amber-300 flex justify-center mb-2">${UI_ICONS.triforce('w-7 h-7')}</div>
              <h3 class="font-display text-sm font-bold text-amber-50">${region.name} ist ruhig</h3>
              <div class="zelda-tooltip-divider my-2"></div>
              <p class="font-lore italic text-[13px] text-stone-300 leading-relaxed">
                Noch keine Quests oder Termine für diesen Tag. Markiere dein erstes Ziel auf der Karte.
              </p>
              <button onclick="window.QuestApp.setTab('add')" class="mt-3.5 btn-3d btn-3d-amber px-4 py-2 rounded-lg text-xs font-bold">
                + Erste Quest eintragen
              </button>
            </div>
          `
              : `
            <div class="relative z-10 flex flex-col items-center pt-1 pb-4">
              ${displayNodes
                .map((node, i) => {
                  const currX = xNumericOffsets[i % xNumericOffsets.length];
                  const prevX = i === 0 ? 0 : xNumericOffsets[(i - 1) % xNumericOffsets.length];
                  const isCurrent = i === currentIdx;
                  const isNext = i === nextIdx;
                  const showCard = isCurrent || isNext;
                  const isDone = Boolean(node.completed);

                  const pinClass = isDone ? 'zelda-pin-blue' : 'zelda-pin-yellow';
                  const landmarkSvg = renderZeldaLandmarkBeside(node);
                  const landmarkOnLeft = currX >= 0;

                  const sx = 150 + prevX;
                  const ex = 150 + currX;
                  const segH = i === 0 ? 22 : isCurrent ? 58 : 46;
                  const midX = (sx + ex) / 2;
                  const midY = segH / 2;
                  const trailColor = isDone ? '#38bdf8' : '#f5d061';
                  const hpPct =
                    (node.type === 'boss' || node.type === 'hard') && node.hpTotal
                      ? Math.round((node.hpRemaining / node.hpTotal) * 100)
                      : 0;

                  const clickAction =
                    node.type === 'shop'
                      ? `window.QuestApp.openToadShop('${day.dateStr}')`
                      : node.type === 'portal'
                      ? `window.QuestApp.enterBonusPortal('${node.projectId}')`
                      : `window.QuestApp.openNodeModal('${node.id}')`;

                  const typeSubtitle =
                    node.type === 'boss'
                      ? 'Schloss-Boss • Finale'
                      : node.type === 'hard'
                      ? 'Schwere Prüfung'
                      : node.type === 'event'
                      ? 'Fester Termin'
                      : node.type === 'shop'
                      ? node.unlocked
                        ? 'Terris Basar • Geöffnet'
                        : 'Terris Basar • Verschlossen'
                      : node.type === 'portal'
                      ? `Schrein-Portal • ${node.sessionsCount}× Session`
                      : node.type === 'campfire'
                      ? 'Lagerfeuer-Rast'
                      : 'Tages-Quest';

                  return `
                    <!-- Chronological Ancient Trail connecting levels top-to-bottom -->
                    ${
                      i > 0
                        ? `
                      <div class="w-full flex justify-center -my-1 pointer-events-none">
                        <svg width="300" height="${segH}" viewBox="0 0 300 ${segH}" class="overflow-visible">
                          <path d="M ${sx} 0 C ${sx} ${segH * 0.52}, ${ex} ${segH * 0.48}, ${ex} ${segH}"
                            fill="none" stroke="rgba(5, 8, 9, 0.78)" stroke-width="6.5" stroke-linecap="round"/>
                          <path d="M ${sx} 0 C ${sx} ${segH * 0.52}, ${ex} ${segH * 0.48}, ${ex} ${segH}"
                            fill="none" stroke="${trailColor}" stroke-width="2.5" stroke-dasharray="6 4.5" stroke-linecap="round" opacity="0.92"/>
                          <!-- Subtle directional chevron indicating chronology -->
                          <polygon points="${midX - 3.5},${midY - 2.5} ${midX + 3.5},${midY - 2.5} ${midX},${midY + 3.5}"
                            fill="${trailColor}" stroke="rgba(5,8,9,0.85)" stroke-width="0.9"/>
                        </svg>
                      </div>
                    `
                        : '<div class="h-3"></div>'
                    }

                    <!-- Sheikah Diamond Level Marker (Yellow = Uncompleted, Blue = Completed) -->
                    <div ${isCurrent ? 'id="overworld-current-node"' : ''} class="flex flex-col items-center relative z-20 ${isCurrent ? 'pt-3 pb-1' : 'py-1'}" style="transform: translateX(${currX}px)">
                      <div class="relative flex items-center justify-center">
                        ${
                          landmarkSvg
                            ? `<div class="absolute top-1/2 -translate-y-1/2 ${
                                landmarkOnLeft ? 'right-full mr-3.5' : 'left-full ml-3.5'
                              } z-10">${landmarkSvg}</div>`
                            : ''
                        }

                        ${
                          isCurrent
                            ? `
                          <svg viewBox="0 0 68 68" class="zelda-reticle">
                            <polygon points="34,3 65,34 34,65 3,34" fill="none" stroke="#facc15" stroke-width="1.4" stroke-dasharray="7 5" opacity="0.9"/>
                            <circle cx="34" cy="34" r="24" fill="none" stroke="#fef08a" stroke-width="0.9" opacity="0.55"/>
                          </svg>
                          <div class="absolute -top-6 left-1/2 -translate-x-1/2 pointer-events-none paper-hero-bounce">
                            <svg viewBox="0 0 20 14" class="w-4 h-3 drop-shadow-[0_0_6px_rgba(250,204,21,0.9)]">
                              <polygon points="10,13 2,2 18,2" fill="#fef08a" stroke="#422006" stroke-width="1.5"/>
                            </svg>
                          </div>
                        `
                            : ''
                        }

                        <button onclick="${clickAction}" aria-label="${escapeHtml(node.title)}" class="zelda-pin-btn ${pinClass} ${
                          isCurrent ? 'zelda-pin-current' : ''
                        }"></button>
                      </div>

                      <!-- Authentic Hyrule Warriors Dark Tooltip ONLY for Current & Next -->
                      ${
                        showCard
                          ? `
                        <div onclick="${clickAction}" class="zelda-tooltip ${
                            isCurrent ? 'is-current' : 'opacity-85 scale-[0.93]'
                          } mt-3 cursor-pointer px-3.5 py-2 w-[238px] text-left transition-transform hover:scale-[1.02]">
                          <div class="flex items-center justify-between gap-1.5 text-[10px] font-bold tracking-wider uppercase">
                            <span class="${isCurrent ? 'text-amber-300' : 'text-stone-400'}">
                              ${isCurrent ? '◆ Aktuell' : '◇ Nächstes'}
                            </span>
                            ${
                              node.type !== 'shop'
                                ? `<span class="font-mono text-sky-200/90">${node.startTime}–${node.endTime}</span>`
                                : '<span class="text-amber-200/90">3 Schätze</span>'
                            }
                          </div>
                          <div class="font-display text-[12.5px] font-bold text-amber-50 mt-0.5 leading-snug">
                            ${escapeHtml(node.title)}
                          </div>
                          <div class="zelda-tooltip-divider my-1.5"></div>
                          <div class="font-lore italic text-[12px] text-stone-300 leading-tight">
                            ${typeSubtitle}${node.durationMinutes ? ` • ${node.durationMinutes} Min` : ''}
                          </div>
                          ${
                            isCurrent && (node.type === 'boss' || node.type === 'hard') && !node.completed && node.hpTotal
                              ? `
                            <div class="w-full h-1.5 bg-black/70 rounded-full overflow-hidden mt-1.5 border border-amber-400/35">
                              <div class="h-full bg-gradient-to-r from-amber-400 to-rose-500" style="width: ${hpPct}%"></div>
                            </div>
                          `
                              : ''
                          }
                        </div>
                      `
                          : ''
                      }
                    </div>
                  `;
                })
                .join('')}

              <!-- Subtle Dawn/Evening Cut Seal at bottom of trail -->
              <div class="mt-4 px-3.5 py-1 rounded bg-black/65 border border-amber-400/40 font-lore italic text-[12px] text-amber-100/90">
                ✦ Ruhezeit ab ${currentSchedule.ambition.workEndHour}:00 Uhr ✦
              </div>
            </div>
          `
          }
        </div>
      </div>
    `;
  }

  // ============================================================================
  // THEME 3 RENDERER: SOLO LEVELING ("THE SYSTEM" – 100% SERIOUS OVERWORLD)
  // ============================================================================
  function pickSoloQuote(seedKey) {
    const list = window.QUESTDAY_DATA.soloQuotes || ['Arise.'];
    const rng = seededRandom('solo-quote-' + seedKey);
    return list[Math.floor(rng() * list.length)];
  }

  function renderSoloHoloBrackets() {
    return `
      <!-- Glowing Holographic Side Circuit Wings (inspired by Solo Leveling System Window) -->
      <svg viewBox="0 0 18 260" preserveAspectRatio="none" class="absolute -left-2.5 top-4 bottom-4 h-[calc(100%-32px)] w-3 pointer-events-none opacity-90 drop-shadow-[0_0_8px_#00d8ff]">
        <path d="M16,0 L6,10 L6,66 L1,74 L1,148 L7,156 L7,248 L16,258" fill="none" stroke="#7dd3fc" stroke-width="2"/>
        <path d="M13,22 L10,26 L10,92 L14,98" fill="none" stroke="#00e5ff" stroke-width="1.2" opacity="0.7"/>
        <rect x="4" y="102" width="4" height="22" fill="#bae6fd" opacity="0.75"/>
      </svg>
      <svg viewBox="0 0 18 260" preserveAspectRatio="none" class="absolute -right-2.5 top-4 bottom-4 h-[calc(100%-32px)] w-3 pointer-events-none opacity-90 drop-shadow-[0_0_8px_#00d8ff]">
        <path d="M2,0 L12,10 L12,66 L17,74 L17,148 L11,156 L11,248 L2,258" fill="none" stroke="#7dd3fc" stroke-width="2"/>
        <path d="M5,22 L8,26 L8,92 L4,98" fill="none" stroke="#00e5ff" stroke-width="1.2" opacity="0.7"/>
        <rect x="10" y="102" width="4" height="22" fill="#bae6fd" opacity="0.75"/>
      </svg>
      <div class="absolute -top-1.5 left-6 right-6 h-[3px] bg-gradient-to-r from-transparent via-cyan-200 to-transparent shadow-[0_0_12px_#00e5ff] pointer-events-none"></div>
      <div class="absolute -bottom-1.5 left-6 right-6 h-[3px] bg-gradient-to-r from-transparent via-cyan-300 to-transparent shadow-[0_0_12px_#00e5ff] pointer-events-none"></div>
    `;
  }

  function renderSoloBonusWorld(day) {
    const bg = window.QUESTDAY_DATA.soloSystemBg || './assets/solo-system-bg.jpg';
    const currentEraLogs = (state.bonusLog || []).filter(
      (e) => (e.worldIndex || 0) === (state.bonusWorldIndex || 0)
    );
    const milestonesCleared = currentEraLogs.filter((e) => e.type === 'milestone_complete').length;
    const sessionsCleared = currentEraLogs.filter((e) => e.type === 'session').length;

    const todayOpen = (day.nodes || []).filter((n) => n.type === 'project' && !n.completed);
    const weekOpen = [];
    currentSchedule.weekDays.forEach((d, dIdx) => {
      const dInfo = formatGermanDate(d.dateStr, dIdx);
      (d.nodes || []).forEach((n) => {
        if (n.type === 'project' && !n.completed) {
          weekOpen.push({ ...n, dayLabel: dInfo.shortDay, dayIndex: dIdx });
        }
      });
    });
    const activeSessions = todayOpen.length > 0 ? todayOpen : weekOpen;
    const currentSess = activeSessions[0] || null;
    const quote = pickSoloQuote('dungeon-' + (currentSess ? currentSess.id : state.todayStr));

    return `
      <div class="pb-4">
        <div class="solo-stage px-4 py-6 flex flex-col items-center justify-center" style="background-image: url('${bg}');">
          <div class="w-full max-w-[348px] solo-holo-wrap">
            ${renderSoloHoloBrackets()}
            <div class="solo-holo-panel px-5 py-6 text-center space-y-5" style="border-color: rgba(165, 180, 252, 0.72);">
              <!-- Header -->
              <div class="relative z-10 flex items-center justify-center gap-2.5">
                <div class="w-8 h-8 rounded-full border border-indigo-200/85 flex items-center justify-center font-display font-bold text-sm text-indigo-100 shadow-[0_0_12px_rgba(129,140,248,0.65)]">!</div>
                <div class="solo-quest-title-box px-4 py-1.5" style="border-color: rgba(165,180,252,0.65);">
                  <span class="font-display text-[13px] font-bold tracking-[0.18em] solo-glow-text">DUNGEON GATE</span>
                </div>
              </div>

              <div class="relative z-10 font-mono text-[11px] text-indigo-200/90 flex items-center justify-center gap-3">
                <span>ÄRA ${(state.bonusWorldIndex || 0) + 1}</span>
                <span class="opacity-40">|</span>
                <span>CLEARS: ${sessionsCleared}</span>
                <span class="opacity-40">|</span>
                <span>SEALS: ${milestonesCleared}</span>
              </div>

              ${
                currentSess
                  ? `
                <div class="relative z-10 text-[12px] text-cyan-100/90 tracking-wide">
                  [Instant Dungeon: ${escapeHtml(currentSess.projectTitle || 'Projekt')} active.]
                </div>

                <div class="relative z-10 pt-1">
                  <div class="solo-goal-heading text-sm">OBJECTIVE</div>
                </div>

                <div class="relative z-10 flex items-center justify-between gap-3 text-left px-1 py-2 border-y border-cyan-300/20">
                  <div class="min-w-0 flex-1">
                    <div class="text-[13px] font-bold text-white leading-snug">${escapeHtml(currentSess.title)}</div>
                    <div class="font-mono text-[11px] text-sky-300/85 mt-0.5">
                      ${currentSess.dayLabel ? currentSess.dayLabel + ' • ' : ''}${currentSess.startTime}–${currentSess.endTime} (${currentSess.durationMinutes}m)
                    </div>
                  </div>
                  <div class="flex items-center gap-2 flex-shrink-0 font-mono text-[12px] text-cyan-100">
                    <span>[0/1]</span>
                    <span class="solo-checkbox"></span>
                  </div>
                </div>

                <p class="relative z-10 text-[12px] italic text-sky-200/80 px-2 leading-relaxed">
                  „${escapeHtml(quote)}“
                </p>

                <div class="relative z-10 grid grid-cols-2 gap-2 pt-1">
                  <button onclick="window.QuestApp.openNodeModal('${currentSess.id}', ${currentSess.dayIndex != null ? currentSess.dayIndex : state.selectedDayIndex})" class="solo-chip-btn py-2.5 px-3 rounded text-[11px] font-display font-bold tracking-wider">
                    TIMER / INFO
                  </button>
                  <button onclick="window.QuestApp.completeNode('${currentSess.id}')" class="btn-3d btn-3d-violet py-2.5 px-3 text-[11px] font-display font-bold tracking-wider">
                    CLEAR GATE
                  </button>
                </div>
              `
                  : `
                <div class="relative z-10 py-4 space-y-2">
                  <div class="font-display text-sm font-bold text-cyan-200 tracking-widest solo-glow-text">ALL GATES CLEARED</div>
                  <p class="text-xs text-sky-200/75">Keine offenen Projekt-Sessions in dieser Woche.</p>
                </div>
              `
              }
            </div>
          </div>

          <button onclick="window.QuestApp.setWorldView('day')" class="mt-5 solo-chip-btn px-4 py-2 rounded text-[11px] font-display tracking-wider">
            ← ZURÜCK ZUR DAILY QUEST
          </button>
        </div>
      </div>
    `;
  }

  function renderSoloOverworld(day) {
    const bg = window.QUESTDAY_DATA.soloSystemBg || './assets/solo-system-bg.jpg';
    const displayNodes = buildDayOverworldDisplayNodes(day);
    const shopNode = displayNodes.find((n) => n.type === 'shop') || null;

    // Pick strictly the CURRENT active quest (ignore locked shop when picking active quest)
    const questCandidates = displayNodes.filter((n) => n.type !== 'shop');
    const currentNode =
      questCandidates.find((n) => n.isActiveNext && !n.completed) ||
      questCandidates.find((n) => !n.completed) ||
      null;

    const totalCount = questCandidates.length;
    const doneCount = questCandidates.filter((n) => n.completed).length;

    const openDungeonCount = currentSchedule.weekDays.reduce(
      (sum, d) => sum + (d.nodes || []).filter((n) => n.type === 'project' && !n.completed).length,
      0
    );

    const isBoss = currentNode && (currentNode.type === 'boss' || currentNode.type === 'hard');
    const hpTotal = isBoss ? currentNode.hpTotal || currentNode.durationMinutes || 60 : 0;
    const hpRem = isBoss
      ? typeof currentNode.hpRemaining === 'number'
        ? currentNode.hpRemaining
        : hpTotal
      : 0;
    const hpDone = Math.max(0, hpTotal - hpRem);
    const hpPct = hpTotal > 0 ? Math.round((hpDone / hpTotal) * 100) : 0;

    const arrivalLabel = !currentNode
      ? ''
      : currentNode.type === 'boss'
      ? 'Boss Raid'
      : currentNode.type === 'hard'
      ? 'High-Rank Quest'
      : currentNode.type === 'portal'
      ? 'Instant Dungeon'
      : currentNode.type === 'event'
      ? 'Fixed Schedule'
      : currentNode.type === 'campfire'
      ? 'Recovery Quest'
      : 'Daily Quest';

    const quote = currentNode
      ? pickSoloQuote(day.dateStr + '-' + currentNode.id)
      : 'Arise.';

    const goalCounter = !currentNode
      ? '[0/0]'
      : isBoss && hpTotal > 30
      ? `[${hpDone}/${hpTotal}m]`
      : `[0/1]`;

    return `
      <div class="pb-4">
        <div class="solo-stage px-4 py-6 flex flex-col items-center justify-center" style="background-image: url('${bg}');">
          ${
            day.isShielded
              ? `
            <div class="w-full max-w-[348px] solo-holo-wrap">
              ${renderSoloHoloBrackets()}
              <div class="solo-holo-panel px-5 py-7 text-center space-y-4">
                <div class="relative z-10 flex items-center justify-center gap-2.5">
                  <div class="w-8 h-8 rounded-full border border-cyan-200/85 flex items-center justify-center font-display font-bold text-sm solo-glow-text">!</div>
                  <div class="solo-quest-title-box px-4 py-1.5">
                    <span class="font-display text-[13px] font-bold tracking-[0.18em] solo-glow-text">SYSTEM PAUSED</span>
                  </div>
                </div>
                <p class="relative z-10 text-xs text-sky-100/85 leading-relaxed">
                  [Notfall-Schild aktiv. Alle offenen Quests wurden auf die übrigen Tage umverteilt.]
                </p>
                <button onclick="window.QuestApp.toggleShield('${day.dateStr}')" class="relative z-10 btn-3d btn-3d-sky px-4 py-2 text-[11px] font-display font-bold tracking-wider">
                  SCHILD DEAKTIVIEREN
                </button>
              </div>
            </div>
          `
              : totalCount === 0
              ? `
            <div class="w-full max-w-[348px] solo-holo-wrap">
              ${renderSoloHoloBrackets()}
              <div class="solo-holo-panel px-5 py-8 text-center space-y-4">
                <div class="relative z-10 flex items-center justify-center gap-2.5">
                  <div class="w-8 h-8 rounded-full border border-cyan-200/85 flex items-center justify-center font-display font-bold text-sm solo-glow-text">!</div>
                  <div class="solo-quest-title-box px-4 py-1.5">
                    <span class="font-display text-[13px] font-bold tracking-[0.18em] solo-glow-text">QUEST INFO</span>
                  </div>
                </div>
                <p class="relative z-10 text-[12px] text-cyan-100/85">
                  [System: Noch keine Quest für diesen Tag registriert.]
                </p>
                <p class="relative z-10 text-[12px] italic text-sky-200/75">„${escapeHtml(pickSoloQuote('empty-' + day.dateStr))}“</p>
                <button onclick="window.QuestApp.setTab('add')" class="relative z-10 btn-3d btn-3d-sky px-5 py-2.5 text-[11px] font-display font-bold tracking-wider">
                  + QUEST REGISTRIEREN
                </button>
              </div>
            </div>
          `
              : !currentNode
              ? `
            <div class="w-full max-w-[348px] solo-holo-wrap">
              ${renderSoloHoloBrackets()}
              <div class="solo-holo-panel px-5 py-8 text-center space-y-5">
                <div class="relative z-10 flex items-center justify-center gap-2.5">
                  <div class="w-8 h-8 rounded-full border border-cyan-200/90 bg-cyan-400/20 flex items-center justify-center font-display font-bold text-sm solo-glow-text">✓</div>
                  <div class="solo-quest-title-box px-4 py-1.5">
                    <span class="font-display text-[13px] font-bold tracking-[0.16em] solo-glow-text">QUEST COMPLETE</span>
                  </div>
                </div>
                <div class="relative z-10 text-[12.5px] text-cyan-100/95">
                  [Alle Tages-Quests abgeschlossen.]
                </div>
                <div class="relative z-10">
                  <div class="solo-goal-heading text-sm">STATUS</div>
                </div>
                <div class="relative z-10 flex items-center justify-between px-3 py-2 border-y border-cyan-300/25 font-mono text-xs text-cyan-100">
                  <span>Daily Quests Cleared</span>
                  <span class="flex items-center gap-2">[${doneCount}/${totalCount}] <span class="solo-checkbox is-done">${UI_ICONS.check('w-2.5 h-2.5')}</span></span>
                </div>
                <p class="relative z-10 font-display text-sm tracking-[0.22em] uppercase solo-glow-text pt-1">
                  Arise.
                </p>
              </div>
            </div>
          `
              : `
            <!-- AUTHENTIC SOLO LEVELING HOLOGRAPHIC "QUEST INFO" WINDOW (100% Serious) -->
            <div class="w-full max-w-[348px] solo-holo-wrap">
              ${renderSoloHoloBrackets()}
              <div class="solo-holo-panel px-5 py-6 text-center space-y-5">
                <!-- [ ! ] [ QUEST INFO ] -->
                <div class="relative z-10 flex items-center justify-center gap-2.5">
                  <div class="w-8 h-8 rounded-full border-[1.5px] border-cyan-100/90 flex items-center justify-center font-display font-extrabold text-[15px] solo-glow-text shadow-[0_0_12px_rgba(0,216,255,0.55)]">
                    !
                  </div>
                  <div class="solo-quest-title-box px-5 py-1.5">
                    <span class="font-display text-[14px] font-bold tracking-[0.2em] solo-glow-text">QUEST INFO</span>
                  </div>
                </div>

                <!-- Arrival Line -->
                <div class="relative z-10 text-[12px] text-cyan-50/92 tracking-wide leading-relaxed">
                  [${arrivalLabel}: ${escapeHtml(currentNode.title)} has arrived.]
                </div>

                <!-- GOAL (Underlined Neon Glow) -->
                <div class="relative z-10">
                  <div class="solo-goal-heading text-[15px]">GOAL</div>
                </div>

                <!-- Single Active Quest Objective Row -->
                <div class="relative z-10 space-y-2.5 px-1">
                  <div onclick="${
                    currentNode.type === 'portal'
                      ? `window.QuestApp.enterBonusPortal('${currentNode.projectId}')`
                      : `window.QuestApp.openNodeModal('${currentNode.id}')`
                  }" class="cursor-pointer flex items-center justify-between gap-3 text-left py-2.5 border-y border-cyan-200/20 hover:border-cyan-300/45 transition-colors">
                    <div class="min-w-0 flex-1">
                      <div class="text-[14px] font-semibold text-white leading-snug solo-glow-text">
                        ${escapeHtml(currentNode.title)}
                      </div>
                      <div class="font-mono text-[11px] text-sky-200/80 mt-1">
                        ${currentNode.startTime} – ${currentNode.endTime} Uhr • ${currentNode.durationMinutes} Min
                      </div>
                    </div>
                    <div class="flex items-center gap-2.5 flex-shrink-0 font-mono text-[12px] text-cyan-100">
                      <span>${goalCounter}</span>
                      <span class="solo-checkbox"></span>
                    </div>
                  </div>

                  ${
                    isBoss && hpTotal > 30
                      ? `
                    <div class="space-y-1 text-left">
                      <div class="flex justify-between font-mono text-[10px] text-sky-200/80">
                        <span>BOSS HP</span>
                        <span>${hpRem} / ${hpTotal} HP</span>
                      </div>
                      <div class="w-full h-1.5 bg-slate-950/90 border border-cyan-400/35 overflow-hidden">
                        <div class="h-full bg-gradient-to-r from-cyan-400 to-blue-500 shadow-[0_0_8px_#00e5ff]" style="width: ${100 - hpPct}%"></div>
                      </div>
                    </div>
                  `
                      : ''
                  }
                </div>

                <!-- Dramatic / Hustler Motivation Quote -->
                <div class="relative z-10 pt-1 px-2">
                  <p class="font-lore text-[13.5px] italic tracking-wide text-sky-100/85 leading-snug">
                    „${escapeHtml(quote)}“
                  </p>
                </div>

                <!-- Sleek System Action Buttons -->
                <div class="relative z-10 flex items-center gap-2 pt-1">
                  ${
                    currentNode.type === 'portal'
                      ? `
                    <button onclick="window.QuestApp.enterBonusPortal('${currentNode.projectId}')" class="flex-1 btn-3d btn-3d-violet py-2.5 px-3 text-[11px] font-display font-bold tracking-wider">
                      GATE BETRETEN
                    </button>
                  `
                      : currentNode.type === 'event'
                      ? `
                    <button onclick="window.QuestApp.openNodeModal('${currentNode.id}')" class="solo-chip-btn py-2.5 px-3 rounded text-[11px] font-display font-bold tracking-wider">
                      INFO
                    </button>
                    <button onclick="window.QuestApp.toggleEventComplete('${currentNode.eventId}')" class="flex-1 btn-3d btn-3d-sky py-2.5 px-3 text-[11px] font-display font-bold tracking-wider">
                      BESTÄTIGEN
                    </button>
                  `
                      : isBoss && hpRem > 30
                      ? `
                    <button onclick="window.QuestApp.openNodeModal('${currentNode.id}')" class="solo-chip-btn py-2.5 px-2.5 rounded text-[10.5px] font-display font-bold tracking-wider">
                      TIMER
                    </button>
                    <button onclick="window.QuestApp.attackBossStage('${currentNode.id}')" class="solo-chip-btn py-2.5 px-2.5 rounded text-[10.5px] font-display font-bold tracking-wider !border-amber-300/60 !text-amber-200">
                      -30 HP
                    </button>
                    <button onclick="window.QuestApp.completeNode('${currentNode.id}')" class="flex-1 btn-3d btn-3d-sky py-2.5 px-2.5 text-[10.5px] font-display font-bold tracking-wider">
                      CLEAR
                    </button>
                  `
                      : `
                    <button onclick="window.QuestApp.openNodeModal('${currentNode.id}')" class="solo-chip-btn py-2.5 px-3.5 rounded text-[11px] font-display font-bold tracking-wider">
                      TIMER
                    </button>
                    <button onclick="window.QuestApp.completeNode('${currentNode.id}')" class="flex-1 btn-3d btn-3d-sky py-2.5 px-3.5 text-[11px] font-display font-bold tracking-wider">
                      ABSCHLIESSEN
                    </button>
                  `
                  }
                </div>

                <!-- Classic Subtle System Warning -->
                <div class="relative z-10 font-mono text-[9.5px] tracking-wider text-sky-300/55 uppercase pt-1">
                  CAUTION: Unfinished quests delay rank ascension.
                </div>
              </div>
            </div>
          `
          }

          <!-- Compact Glowing System Chips below Quest Info: System-Shop & Dungeon -->
          <div class="w-full max-w-[348px] grid grid-cols-2 gap-2.5 mt-5 relative z-10">
            <button onclick="window.QuestApp.openToadShop('${day.dateStr}')" class="solo-chip-btn rounded-lg py-2 px-3 flex items-center justify-between text-[11px]">
              <span class="flex items-center gap-1.5 font-display font-bold tracking-wider text-[10px]">
                ${UI_ICONS.shop('w-3.5 h-3.5 text-cyan-300')}
                <span>SHOP</span>
              </span>
              <span class="font-mono text-[10px] ${
                shopNode && shopNode.unlocked ? 'text-cyan-200' : 'text-slate-400'
              }">${shopNode ? (shopNode.unlocked ? 'OPEN' : 'LOCKED') : 'INFO'}</span>
            </button>

            <button onclick="window.QuestApp.setWorldView('bonus')" class="solo-chip-btn rounded-lg py-2 px-3 flex items-center justify-between text-[11px]">
              <span class="flex items-center gap-1.5 font-display font-bold tracking-wider text-[10px]">
                ${UI_ICONS.portal('w-3.5 h-3.5 text-indigo-300')}
                <span>DUNGEON</span>
              </span>
              <span class="font-mono text-[10px] text-indigo-200">${openDungeonCount} OFFEN</span>
            </button>
          </div>

          <!-- Subtle Link to Calendar (Grind-Log) for full day overview -->
          <button onclick="window.QuestApp.setTab('calendar')" class="mt-3.5 font-mono text-[10.5px] text-sky-300/75 hover:text-cyan-200 tracking-wide transition-colors cursor-pointer relative z-10">
            PROGRESS [${doneCount}/${totalCount}] • ALLE QUESTS IM GRIND-LOG →
          </button>
        </div>
      </div>
    `;
  }

  // Render the Continuous Bonus World (Paper Mario Craft theme)
  function renderBonusWorldView(day, info) {
    const themeIdx = (state.bonusWorldIndex || 0) % BONUS_WORLD_THEMES.length;
    const theme = BONUS_WORLD_THEMES[themeIdx];
    const currentEraLogs = (state.bonusLog || []).filter(
      (e) => (e.worldIndex || 0) === (state.bonusWorldIndex || 0)
    );

    const todayOpenSessions = (day.nodes || []).filter(
      (n) => n.type === 'project' && !n.completed
    );
    const weekOpenSessions = [];
    currentSchedule.weekDays.forEach((d, dIdx) => {
      const dInfo = formatGermanDate(d.dateStr, dIdx);
      (d.nodes || []).forEach((n) => {
        if (n.type === 'project' && !n.completed) {
          weekOpenSessions.push({ ...n, dayLabel: dInfo.shortDay, dayIndex: dIdx });
        }
      });
    });

    const activeSessions = todayOpenSessions.length > 0 ? todayOpenSessions : weekOpenSessions;
    const xOffsets = [0, -48, 48, -42, 44, -36, 40];

    return `
      <div class="pb-4">
        <div class="paper-map-canvas p-4 min-h-[540px] text-white" style="background: ${theme.skyGrad};">
          <div class="paper-grain-overlay"></div>
          <div class="paper-studio-vignette"></div>
          <div class="absolute top-12 left-4 text-lg opacity-70 pointer-events-none paper-sticker">✨</div>
          <div class="absolute top-14 right-5 text-xl opacity-75 pointer-events-none paper-sticker">🪐</div>
          <div class="absolute bottom-24 left-5 text-lg opacity-70 pointer-events-none paper-sticker">☄️</div>
          <div class="absolute bottom-12 right-5 text-lg opacity-70 pointer-events-none paper-sticker">🌟</div>

          <div class="relative z-10 flex flex-col items-center space-y-3 py-1">
            <div class="px-3.5 py-1 rounded-full bg-black/30 border border-white/35 text-[11px] font-display font-semibold tracking-wide text-purple-100">
              ${theme.icon} Bonuswelt ${(state.bonusWorldIndex || 0) + 1}: ${theme.name}
            </div>

            ${
              currentEraLogs.length === 0
                ? ''
                : currentEraLogs
                    .map((entry, idx) => {
                      const shift = xOffsets[idx % xOffsets.length];
                      if (entry.type === 'milestone_complete') {
                        return `
                          <div class="flex flex-col items-center" style="transform: translateX(${shift}px)">
                            <div class="w-1.5 h-4 bg-white/70 rounded-full -mt-2 mb-1"></div>
                            <div class="node-monument px-3 py-1.5 rounded-2xl text-center max-w-[220px] border-2 border-white">
                              <div class="text-sm leading-none">🏆🚩</div>
                              <div class="text-[11px] font-black mt-0.5">${escapeHtml(entry.milestoneTitle || entry.projectTitle)}</div>
                            </div>
                          </div>
                        `;
                      }
                      return `
                        <div class="flex flex-col items-center" style="transform: translateX(${shift}px)">
                          <div class="w-1.5 h-3.5 bg-blue-300/75 rounded-full -mt-2 mb-1"></div>
                          <div class="paper-dot-btn paper-dot-blue pointer-events-none" title="${escapeHtml(entry.label)}"></div>
                        </div>
                      `;
                    })
                    .join('')
            }

            <div class="w-full pt-2 flex flex-col items-center space-y-4">
              ${
                activeSessions.length === 0
                  ? `
                <div class="bg-black/25 backdrop-blur-xs border-2 border-white/30 rounded-2xl p-4 text-center max-w-xs mt-8">
                  <div class="text-2xl mb-1">🎉</div>
                  <div class="text-xs font-extrabold">Alle eingeplanten Projekt-Sessions für diese Woche sind geschafft!</div>
                </div>
              `
                  : activeSessions
                      .map((sess, sIdx) => {
                        const shift = xOffsets[(currentEraLogs.length + sIdx) % xOffsets.length];
                        const isCurrent = sIdx === 0;
                        const isNext = sIdx === 1;
                        return `
                          <div ${isCurrent ? 'id="overworld-current-node"' : ''} class="flex flex-col items-center" style="transform: translateX(${shift}px)">
                            ${sIdx > 0 || currentEraLogs.length > 0 ? '<div class="w-1.5 h-4 bg-white/60 rounded-full -mt-3 mb-1"></div>' : ''}
                            <div class="relative flex items-center justify-center">
                              ${
                                isCurrent
                                  ? `<div class="absolute -top-9 left-1/2 -translate-x-1/2 z-30">${renderPaperHeroCutout()}</div>`
                                  : ''
                              }
                              <button onclick="window.QuestApp.openNodeModal('${sess.id}', ${sess.dayIndex != null ? sess.dayIndex : state.selectedDayIndex})" class="paper-dot-btn paper-dot-red ${isCurrent ? 'paper-dot-current' : ''}">
                                ${isCurrent ? '<span class="current-focus-ring"></span>' : ''}
                              </button>
                            </div>
                            ${
                              isCurrent || isNext
                                ? `
                              <div onclick="window.QuestApp.openNodeModal('${sess.id}', ${sess.dayIndex != null ? sess.dayIndex : state.selectedDayIndex})" class="paper-signpost mt-2 cursor-pointer px-3 py-1.5 rounded-xl max-w-[235px] text-center ${
                                isCurrent ? 'ring-2 ring-amber-300 shadow-lg' : 'opacity-90'
                              }">
                                <div class="text-[11px] font-extrabold ${isCurrent ? 'text-amber-700' : 'text-stone-500'}">
                                  ${isCurrent ? '▶ AKTUELL' : 'NÄCHSTES'} • ${sess.dayLabel ? sess.dayLabel + ' ' : ''}${sess.startTime}–${sess.endTime}
                                </div>
                                <div class="text-xs font-black text-stone-900 mt-0.5">${escapeHtml(sess.title)}</div>
                                <div class="text-[11px] text-stone-600 font-bold">${escapeHtml(sess.projectTitle || '')}</div>
                              </div>
                            `
                                : ''
                            }
                          </div>
                        `;
                      })
                      .join('')
              }
            </div>
          </div>
        </div>
      </div>
    `;
  }

  // TAB 1: OVERWORLD MAP (Dispatches across Paper Mario Craft / Legend of Zelda / Solo Leveling)
  function renderOverworldTab() {
    const day = currentSchedule.weekDays[state.selectedDayIndex] || currentSchedule.weekDays[0];
    const info = formatGermanDate(day.dateStr, state.selectedDayIndex);
    const themeId = getActiveThemeId();

    if (themeId === 'zelda') {
      return state.worldView === 'bonus'
        ? renderZeldaBonusWorld(day, info)
        : renderZeldaOverworld(day, info);
    }

    if (themeId === 'solo') {
      return state.worldView === 'bonus'
        ? renderSoloBonusWorld(day)
        : renderSoloOverworld(day);
    }

    // Default Theme: Paper Mario Craft Diorama
    const biome = WORLD_BIOMES[state.selectedDayIndex % WORLD_BIOMES.length];
    if (state.worldView === 'bonus') {
      return renderBonusWorldView(day, info);
    }

    const displayNodes = buildDayOverworldDisplayNodes(day);
    const { currentIdx, nextIdx } = findCurrentAndNextIndices(displayNodes);
    const hasPhoto = Boolean(biome.photoBg);
    const xNumericOffsets = [0, -52, 50, -46, 52, -42, 40, -36];

    return `
      <div class="pb-4">
        <!-- PAPER MARIO CRAFT DIORAMA OVERWORLD CANVAS (Vertical Top-to-Bottom Scroll) -->
        <div class="paper-map-canvas ${hasPhoto ? 'paper-photo-canvas' : ''} min-h-[560px]" style="${
          hasPhoto
            ? `background-image: url('${biome.photoBg}'); background-color: #7ea86d;`
            : `background: ${biome.paperCanvasBg};`
        }">
          ${hasPhoto ? '' : '<div class="paper-grain-overlay"></div><div class="paper-studio-vignette"></div>'}

          <!-- TOP HORIZON -->
          ${
            hasPhoto
              ? `
            <div class="relative z-10 h-40 pointer-events-none flex items-end justify-start p-3">
              <div class="px-3 py-1 rounded-full text-[11px] font-display font-semibold text-stone-900 shadow-md" style="background: rgba(255, 251, 235, 0.94); border: 1.5px solid rgba(107, 63, 25, 0.45);">
                ${biome.icon} ${biome.name} • ${info.dayMonth}
              </div>
            </div>
          `
              : `
            <div class="relative z-10 pointer-events-none">
              ${renderPaperTopDiorama(biome)}
              <div class="absolute bottom-2 left-3 px-3 py-1 rounded-full text-[11px] font-display font-semibold text-stone-900 shadow-md" style="background: rgba(255, 251, 235, 0.94); border: 1.5px solid rgba(107, 63, 25, 0.45);">
                ${biome.icon} ${biome.name} • ${info.dayMonth}
              </div>
            </div>
          `
          }

          ${
            day.isShielded
              ? `
            <div class="mx-4 my-10 paper-plaque paper-tape rounded-3xl p-5 text-center relative z-20">
              <div class="text-4xl mb-2">🛡️</div>
              <h3 class="text-base font-bold text-stone-800">Notfall-Schild schützt diese Welt!</h3>
              <p class="text-xs text-stone-600 mt-1 leading-relaxed">
                Alle offenen Aufgaben wurden schuldfrei auf die restlichen Welten der Woche verteilt.
              </p>
              <button onclick="window.QuestApp.toggleShield('${day.dateStr}')" class="mt-3 btn-3d btn-3d-sky px-3.5 py-1.5 rounded-xl text-xs font-extrabold">
                Schild wieder aufheben
              </button>
            </div>
          `
              : displayNodes.length === 0
              ? `
            <div class="relative z-10 px-4 py-6 flex flex-col items-center space-y-5">
              ${hasPhoto ? '' : renderPaperSideProps(biome, 0)}
              <div class="paper-plaque paper-tape rounded-2xl p-5 text-center max-w-xs relative z-20 mt-6">
                <div class="text-3xl mb-1.5">${biome.icon}</div>
                <h3 class="text-sm font-bold text-stone-900">Deine ${biome.name}-Welt ist bereit!</h3>
                <p class="text-xs text-stone-600 mt-1 leading-relaxed">
                  Noch keine Aufgaben oder Termine für diesen Tag. Trage dein erstes Level ein – die Papierwelt baut deinen Weg automatisch!
                </p>
                <button onclick="window.QuestApp.setTab('add')" class="mt-3 btn-3d btn-3d-emerald px-4 py-2 rounded-xl text-xs font-extrabold">
                  + Erste Aufgabe / Termin eintragen
                </button>
              </div>
              <div class="relative w-full h-24 pointer-events-none">
                ${hasPhoto ? '' : renderPaperSideProps(biome, 1)}
              </div>
            </div>
          `
              : `
            <div class="relative z-10 flex flex-col items-center px-3 pb-7 -mt-1">
              ${displayNodes
                .map((node, i) => {
                  const currX = xNumericOffsets[i % xNumericOffsets.length];
                  const prevX = i === 0 ? 0 : xNumericOffsets[(i - 1) % xNumericOffsets.length];
                  const isCurrent = i === currentIdx;
                  const isNext = i === nextIdx;
                  const showCard = isCurrent || isNext;
                  const isDone = Boolean(node.completed);

                  const dotColorClass = isDone ? 'paper-dot-blue' : 'paper-dot-red';
                  const landmarkSvg = renderMapLandmarkBesideNode(node);
                  const landmarkOnLeft = currX >= 0;

                  const hpPct =
                    (node.type === 'boss' || node.type === 'hard') && node.hpTotal
                      ? Math.round((node.hpRemaining / node.hpTotal) * 100)
                      : 0;

                  const svgStartX = 150 + prevX;
                  const svgEndX = 150 + currX;
                  const showRiverBridge =
                    !biome.hasPhotoRiver &&
                    displayNodes.length >= 3 &&
                    i === Math.max(1, Math.floor(displayNodes.length / 2));
                  const segHeight = showRiverBridge ? 66 : isCurrent ? 56 : 42;
                  const svgMidY = Math.round(segHeight / 2);

                  const clickAction =
                    node.type === 'shop'
                      ? `window.QuestApp.openToadShop('${day.dateStr}')`
                      : node.type === 'portal'
                      ? `window.QuestApp.enterBonusPortal('${node.projectId}')`
                      : `window.QuestApp.openNodeModal('${node.id}')`;

                  return `
                    <div class="w-full flex justify-center -my-1 relative">
                      ${!hasPhoto && i % 2 === 0 ? renderPaperSideProps(biome, i) : ''}
                      <svg width="300" height="${segHeight}" viewBox="0 0 300 ${segHeight}" class="overflow-visible pointer-events-none relative z-10 drop-shadow-[0_3px_4px_rgba(30,20,10,0.22)]">
                        ${
                          showRiverBridge
                            ? `
                          <path d="M -50 34 Q 75 22, 150 34 T 350 34" fill="none" stroke="#ffffff" stroke-width="24" opacity="0.85"/>
                          <path d="M -50 34 Q 75 22, 150 34 T 350 34" fill="none" stroke="${biome.waterColor}" stroke-width="18"/>
                          <path d="M -50 34 Q 75 22, 150 34 T 350 34" fill="none" stroke="#e0f2fe" stroke-width="5" stroke-dasharray="10 12" opacity="0.8"/>
                        `
                            : ''
                        }
                        <polyline points="${svgStartX},0 ${svgStartX},${svgMidY} ${svgEndX},${svgMidY} ${svgEndX},${segHeight}"
                          fill="none" stroke="#ffffff" stroke-width="20" stroke-linejoin="round" stroke-linecap="square" opacity="0.92"/>
                        <polyline points="${svgStartX},0 ${svgStartX},${svgMidY} ${svgEndX},${svgMidY} ${svgEndX},${segHeight}"
                          fill="none" stroke="${isDone ? '#1e40af' : biome.roadBorder}" stroke-width="15" stroke-linejoin="round" stroke-linecap="square"/>
                        <polyline points="${svgStartX},0 ${svgStartX},${svgMidY} ${svgEndX},${svgMidY} ${svgEndX},${segHeight}"
                          fill="none" stroke="${isDone ? '#93c5fd' : biome.roadFill}" stroke-width="10" stroke-linejoin="round" stroke-linecap="square"/>
                        <polyline points="${svgStartX},0 ${svgStartX},${svgMidY} ${svgEndX},${svgMidY} ${svgEndX},${segHeight}"
                          fill="none" stroke="${biome.roadShine}" stroke-width="2.5" stroke-dasharray="9 7" stroke-linejoin="round" opacity="0.82"/>
                        ${
                          showRiverBridge
                            ? `
                          <g class="paper-sticker">
                            <rect x="${svgEndX - 22}" y="20" width="44" height="24" rx="3" fill="#b45309" stroke="#fffbeb" stroke-width="2"/>
                            <line x1="${svgEndX - 12}" y1="20" x2="${svgEndX - 12}" y2="44" stroke="#fef3c7" stroke-width="1.8"/>
                            <line x1="${svgEndX}" y1="20" x2="${svgEndX}" y2="44" stroke="#fef3c7" stroke-width="1.8"/>
                            <line x1="${svgEndX + 12}" y1="20" x2="${svgEndX + 12}" y2="44" stroke="#fef3c7" stroke-width="1.8"/>
                          </g>
                        `
                            : ''
                        }
                      </svg>
                    </div>

                    <div ${isCurrent ? 'id="overworld-current-node"' : ''} class="flex flex-col items-center relative z-20 ${isCurrent ? 'pt-6' : ''}" style="transform: translateX(${currX}px)">
                      <div class="relative flex items-center justify-center">
                        ${
                          landmarkSvg
                            ? `<div class="absolute top-1/2 -translate-y-1/2 ${
                                landmarkOnLeft ? 'right-full mr-2.5' : 'left-full ml-2.5'
                              } z-10">${landmarkSvg}</div>`
                            : ''
                        }
                        ${
                          isCurrent
                            ? `<div class="absolute -top-10 left-1/2 -translate-x-1/2 z-30">${renderPaperHeroCutout()}</div>`
                            : ''
                        }
                        <button onclick="${clickAction}" aria-label="${escapeHtml(node.title)}" class="paper-dot-btn ${dotColorClass} ${
                          isCurrent ? 'paper-dot-current' : ''
                        }">
                          ${isCurrent ? '<span class="current-focus-ring"></span>' : ''}
                        </button>
                      </div>

                      ${
                        showCard
                          ? `
                        <div onclick="${clickAction}" class="paper-signpost mt-2 cursor-pointer px-3 py-1.5 rounded-xl max-w-[238px] text-center transition-transform hover:scale-[1.02] ${
                            isCurrent
                              ? 'ring-2 ring-amber-300 shadow-lg border-amber-700'
                              : 'opacity-90 scale-[0.94]'
                          }">
                          <div class="flex items-center justify-center gap-1.5 text-[10.5px] font-extrabold flex-wrap">
                            <span class="px-1.5 py-0.2 rounded ${
                              isCurrent
                                ? 'bg-red-600 text-white'
                                : 'bg-stone-200 text-stone-700'
                            }">${isCurrent ? '▶ AKTUELL' : 'NÄCHSTES'}</span>
                            ${
                              node.type !== 'shop'
                                ? `<span class="text-stone-600 font-mono">${node.startTime}–${node.endTime}</span>`
                                : '<span class="text-amber-800">Toad-Basar</span>'
                            }
                          </div>
                          <div class="font-display text-[12.5px] font-semibold text-stone-900 mt-0.5 leading-snug">
                            ${escapeHtml(node.title)}
                          </div>
                          ${
                            isCurrent && (node.type === 'boss' || node.type === 'hard') && !node.completed && node.hpTotal
                              ? `
                            <div class="w-full h-1.5 bg-rose-200 rounded-full overflow-hidden mt-1.5">
                              <div class="h-full bg-gradient-to-r from-rose-500 to-amber-500 rounded-full" style="width: ${hpPct}%"></div>
                            </div>
                          `
                              : ''
                          }
                          ${
                            node.type === 'shop'
                              ? `<div class="text-[11px] font-bold ${
                                  node.unlocked ? 'text-emerald-700' : 'text-amber-800'
                                } mt-0.5">${
                                  node.unlocked ? '✨ Tippe zum Einkaufen' : '🔒 Level davor abschließen'
                                }</div>`
                              : ''
                          }
                          ${
                            node.type === 'portal'
                              ? `<div class="text-[11px] font-bold text-purple-800 mt-0.5">🌀 ${node.sessionsCount}× Session in Bonuswelt</div>`
                              : ''
                          }
                        </div>
                      `
                          : ''
                      }
                    </div>
                  `;
                })
                .join('')}

              <div class="flex flex-col items-center pt-1 relative w-full">
                <svg width="140" height="62" viewBox="0 0 180 84" class="overflow-visible paper-sticker">
                  <polyline points="90,0 90,62" fill="none" stroke="#ffffff" stroke-width="18"/>
                  <polyline points="90,0 90,62" fill="none" stroke="${biome.roadBorder}" stroke-width="14"/>
                  <polyline points="90,0 90,62" fill="none" stroke="${biome.roadFill}" stroke-width="8"/>
                  <rect x="34" y="60" width="22" height="18" rx="2" fill="#d97706" stroke="#ffffff" stroke-width="2"/>
                  <rect x="56" y="46" width="22" height="32" rx="2" fill="#f59e0b" stroke="#ffffff" stroke-width="2"/>
                  <rect x="78" y="54" width="32" height="24" rx="3" fill="#b45309" stroke="#ffffff" stroke-width="2"/>
                  <line x1="94" y1="10" x2="94" y2="54" stroke="#fef08a" stroke-width="4.5" stroke-linecap="round"/>
                  <circle cx="94" cy="8" r="6" fill="#fde047" stroke="#ffffff" stroke-width="2"/>
                  <polygon points="97,12 146,21 97,31" fill="#10b981" stroke="#ffffff" stroke-width="2.2"/>
                  <text x="114" y="25" font-size="11" fill="#fff" font-weight="bold">★</text>
                </svg>
                <div class="px-3 py-1 rounded-full text-[11px] font-display font-semibold text-stone-900 -mt-1 shadow-sm" style="background: rgba(255, 251, 235, 0.94); border: 1.5px solid rgba(107, 63, 25, 0.45);">
                  🏁 Feierabend ab ${currentSchedule.ambition.workEndHour}:00 Uhr
                </div>
              </div>
            </div>
          `
          }
        </div>
      </div>
    `;
  }

  // TAB 2: CALENDAR & GOOGLE CALENDAR SYNC (All Tasks, Events & Bonuswelt Sessions)
  function renderCalendarTab() {
    const day = currentSchedule.weekDays[state.selectedDayIndex] || currentSchedule.weekDays[0];
    const info = formatGermanDate(day.dateStr, state.selectedDayIndex);
    const themeId = getActiveThemeId();
    const isSolo = themeId === 'solo';
    const isZelda = themeId === 'zelda';
    const calView = uiState.calendarView === 'week' ? 'week' : 'day';
    const lastWeekDate = currentSchedule.weekDays[currentSchedule.weekDays.length - 1]?.dateStr || state.todayStr;

    function renderCalendarRow(n, dIdx) {
      const gcalUrl = window.QuestScheduler.createGoogleCalendarUrl(n);
      const typeBadge =
        n.type === 'boss'
          ? isSolo
            ? 'BOSS RAID'
            : isZelda
            ? 'Schloss-Boss'
            : '🏰 Tages-Boss'
          : n.type === 'hard'
          ? isSolo
            ? 'HIGH-RANK'
            : isZelda
            ? 'Schwere Prüfung'
            : '⚔️ Fokus-Level'
          : n.type === 'project'
          ? isSolo
            ? 'DUNGEON'
            : isZelda
            ? 'Schrein-Session'
            : '🌀 Bonuswelt'
          : n.type === 'campfire'
          ? isSolo
            ? 'RECOVERY'
            : '🏕️ Pause'
          : n.type === 'event'
          ? isSolo
            ? 'FIXED'
            : '📅 Termin'
          : isSolo
          ? 'DAILY'
          : '⭐ Aufgabe';

      const borderCol =
        n.type === 'boss' || n.type === 'hard'
          ? 'border-l-4 border-l-rose-500 bg-rose-50/40'
          : n.type === 'project'
          ? 'border-l-4 border-l-purple-500 bg-purple-50/40'
          : n.type === 'campfire'
          ? 'border-l-4 border-l-teal-500 bg-teal-50/40'
          : n.type === 'event'
          ? 'border-l-4 border-l-blue-500 bg-blue-50/40'
          : 'border-l-4 border-l-emerald-500 bg-slate-50';

      return `
        <div class="solo-timeline-row p-2.5 rounded-xl border border-slate-200 ${borderCol} flex items-center justify-between gap-2">
          <div onclick="window.QuestApp.openNodeModal('${n.id}', ${dIdx})" class="cursor-pointer flex-1 min-w-0">
            <div class="flex items-center gap-1.5 text-xs font-bold text-slate-600 flex-wrap">
              <span class="font-mono text-[11px]">${n.startTime} – ${n.endTime}</span>
              <span class="px-1.5 py-0.2 rounded text-[10px] bg-white border border-slate-200 text-slate-700">${typeBadge}</span>
              ${
                n.isFixedTime
                  ? `<span class="px-1.5 py-0.2 rounded text-[10px] bg-sky-100 text-sky-800">Fix</span>`
                  : ''
              }
              ${
                n.completed
                  ? `<span class="px-1.5 py-0.2 rounded text-[10px] bg-emerald-100 text-emerald-800">✓</span>`
                  : ''
              }
              ${
                n.hasOverlapWarning
                  ? `<span class="px-1.5 py-0.2 rounded text-[10px] bg-rose-100 text-rose-700 font-extrabold">⚠️ Zeitkonflikt</span>`
                  : ''
              }
            </div>
            <div class="text-xs font-extrabold text-slate-800 mt-0.5 truncate ${
              n.completed ? 'line-through opacity-55' : ''
            }">
              ${escapeHtml(n.title)}
            </div>
            ${
              n.type === 'project' && n.projectTitle
                ? `<div class="text-[10.5px] font-semibold text-purple-700 truncate">Projekt: ${escapeHtml(n.projectTitle)}</div>`
                : ''
            }
          </div>
          <a href="${gcalUrl}" target="_blank" rel="noopener" class="px-2 py-1 rounded-lg bg-white border border-slate-200 text-[11px] font-bold text-blue-600 flex-shrink-0" title="Einzeln in Google Kalender öffnen">
            GCal ↗
          </a>
        </div>
      `;
    }

    const visibleNodes =
      calView === 'week'
        ? currentSchedule.weekDays.flatMap((d) => d.nodes || [])
        : day.nodes || [];
    const evCount = visibleNodes.filter((n) => n.type === 'event').length;
    const taskCount = visibleNodes.filter(
      (n) => n.type === 'task' || n.type === 'hard' || n.type === 'boss'
    ).length;
    const bonusCount = visibleNodes.filter((n) => n.type === 'project').length;

    const unscheduledAll = [
      ...(currentSchedule.overflowTasks || []).map((t) => ({
        title: t.title,
        isBonus: Boolean(t.isProjectStage),
        meta: `${t.effectiveDuration || t.durationMinutes || 30} Min${t.deadline ? ' • bis ' + t.deadline : ''}`
      })),
      ...(currentSchedule.unscheduledProjectSessions || []).map((s) => ({
        title: s.title,
        isBonus: true,
        meta: `${s.projectTitle || 'Bonuswelt'} • ${s.effectiveDuration || s.durationMinutes || 60} Min`
      }))
    ];

    const futureItems = [
      ...(state.events || [])
        .filter((ev) => ev.date && ev.date > lastWeekDate)
        .map((ev) => ({
          sortKey: ev.date + ' ' + (ev.startTime || '00:00'),
          date: ev.date,
          time: `${ev.startTime || ''}${ev.endTime ? '–' + ev.endTime : ''}`,
          title: ev.title,
          badge: '📅 Termin'
        })),
      ...(state.tasks || [])
        .filter((t) => !t.completed && !t.archived && (t.fixedDate || t.deadline) > lastWeekDate && t.fixedStartTime)
        .map((t) => ({
          sortKey: (t.fixedDate || t.deadline) + ' ' + (t.fixedStartTime || '00:00'),
          date: t.fixedDate || t.deadline,
          time: `${t.fixedStartTime}${t.fixedEndTime ? '–' + t.fixedEndTime : ''}`,
          title: t.title,
          badge: '⭐ Aufgabe (Fix)'
        }))
    ].sort((a, b) => a.sortKey.localeCompare(b.sortKey));

    const calInner = `
        ${
          isSolo
            ? `
          <!-- Hustler-Mode Grind-Log Banner (lets the legendary Jin-Woo chin meme shine clearly!) -->
          <div class="px-3.5 pt-48 pb-3 rounded-xl flex items-end justify-between gap-2" style="background: linear-gradient(180deg, rgba(2,7,18,0) 0%, rgba(2,7,18,0.12) 55%, rgba(2,7,18,0.82) 100%); border: 1px solid rgba(56,189,248,0.32);">
            <div>
              <div class="font-display text-[9.5px] tracking-[0.18em] text-cyan-300 uppercase whitespace-nowrap">HUSTLER-MODUS • ${getHunterRank(state.level)} → S-RANK</div>
              <h3 class="font-display text-base font-bold text-white solo-glow-text mt-0.5">GRIND-LOG</h3>
              <p class="font-lore italic text-[12px] text-sky-100/95">„Lock in. Während andere scrollen, schärfst du deinen Zeitplan.“</p>
            </div>
            <span class="font-mono text-[10px] px-2 py-1 rounded bg-cyan-500/25 border border-cyan-400/60 text-cyan-100 flex-shrink-0">${info.dayMonth}</span>
          </div>
        `
            : ''
        }

        <!-- Complete Schedule Card (Tag / Ganze Woche – inkl. Termine, Aufgaben & Bonuswelt!) -->
        <div class="bg-white rounded-2xl p-3.5 border-2 border-slate-200 shadow-sm">
          <div class="flex items-center justify-between mb-2.5 gap-2">
            <div class="min-w-0">
              <h3 class="text-sm font-extrabold text-slate-800 truncate">
                ${
                  calView === 'week'
                    ? isSolo
                      ? 'WOCHEN-GRIND (ALLE 7 TAGE)'
                      : isZelda
                      ? 'Wochen-Chronik (7 Tage)'
                      : '🗓️ Wochen-Zeitplan (7 Tage)'
                    : isSolo
                    ? `TAGES-QUESTS: ${info.fullDay}`
                    : isZelda
                    ? `Chronik: ${info.fullDay}`
                    : `🕒 Zeitplan: ${info.fullDay}`
                }
              </h3>
              <div class="text-[11px] font-semibold text-slate-500 mt-0.5 flex items-center gap-2 flex-wrap">
                <span>📅 ${evCount} Termine</span>
                <span>• ⭐ ${taskCount} Aufgaben</span>
                <span>• 🌀 ${bonusCount} ${isSolo ? 'Dungeon' : isZelda ? 'Schrein' : 'Bonuswelt'}</span>
              </div>
            </div>
            <button onclick="window.QuestApp.setTab('add')" class="px-2.5 py-1 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-700 text-xs font-extrabold flex-shrink-0">
              ${isSolo ? '+ Quest' : '+ Eintrag'}
            </button>
          </div>

          <!-- Tag / Ganze Woche Switch -->
          <div class="qd-segment mb-3">
            <button type="button" onclick="window.QuestApp.setCalendarView('day')" class="qd-seg-btn ${calView === 'day' ? 'is-active' : ''}">
              <span>${info.shortDay} (${info.dayMonth})</span>
            </button>
            <button type="button" onclick="window.QuestApp.setCalendarView('week')" class="qd-seg-btn ${calView === 'week' ? 'is-active' : ''}">
              <span>Ganze Woche (7 Tage)</span>
            </button>
          </div>

          ${
            calView === 'day'
              ? `
            <div class="space-y-2">
              ${
                day.nodes.length === 0
                  ? `<p class="text-xs text-slate-500 py-6 text-center">${
                      isSolo ? 'Noch keine Quests im Grind-Log für diesen Tag.' : 'Keine Einträge für diesen Tag.'
                    }</p>`
                  : day.nodes.map((n) => renderCalendarRow(n, state.selectedDayIndex)).join('')
              }
            </div>
          `
              : `
            <div class="space-y-3.5">
              ${currentSchedule.weekDays
                .map((wd, wIdx) => {
                  const wdInfo = formatGermanDate(wd.dateStr, wIdx);
                  return `
                    <div class="space-y-1.5">
                      <div class="flex items-center justify-between px-1 pb-1 border-b border-slate-200">
                        <span class="text-xs font-extrabold text-slate-800">${wdInfo.fullDay} (${wdInfo.dayMonth})</span>
                        <span class="text-[10.5px] font-mono text-slate-500">${
                          wd.isShielded ? '🛡️ Geschützt' : `${(wd.nodes || []).length} Einträge`
                        }</span>
                      </div>
                      ${
                        (wd.nodes || []).length === 0
                          ? `<p class="text-[11px] text-slate-400 italic px-1 py-1">Keine Termine, Aufgaben oder Bonuswelt-Sessions.</p>`
                          : `<div class="space-y-1.5">${wd.nodes.map((n) => renderCalendarRow(n, wIdx)).join('')}</div>`
                      }
                    </div>
                  `;
                })
                .join('')}
            </div>
          `
          }

          <!-- Feierabend-Cut Indicator in Calendar -->
          <div class="mt-3 pt-2.5 border-t border-dashed border-emerald-300/60 flex items-center justify-between text-xs font-extrabold text-emerald-800">
            <span>${isSolo ? '⚡ LOCK-OUT' : '🏁 Feierabend-Cut'} (${currentSchedule.ambition.name})</span>
            <span class="font-mono">ab ${currentSchedule.ambition.workEndHour}:00</span>
          </div>
        </div>

        ${
          unscheduledAll.length > 0
            ? `
          <div class="bg-white rounded-2xl p-3.5 border-2 border-amber-300 shadow-sm space-y-2">
            <div class="flex items-center justify-between">
              <h3 class="text-xs font-extrabold text-amber-900">⏳ Noch nicht eingeplant (${unscheduledAll.length})</h3>
              <span class="text-[10.5px] text-slate-500">Wochen-Pensum voll</span>
            </div>
            <div class="space-y-1.5">
              ${unscheduledAll
                .map(
                  (u) => `
                <div class="p-2 rounded-xl bg-amber-50/70 border border-amber-200 flex items-center justify-between gap-2 text-xs">
                  <div class="min-w-0 flex-1">
                    <div class="font-extrabold text-slate-800 truncate">${u.isBonus ? '🌀 ' : '⭐ '}${escapeHtml(u.title)}</div>
                    <div class="text-[11px] text-slate-500">${escapeHtml(u.meta)}</div>
                  </div>
                </div>
              `
                )
                .join('')}
            </div>
          </div>
        `
            : ''
        }

        ${
          futureItems.length > 0
            ? `
          <div class="bg-white rounded-2xl p-3.5 border-2 border-slate-200 shadow-sm space-y-2">
            <h3 class="text-xs font-extrabold text-slate-800">📆 Später geplant (nach dieser Woche: ${futureItems.length})</h3>
            <div class="space-y-1.5">
              ${futureItems
                .map(
                  (fi) => `
                <div class="p-2 rounded-xl bg-slate-50 border border-slate-200 flex items-center justify-between gap-2 text-xs">
                  <div class="min-w-0 flex-1">
                    <div class="flex items-center gap-1.5 text-[11px] font-mono text-slate-500">
                      <span>${fi.date}</span>
                      ${fi.time ? `<span>• ${fi.time}</span>` : ''}
                      <span class="px-1.5 rounded bg-white border border-slate-200 text-slate-700 font-sans text-[10px]">${fi.badge}</span>
                    </div>
                    <div class="font-extrabold text-slate-800 truncate mt-0.5">${escapeHtml(fi.title)}</div>
                  </div>
                </div>
              `
                )
                .join('')}
            </div>
          </div>
        `
            : ''
        }

        <!-- Google Calendar Sync Status Card -->
        <div class="bg-white rounded-2xl p-3.5 border-2 border-blue-200 shadow-sm">
          <div class="flex items-center justify-between gap-2">
            <div>
              <div class="flex items-center gap-1.5">
                <h3 class="text-sm font-extrabold text-slate-800">Kalender-Export & Import (.ics)</h3>
                <span class="px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-100 text-emerald-800">Bereit</span>
              </div>
              <p class="text-xs text-slate-500 mt-0.5">
                Termine blockieren Zeitfenster inkl. ${currentSchedule.ambition.eventBufferMinutes} Min Übergangspuffer.
              </p>
            </div>
          </div>

          <div class="grid grid-cols-2 gap-2 mt-3">
            <button onclick="window.QuestApp.exportICS()" class="btn-3d btn-3d-sky py-2 px-3 rounded-xl text-xs font-extrabold flex items-center justify-center gap-1.5">
              📤 Export (.ics)
            </button>
            <label class="btn-3d btn-3d-white py-2 px-3 rounded-xl text-xs font-extrabold flex items-center justify-center gap-1.5 cursor-pointer">
              📥 Import (.ics)
              <input type="file" accept=".ics" class="hidden" onchange="window.QuestApp.importICSFile(event)" />
            </label>
          </div>
        </div>

        <!-- Emergency Shield -->
        <div class="flex items-center justify-between gap-2 bg-white rounded-2xl p-3 border-2 border-slate-200 shadow-sm">
          <div>
            <div class="text-xs font-extrabold text-slate-800 flex items-center gap-1">
              🛡️ ${isSolo ? 'Taktischer Rückzug' : 'Notfall-Schild'} (${info.shortDay})
            </div>
            <p class="text-xs text-slate-500">
              Tag unvorhergesehen voll? Räume den Tag schuldfrei frei.
            </p>
          </div>
          <button onclick="window.QuestApp.toggleShield('${day.dateStr}')" class="btn-3d ${
      day.isShielded ? 'btn-3d-emerald' : 'btn-3d-sky'
    } px-3 py-1.5 rounded-xl text-xs font-extrabold flex-shrink-0">
            ${day.isShielded ? 'Aktiv ✓' : 'Freiräumen'}
          </button>
        </div>
    `;

    if (isSolo) {
      return `
        <div class="pb-6">
          <div class="solo-calendar-stage p-3 space-y-3">
            ${calInner}
          </div>
        </div>
      `;
    }

    return `<div class="space-y-3 pb-6">${calInner}</div>`;
  }

  // TAB 3: ADD TASK OR FIXED APPOINTMENT
  function renderAddTab() {
    const defaultDeadline =
      currentSchedule.weekDays[state.selectedDayIndex]?.dateStr || state.todayStr;
    const defaultEventDate = state.lastEventDate || defaultDeadline;

    return `
      <div class="space-y-3 pb-6">
        <!-- Form Mode Switcher -->
        <div class="bg-white rounded-2xl p-3.5 border-2 border-slate-200 shadow-sm">
          <h3 class="text-sm font-extrabold text-slate-800 mb-1">
            ➕ Neue Aufgabe eintragen
          </h3>
          <p class="text-xs text-slate-500 mb-3">
            Ohne Uhrzeit plant die App deine Aufgabe automatisch nach Wichtigkeit, Deadline und Biorhythmus ein. Mit Uhrzeit wird sie fest zu diesem Zeitpunkt eingetragen.
          </p>

          <form onsubmit="window.QuestApp.handleAddTask(event)" class="space-y-3">
            <div>
              <label class="block text-xs font-extrabold text-slate-700 mb-1">Aufgaben-Titel *</label>
              <input id="task-title" type="text" required placeholder="z. B. Steuererklärung, Einkaufen, Kapitel 4 lesen..." class="w-full px-3 py-2 rounded-xl border-2 border-slate-200 text-xs font-semibold focus:border-emerald-500 focus:outline-none" />
            </div>

            <div class="grid grid-cols-2 gap-2.5">
              <div>
                <label class="block text-xs font-extrabold text-slate-700 mb-1">Kategorie</label>
                <select id="task-category" class="w-full px-2.5 py-2 rounded-xl border-2 border-slate-200 text-xs font-semibold bg-white">
                  ${Object.values(window.QUESTDAY_DATA.categories)
                    .map(
                      (c) =>
                        `<option value="${c.id}">${c.icon} ${c.name}</option>`
                    )
                    .join('')}
                </select>
              </div>
              <div>
                <label class="block text-xs font-extrabold text-slate-700 mb-1">Geschätzte Dauer</label>
                <select id="task-duration" class="w-full px-2.5 py-2 rounded-xl border-2 border-slate-200 text-xs font-semibold bg-white">
                  <option value="20">20 Min (Schnelles Level)</option>
                  <option value="30" selected>30 Min (Standard Level)</option>
                  <option value="45">45 Min (Mittleres Level)</option>
                  <option value="60">60 Min (⚔️ Schweres Level)</option>
                  <option value="90">90 Min (⚔️ Großes Fokus-Level)</option>
                  <option value="120">120 Min (⚔️ Mega-Fokus-Level)</option>
                </select>
              </div>
            </div>

            <div class="grid grid-cols-2 gap-2.5">
              <div>
                <label class="block text-xs font-extrabold text-slate-700 mb-1">Wichtigkeit</label>
                <select id="task-importance" class="w-full px-2.5 py-2 rounded-xl border-2 border-slate-200 text-xs font-semibold bg-white">
                  <option value="normal">🟢 Normal</option>
                  <option value="high" selected>🟡 Wichtig</option>
                  <option value="critical">🔴 Sehr wichtig (Früh-Fokus!)</option>
                </select>
              </div>
              <div>
                <label class="block text-xs font-extrabold text-slate-700 mb-1">Zeit-Spielraum</label>
                <select id="task-tightness" class="w-full px-2.5 py-2 rounded-xl border-2 border-slate-200 text-xs font-semibold bg-white">
                  <option value="flexible">🌿 Flexibel in der Woche</option>
                  <option value="tight">⚡ Wenig Zeit / Dringend</option>
                </select>
              </div>
            </div>

            <div>
              <label class="block text-xs font-extrabold text-slate-700 mb-1">Datum / Deadline</label>
              <input id="task-deadline" type="date" value="${defaultDeadline}" class="w-full px-3 py-2 rounded-xl border-2 border-slate-200 text-xs font-semibold bg-white" />
            </div>

            <div class="p-2.5 rounded-xl bg-slate-50 border border-slate-200 space-y-1.5">
              <div class="flex items-center justify-between">
                <label class="text-xs font-extrabold text-slate-700">🕒 Feste Uhrzeit (Optional)</label>
                <span class="text-[11px] font-semibold text-slate-500">Leer = Auto-Planer</span>
              </div>
              <div class="grid grid-cols-2 gap-2">
                <div>
                  <span class="block text-[11px] font-bold text-slate-500 mb-0.5">Startzeit</span>
                  <input id="task-start" type="time" value="" class="w-full px-2 py-1.5 rounded-xl border-2 border-slate-200 text-xs font-semibold bg-white" />
                </div>
                <div>
                  <span class="block text-[11px] font-bold text-slate-500 mb-0.5">Endzeit (opt.)</span>
                  <input id="task-end" type="time" value="" class="w-full px-2 py-1.5 rounded-xl border-2 border-slate-200 text-xs font-semibold bg-white" />
                </div>
              </div>
            </div>

            <button type="submit" class="w-full btn-3d btn-3d-emerald py-2.5 rounded-xl text-xs font-extrabold">
              🗺️ Aufgabe einplanen
            </button>
          </form>
        </div>

        <!-- Add Fixed Appointment (Termin) -->
        <div class="bg-white rounded-2xl p-3.5 border-2 border-slate-200 shadow-sm">
          <h3 class="text-sm font-extrabold text-slate-800 mb-1">
            📅 Festen Termin eintragen (Kalender-Blocker)
          </h3>
          <p class="text-xs text-slate-500 mb-3">
            Feste Termine blockieren die Uhrzeit und bekommen automatisch einen Puffer danach.
          </p>

          <form onsubmit="window.QuestApp.handleAddEvent(event)" class="space-y-2.5">
            <input id="ev-title" type="text" required placeholder="z. B. Zahnarzt, Meeting, Abendessen..." class="w-full px-3 py-2 rounded-xl border-2 border-slate-200 text-xs font-semibold" />
            <div class="grid grid-cols-3 gap-2">
              <input id="ev-date" type="date" value="${defaultEventDate}" required class="px-2 py-2 rounded-xl border-2 border-slate-200 text-xs font-semibold" />
              <input id="ev-start" type="time" value="14:00" required class="px-2 py-2 rounded-xl border-2 border-slate-200 text-xs font-semibold" />
              <input id="ev-end" type="time" value="15:00" required class="px-2 py-2 rounded-xl border-2 border-slate-200 text-xs font-semibold" />
            </div>
            <button type="submit" class="w-full btn-3d btn-3d-sky py-2 rounded-xl text-xs font-extrabold">
              📅 Termin fest eintragen
            </button>
          </form>
        </div>
      </div>
    `;
  }

  // TAB 4: UNIFIED GROSSPROJEKTE & MITTELFRISTIGE PROJEKTE (+ BONUSWELT)
  function renderProjectsTab() {
    const wk = window.QuestScheduler.weekKey(state.todayStr);
    const activeProjects = (state.projects || []).filter((p) => {
      const tot = window.QuestScheduler.projectTotals(p);
      return tot.completed < tot.total;
    });
    const maxActive = window.QUESTDAY_DATA.projectConfig?.maxActiveProjects || 2;
    const themeIdx = (state.bonusWorldIndex || 0) % BONUS_WORLD_THEMES.length;
    const theme = BONUS_WORLD_THEMES[themeIdx];

    const themeId = getActiveThemeId();
    const themeMeta = getActiveThemeMeta();
    const isSolo = themeId === 'solo';

    return `
      <div class="space-y-3 pb-6">
        <!-- Bonus World & Project Philosophy Header -->
        <div class="qd-proj-hero bg-gradient-to-r from-purple-700 via-indigo-700 to-fuchsia-700 text-white rounded-2xl p-3.5 shadow-md border-2 border-purple-300/40">
          <div class="flex items-start justify-between gap-2">
            <div>
              <span class="text-[11px] font-extrabold uppercase tracking-wider px-2 py-0.5 rounded-full bg-white/15 text-purple-100">
                ${isSolo ? `DUNGEON-ÄRA ${(state.bonusWorldIndex || 0) + 1}` : `${theme.icon} ${themeMeta.bonusName}: ${theme.name}`}
              </span>
              <h3 class="text-sm font-extrabold mt-1.5">
                ${
                  isSolo
                    ? `S-RANK PROJEKTE & DUNGEONS (Max. ${maxActive} aktiv)`
                    : `Groß- & Mittelfristige Projekte (Max. ${maxActive} aktiv)`
                }
              </h3>
              <p class="text-xs text-white/80 mt-0.5 leading-relaxed">
                Jeder Meilenstein läuft als eigene Etappe (1–4 Wochen) in deinem durchgängigen <strong>${themeMeta.bonusName}</strong>.
              </p>
            </div>
          </div>
          <div class="mt-2.5 pt-2 border-t border-white/20 flex items-center justify-between text-xs">
            <span>Erledigte Stationen: <strong class="font-mono">${(state.bonusLog || []).length}</strong></span>
            <button onclick="window.QuestApp.setTab('overworld'); window.QuestApp.setWorldView('bonus');" class="px-2.5 py-1 rounded-xl bg-amber-400 text-amber-950 font-extrabold shadow-xs">
              ${themeMeta.bonusName} öffnen →
            </button>
          </div>
        </div>

        <!-- Active Projects List -->
        <div class="space-y-3">
          ${(state.projects || [])
            .map((p) => {
              const totals = window.QuestScheduler.projectTotals(p);
              const activeMs = window.QuestScheduler.activeMilestone(p);
              const forecast = window.QuestScheduler.projectForecast(p, state.todayStr);
              const pct = Math.min(
                100,
                Math.round((totals.completed / Math.max(1, totals.total)) * 100)
              );
              const isPausedThisWeek = Boolean(p.pausedWeeks && p.pausedWeeks[wk]);
              const isBig = p.kind === 'big' && (p.milestones || []).length > 1;

              return `
                <div class="bg-white rounded-2xl p-3.5 border-2 ${
                   isBig ? 'border-purple-300' : 'border-sky-300'
                } shadow-sm space-y-2.5">
                  <div class="flex items-start justify-between gap-2">
                    <div>
                      <div class="flex items-center gap-1.5 flex-wrap">
                        <span class="text-xs font-extrabold px-2 py-0.5 rounded-full ${
                          isBig
                            ? 'bg-purple-100 text-purple-900'
                            : 'bg-sky-100 text-sky-900'
                        }">
                          ${isBig ? '🏰 Großprojekt (mit Meilensteinen)' : '🎯 Mittelfristiges Projekt (1–4 Wo.)'}
                        </span>
                        <span class="text-xs font-bold text-slate-500">
                          ⏱️ ${p.sessionMinutes || 60} Min / Session
                        </span>
                      </div>
                      <h4 class="text-sm font-extrabold text-slate-800 mt-1">${escapeHtml(p.title)}</h4>
                      <div class="text-xs text-slate-500">
                        Gesamt-Deadline: <strong>${p.deadline || 'Flexibel'}</strong>
                      </div>
                    </div>
                    <div class="text-right">
                      <span class="text-xs font-extrabold text-slate-800">${totals.completed}/${totals.total} Sess.</span>
                      <div class="text-xs font-bold text-emerald-700">${pct}%</div>
                    </div>
                  </div>

                  <!-- Overall Progress Bar -->
                  <div class="w-full h-2.5 bg-slate-100 rounded-full overflow-hidden border border-slate-200">
                    <div class="h-full ${
                      isBig
                        ? 'bg-gradient-to-r from-purple-500 to-fuchsia-500'
                        : 'bg-gradient-to-r from-sky-500 to-teal-500'
                    } rounded-full transition-all" style="width: ${pct}%"></div>
                  </div>

                  <!-- Milestones Breakdown (if Big Project) or Current Medium Project Status -->
                  <div class="space-y-1.5 pt-1">
                    ${(p.milestones || [])
                      .map((ms, mIdx) => {
                        const msDone = (ms.completedSessions || 0) >= (ms.totalSessions || 1);
                        const isCurrent = activeMs && activeMs.id === ms.id && !msDone;
                        return `
                          <div class="p-2 rounded-xl border text-xs flex items-center justify-between gap-2 ${
                            msDone
                              ? 'bg-emerald-50 border-emerald-200 text-emerald-900'
                              : isCurrent
                              ? 'bg-purple-50 border-purple-300 text-purple-950 font-bold'
                              : 'bg-slate-50 border-slate-200 text-slate-600'
                          }">
                            <div class="flex items-center gap-1.5">
                              <span>${msDone ? '🏆' : isCurrent ? '🌀' : '⏳'}</span>
                              <div>
                                <div class="font-extrabold">
                                  ${isBig ? `Meilenstein ${mIdx + 1}: ` : ''}${escapeHtml(ms.title)}
                                </div>
                                <div class="text-xs opacity-80">
                                  Deadline: ${ms.deadline || p.deadline}
                                </div>
                              </div>
                            </div>
                            <span class="font-extrabold flex-shrink-0">
                              ${ms.completedSessions || 0}/${ms.totalSessions} Sess.
                            </span>
                          </div>
                        `;
                      })
                      .join('')}
                  </div>

                  <!-- Forecast / Deadline Pacing Hint -->
                  ${
                    totals.remaining > 0
                      ? `
                    <div class="p-2 rounded-xl text-xs font-semibold flex items-center justify-between gap-2 ${
                      forecast.onTrack
                        ? 'bg-emerald-50 text-emerald-800 border border-emerald-200'
                        : 'bg-amber-50 text-amber-900 border border-amber-300'
                    }">
                      <span>
                        ${
                          forecast.onTrack
                            ? `✅ Auf Kurs für „${escapeHtml(forecast.milestoneTitle)}“ (noch ${forecast.daysLeft} Tage)`
                            : `⚠️ Knapp bis Deadline (${forecast.daysLeft} Tage): Empfohlen sind ${forecast.recommendedPerWeek} Sess./Woche!`
                        }
                      </span>
                    </div>
                  `
                      : `
                    <div class="p-2 rounded-xl bg-emerald-100 text-emerald-900 text-xs font-extrabold text-center">
                      🎉 Projekt komplett abgeschlossen! Monument steht in der Bonuswelt.
                    </div>
                  `
                  }

                  <!-- Controls: Sessions per Week Stepper, Pause & Delete -->
                  <div class="flex items-center justify-between flex-wrap gap-2 pt-2 border-t border-slate-100 text-xs">
                    <div class="flex items-center gap-1.5">
                      <span class="font-bold text-slate-600">Wochen-Pensum:</span>
                      <button onclick="window.QuestApp.adjustProjectQuota('${p.id}', -1)" class="w-6 h-6 rounded-lg bg-slate-100 border border-slate-300 font-extrabold text-slate-700 hover:bg-slate-200">-</button>
                      <span class="font-extrabold text-slate-900 px-1">${p.sessionsPerWeek || 2} Sess./Wo.</span>
                      <button onclick="window.QuestApp.adjustProjectQuota('${p.id}', 1)" class="w-6 h-6 rounded-lg bg-slate-100 border border-slate-300 font-extrabold text-slate-700 hover:bg-slate-200">+</button>
                    </div>

                    <div class="flex items-center gap-2">
                      <button onclick="window.QuestApp.toggleProjectPause('${p.id}')" class="font-bold ${
                        isPausedThisWeek ? 'text-emerald-600' : 'text-slate-500 hover:text-amber-700'
                      }">
                        ${isPausedThisWeek ? '▶️ Einplanen' : '⏸️ Woche pausieren'}
                      </button>
                      <button onclick="window.QuestApp.deleteProject('${p.id}')" class="text-rose-500 hover:text-rose-700 font-bold" title="Projekt löschen">
                        🗑️
                      </button>
                    </div>
                  </div>
                </div>
              `;
            })
            .join('')}
        </div>

        <!-- Add New Project (Medium or Big with Milestones) -->
        <div class="bg-white rounded-2xl p-3.5 border-2 border-slate-200 shadow-sm">
          <div class="flex items-center justify-between mb-1">
            <h4 class="text-xs font-extrabold text-slate-800">
              ➕ Neues Groß- oder mittelfristiges Projekt starten
            </h4>
            <span class="text-xs font-bold ${
              activeProjects.length >= maxActive ? 'text-rose-600' : 'text-emerald-700'
            }">
              ${activeProjects.length}/${maxActive} aktiv
            </span>
          </div>
          <p class="text-xs text-slate-500 mb-3">
            <strong>Tipp:</strong> Lässt du die Meilensteine leer, wird es automatisch als <strong>mittelfristiges Projekt (1–4 Wochen)</strong> angelegt. Trägst du Meilensteine ein, ist jeder Meilenstein eine eigene Etappe mit Monument in der Bonuswelt – und beim Gesamtabschluss wechselt die Bonuswelt ihr Design!
          </p>

          <form onsubmit="window.QuestApp.handleAddProject(event)" class="space-y-2.5">
            <div>
              <label class="block text-xs font-bold text-slate-700 mb-1">Projekt-Name *</label>
              <input id="proj-title" type="text" required placeholder="z. B. Masterarbeit, Balkon-Makeover, Python-Kurs..." class="w-full px-3 py-2 rounded-xl border-2 border-slate-200 text-xs font-semibold" />
            </div>

            <div class="grid grid-cols-3 gap-2">
              <div>
                <label class="block text-xs font-bold text-slate-700 mb-1">Session-Dauer</label>
                <select id="proj-session-mins" class="w-full px-2 py-2 rounded-xl border-2 border-slate-200 text-xs font-semibold bg-white">
                  <option value="30">30 Min</option>
                  <option value="60" selected>60 Min</option>
                  <option value="90">90 Min</option>
                </select>
              </div>
              <div>
                <label class="block text-xs font-bold text-slate-700 mb-1">Sessions / Woche</label>
                <input id="proj-weekly-quota" type="number" min="1" max="7" value="2" class="w-full px-2.5 py-1.5 rounded-xl border-2 border-slate-200 text-xs font-semibold" />
              </div>
              <div>
                <label class="block text-xs font-bold text-slate-700 mb-1">Gesamt-Deadline</label>
                <input id="proj-deadline" type="date" value="${window.QuestScheduler.addDays(
                  state.todayStr,
                  21
                )}" class="w-full px-2 py-1.5 rounded-xl border-2 border-slate-200 text-xs font-semibold" />
              </div>
            </div>

            <!-- Fallback sessions if no milestones entered (Mittelfristiges Projekt) -->
            <div class="p-2.5 rounded-xl bg-sky-50/70 border border-sky-200">
              <div class="flex items-center justify-between">
                <label class="text-xs font-extrabold text-sky-950">
                  🎯 Falls ohne Meilensteine (Mittelfristiges Projekt): Gesamt-Sessions
                </label>
                <input id="proj-medium-sessions" type="number" min="2" max="25" value="4" class="w-16 px-2 py-1 rounded-lg border border-sky-300 text-xs font-extrabold bg-white text-center" />
              </div>
            </div>

            <!-- Optional Milestones for Großprojekt -->
            <div class="p-2.5 rounded-xl bg-purple-50/60 border border-purple-200 space-y-2">
              <div class="flex items-center justify-between gap-1">
                <span class="text-xs font-extrabold text-purple-950">
                  🏰 Optional: Meilensteine (Beliebig viele möglich!)
                </span>
                <button type="button" onclick="window.QuestApp.addMilestoneInputRow()" class="px-2 py-1 rounded-lg bg-purple-200 hover:bg-purple-300 text-purple-950 text-xs font-extrabold transition-colors">
                  + Meilenstein
                </button>
              </div>
              <p class="text-[11px] text-purple-800 leading-tight">
                Jeder Meilenstein ist eine mittelfristige Etappe mit eigenem Monument in der Bonuswelt. Du kannst beliebig viele hinzufügen!
              </p>
              <div id="milestone-rows-container" class="space-y-1.5">
                <div class="milestone-row grid grid-cols-12 gap-1 items-center">
                  <input type="text" placeholder="1. Meilenstein (z.B. Recherche)" class="ms-title col-span-5 px-2 py-1.5 rounded-lg border border-purple-200 text-xs bg-white" />
                  <input type="number" min="1" max="25" placeholder="Sess." value="3" class="ms-sessions col-span-2 px-1 py-1.5 rounded-lg border border-purple-200 text-xs bg-white text-center font-bold" title="Anzahl Sessions à gewählter Dauer" />
                  <input type="date" value="${window.QuestScheduler.addDays(state.todayStr, 7)}" class="ms-deadline col-span-4 px-1 py-1.5 rounded-lg border border-purple-200 text-xs bg-white" title="Deadline des Meilensteins" />
                  <button type="button" onclick="window.QuestApp.removeMilestoneInputRow(this)" class="col-span-1 text-slate-400 hover:text-rose-600 font-extrabold text-xs text-center" title="Entfernen">✕</button>
                </div>
                <div class="milestone-row grid grid-cols-12 gap-1 items-center">
                  <input type="text" placeholder="2. Meilenstein (z.B. Entwurf)" class="ms-title col-span-5 px-2 py-1.5 rounded-lg border border-purple-200 text-xs bg-white" />
                  <input type="number" min="1" max="25" placeholder="Sess." value="3" class="ms-sessions col-span-2 px-1 py-1.5 rounded-lg border border-purple-200 text-xs bg-white text-center font-bold" title="Anzahl Sessions à gewählter Dauer" />
                  <input type="date" value="${window.QuestScheduler.addDays(state.todayStr, 14)}" class="ms-deadline col-span-4 px-1 py-1.5 rounded-lg border border-purple-200 text-xs bg-white" title="Deadline des Meilensteins" />
                  <button type="button" onclick="window.QuestApp.removeMilestoneInputRow(this)" class="col-span-1 text-slate-400 hover:text-rose-600 font-extrabold text-xs text-center" title="Entfernen">✕</button>
                </div>
                <div class="milestone-row grid grid-cols-12 gap-1 items-center">
                  <input type="text" placeholder="3. Meilenstein (z.B. Finalisierung)" class="ms-title col-span-5 px-2 py-1.5 rounded-lg border border-purple-200 text-xs bg-white" />
                  <input type="number" min="1" max="25" placeholder="Sess." value="3" class="ms-sessions col-span-2 px-1 py-1.5 rounded-lg border border-purple-200 text-xs bg-white text-center font-bold" title="Anzahl Sessions à gewählter Dauer" />
                  <input type="date" value="${window.QuestScheduler.addDays(state.todayStr, 21)}" class="ms-deadline col-span-4 px-1 py-1.5 rounded-lg border border-purple-200 text-xs bg-white" title="Deadline des Meilensteins" />
                  <button type="button" onclick="window.QuestApp.removeMilestoneInputRow(this)" class="col-span-1 text-slate-400 hover:text-rose-600 font-extrabold text-xs text-center" title="Entfernen">✕</button>
                </div>
              </div>
            </div>

            <button type="submit" class="w-full btn-3d btn-3d-violet py-2.5 rounded-xl text-xs font-extrabold">
              🌀 Projekt in Bonuswelt & Auto-Planer starten
            </button>
          </form>
        </div>

        <!-- Controlled Collapsible Management Accordions: Tasks & Calendar Events (stay open after deleting!) -->
        <div class="space-y-2.5 pt-1">
          <!-- Einklappbare Liste: Alle Aufgaben -->
          <div class="bg-white rounded-2xl border-2 border-slate-200 shadow-sm">
            <button type="button" onclick="window.QuestApp.toggleManageList('tasks')" class="w-full p-3.5 cursor-pointer flex items-center justify-between text-xs font-extrabold text-slate-800 select-none text-left">
              <div class="flex items-center gap-2">
                <span>📋</span>
                <span>Alle Aufgaben verwalten (${(state.tasks || []).length})</span>
              </div>
              <span class="text-slate-400 transition-transform ${uiState.manageTasksOpen ? 'rotate-180' : ''}">▼</span>
            </button>
            ${
              uiState.manageTasksOpen
                ? `
              <div class="px-3.5 pb-3.5 pt-2 border-t border-slate-100 space-y-2">
                ${
                  (state.tasks || []).length === 0
                    ? `<p class="text-xs text-slate-500 py-2 text-center">Aktuell sind keine Aufgaben gespeichert.</p>`
                    : `
                  <div class="space-y-1.5 max-h-64 overflow-y-auto pr-1">
                    ${(state.tasks || [])
                      .map((t) => {
                        const cat =
                          window.QUESTDAY_DATA.categories[t.category] ||
                          window.QUESTDAY_DATA.categories.work;
                        const isPostponed = t.postponedUntil && t.postponedUntil > state.todayStr;
                        return `
                          <div class="p-2.5 rounded-xl bg-slate-50 border border-slate-200 flex items-center justify-between gap-2 text-xs">
                            <div class="min-w-0 flex-1">
                              <div class="font-extrabold text-slate-800 truncate ${
                                t.completed ? 'line-through opacity-60' : ''
                              }">
                                ${cat.icon} ${escapeHtml(t.title)}
                              </div>
                              <div class="text-[11px] text-slate-500 flex items-center gap-1.5 flex-wrap mt-0.5">
                                <span>⏱️ ${t.durationMinutes || 30}m</span>
                                <span>• 📅 ${t.fixedDate || t.deadline || state.todayStr}</span>
                                ${
                                  t.fixedStartTime
                                    ? `<span class="px-1.5 py-0.2 rounded bg-sky-100 text-sky-800 font-bold">🕒 ${t.fixedStartTime}${
                                        t.fixedEndTime ? '–' + t.fixedEndTime : ''
                                      }</span>`
                                    : ''
                                }
                                ${
                                  t.completed
                                    ? `<span class="px-1.5 py-0.2 rounded bg-emerald-100 text-emerald-800 font-bold">Erledigt</span>`
                                    : isPostponed
                                    ? `<span class="px-1.5 py-0.2 rounded bg-amber-100 text-amber-800 font-bold">Verschoben bis ${t.postponedUntil}</span>`
                                    : ''
                                }
                              </div>
                            </div>
                            <button type="button" onclick="window.QuestApp.deleteTask('${t.id}')" class="px-2.5 py-1.5 rounded-xl bg-rose-50 hover:bg-rose-100 border border-rose-200 text-rose-700 font-extrabold flex-shrink-0" title="Aufgabe endgültig löschen">
                              🗑️ Löschen
                            </button>
                          </div>
                        `;
                      })
                      .join('')}
                  </div>
                  ${
                    (state.tasks || []).some((t) => t.completed)
                      ? `
                    <button type="button" onclick="window.QuestApp.clearCompletedTasks()" class="w-full py-1.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-bold">
                      🧹 Alle erledigten Aufgaben entfernen
                    </button>
                  `
                      : ''
                  }
                `
                }
              </div>
            `
                : ''
            }
          </div>

          <!-- Einklappbare Liste: Alle Kalendereinträge / Termine -->
          <div class="bg-white rounded-2xl border-2 border-slate-200 shadow-sm">
            <button type="button" onclick="window.QuestApp.toggleManageList('events')" class="w-full p-3.5 cursor-pointer flex items-center justify-between text-xs font-extrabold text-slate-800 select-none text-left">
              <div class="flex items-center gap-2">
                <span>📅</span>
                <span>Alle Kalendereinträge verwalten (${(state.events || []).length})</span>
              </div>
              <span class="text-slate-400 transition-transform ${uiState.manageEventsOpen ? 'rotate-180' : ''}">▼</span>
            </button>
            ${
              uiState.manageEventsOpen
                ? `
              <div class="px-3.5 pb-3.5 pt-2 border-t border-slate-100 space-y-2">
                ${
                  (state.events || []).length === 0
                    ? `<p class="text-xs text-slate-500 py-2 text-center">Aktuell sind keine festen Termine gespeichert.</p>`
                    : `
                  <div class="space-y-1.5 max-h-64 overflow-y-auto pr-1">
                    ${[...(state.events || [])]
                      .sort((a, b) => (a.date + a.startTime).localeCompare(b.date + b.startTime))
                      .map(
                        (ev) => `
                          <div class="p-2.5 rounded-xl bg-blue-50/50 border border-blue-200 flex items-center justify-between gap-2 text-xs">
                            <div class="min-w-0 flex-1">
                              <div class="font-extrabold text-slate-800 truncate">📅 ${escapeHtml(ev.title)}</div>
                              <div class="text-[11px] text-slate-600 mt-0.5">
                                ${ev.date} • ${ev.startTime} – ${ev.endTime} Uhr
                                ${ev.source === 'gcal' ? '<span class="ml-1 px-1.5 rounded bg-blue-100 text-blue-800 font-bold">GCal</span>' : ''}
                              </div>
                            </div>
                            <button type="button" onclick="window.QuestApp.deleteEvent('${ev.id}')" class="px-2.5 py-1.5 rounded-xl bg-rose-50 hover:bg-rose-100 border border-rose-200 text-rose-700 font-extrabold flex-shrink-0" title="Termin löschen">
                              🗑️ Löschen
                            </button>
                          </div>
                        `
                      )
                      .join('')}
                  </div>
                `
                }
              </div>
            `
                : ''
            }
          </div>
        </div>
      </div>
    `;
  }

  // TAB 5: EINSTELLUNGEN (Design-Theme-Switcher, Ambition, Biorhythmus, Feedback & Shop-Belohnungen)
  function renderSettingsTab() {
    const capPct = Math.round((state.capacityMultiplier || 1.0) * 100);
    const activeThemeId = getActiveThemeId();
    const activeThemeMeta = getActiveThemeMeta();
    const themeOptions = Object.values(window.QUESTDAY_DATA.themes || {});

    return `
      <div class="space-y-3 pb-6">
        <!-- VISUAL 3-THEME DESIGN SWITCHER -->
        <div class="bg-white rounded-2xl p-3.5 border-2 border-slate-200 shadow-sm space-y-2.5">
          <div>
            <h3 class="text-sm font-extrabold text-slate-800">
              🎨 App-Design & Welt-Stil
            </h3>
            <p class="text-xs text-slate-500 mt-0.5">
              Wähle deinen Stil – Header, Navigation, Schriften, Farben und Overworld passen sich komplett an. Alle Aufgaben & Projekte bleiben identisch.
            </p>
          </div>

          <div class="space-y-2">
            ${themeOptions
              .map((th) => {
                const isSelected = th.id === activeThemeId;
                const ringStyle = isSelected
                  ? th.id === 'solo'
                    ? 'border: 2px solid #00e5ff; box-shadow: 0 0 18px rgba(0,216,255,0.28);'
                    : th.id === 'zelda'
                    ? 'border: 2px solid #facc15; box-shadow: 0 0 16px rgba(250,204,21,0.22);'
                    : 'border: 2px solid #059669; box-shadow: 0 4px 14px rgba(5,150,105,0.2);'
                  : 'border: 1px solid var(--surface-border); opacity: 0.88;';
                return `
                  <button type="button" onclick="window.QuestApp.setTheme('${th.id}')" class="theme-card w-full p-2 flex items-center gap-3" style="background: var(--surface-soft); ${ringStyle}">
                    <div class="w-16 h-14 rounded-xl overflow-hidden flex-shrink-0 relative border border-white/20 shadow-sm" style="background-image: url('${th.previewImg}'); background-size: cover; background-position: center;">
                      ${
                        th.id === 'solo'
                          ? `<div class="absolute inset-1 border border-cyan-300/75 bg-cyan-950/55 flex items-center justify-center text-[7px] font-display font-bold text-cyan-200 tracking-widest">QUEST</div>`
                          : th.id === 'zelda'
                          ? `<div class="absolute inset-0 flex items-center justify-center"><span class="w-3 h-3 rotate-45 bg-amber-400 border border-white shadow-[0_0_8px_#facc15]"></span></div>`
                          : `<div class="absolute inset-0 flex items-center justify-center"><span class="w-3.5 h-3.5 rounded-full bg-red-500 border-2 border-white shadow"></span></div>`
                      }
                    </div>
                    <div class="min-w-0 flex-1">
                      <div class="flex items-center justify-between gap-2">
                        <span class="text-xs font-extrabold text-slate-800 truncate">${escapeHtml(th.name)}</span>
                        ${
                          isSelected
                            ? `<span class="px-2 py-0.5 rounded-full text-[10px] font-extrabold flex-shrink-0" style="background: var(--accent-soft); color: var(--accent-text);">Aktiv ✓</span>`
                            : ''
                        }
                      </div>
                      <div class="text-[11px] text-slate-500 mt-0.5 truncate">${escapeHtml(th.subtitle)}</div>
                      <div class="flex items-center gap-1 mt-1.5">
                        ${(th.swatches || [])
                          .map(
                            (hex) =>
                              `<span class="w-3 h-3 rounded-full border border-white/40 shadow-xs" style="background:${hex};"></span>`
                          )
                          .join('')}
                      </div>
                    </div>
                  </button>
                `;
              })
              .join('')}
          </div>
        </div>

        <!-- 3-Level Weekly Ambition Slider -->
        <div class="bg-white rounded-2xl p-3.5 border-2 border-slate-200 shadow-sm">
          <h3 class="text-sm font-extrabold text-slate-800 mb-1">
            🎚️ Wochen-Ambitionsregler
          </h3>
          <p class="text-xs text-slate-500 mb-3">
            Bestimme für diese Woche, wie dicht dein Kalender geplant wird und wann dein Feierabend-Cut ist:
          </p>

          <div class="grid grid-cols-3 gap-2">
            ${Object.values(window.QUESTDAY_DATA.ambitionModes)
              .map((m) => {
                const active = state.ambitionMode === m.id;
                return `
                  <button onclick="window.QuestApp.setAmbition('${m.id}')" class="p-2.5 rounded-2xl border-2 text-center transition-all ${
                  active
                    ? 'bg-emerald-50 border-emerald-500 shadow-sm scale-[1.02]'
                    : 'bg-slate-50 border-slate-200 hover:border-slate-300'
                }">
                    <div class="text-xl">${m.emoji}</div>
                    <div class="text-xs font-extrabold text-slate-800 mt-1">${m.name}</div>
                    <div class="text-xs text-slate-500 mt-0.5">${m.maxTaskMinutesPerDay / 60}h / Tag</div>
                    <div class="text-xs font-bold text-emerald-700 mt-0.5">🏁 Cut ${m.workEndHour}:00</div>
                  </button>
                `;
              })
              .join('')}
          </div>

          <div class="mt-3 p-2.5 rounded-xl bg-emerald-50/70 border border-emerald-200 text-xs text-emerald-950">
            <strong>Aktuell (${currentSchedule.ambition.name}):</strong> ${currentSchedule.ambition.tagline}.
            <strong>Feierabend-Cut um ${currentSchedule.ambition.workEndHour}:00 Uhr</strong>, max. <strong>${currentSchedule.effectiveMaxTaskMins} Min</strong> Aufgaben/Tag, <strong>${currentSchedule.ambition.eventBufferMinutes} Min</strong> Termin-Puffer & <strong>${currentSchedule.ambition.campfireMinutes} Min</strong> Lagerfeuer-Rast nach Fokus-Etappen.
          </div>
        </div>

        <!-- Weekly Feedback System -->
        <div class="bg-white rounded-2xl p-3.5 border-2 border-amber-300 shadow-sm">
          <div class="flex items-center justify-between mb-1">
            <h3 class="text-sm font-extrabold text-slate-800">
              📊 Wochen-Feedback & Selbstlern-Anpassung
            </h3>
            <span class="text-[11px] font-bold font-mono whitespace-nowrap flex-shrink-0 px-2 py-0.5 rounded-full bg-amber-100 text-amber-900">
              Tempo: ${capPct}%
            </span>
          </div>
          <p class="text-xs text-slate-600 mb-3">
            Wie gut konntest du den Aufgabenplan dieser Woche bewältigen? Die App lernt daraus und plant die nächste Woche automatisch luftiger oder voller:
          </p>

          <div class="grid grid-cols-2 gap-2">
            <button onclick="window.QuestApp.submitWeeklyFeedback('overwhelmed')" class="p-2.5 rounded-xl border-2 border-rose-200 bg-rose-50 hover:bg-rose-100 text-left transition-colors">
              <div class="text-xs font-extrabold text-rose-900">🥵 Viel zu voll</div>
              <div class="text-xs text-rose-700 mt-0.5">Nächste Woche -15% Pensum & Stufe runter</div>
            </button>
            <button onclick="window.QuestApp.submitWeeklyFeedback('tight')" class="p-2.5 rounded-xl border-2 border-amber-200 bg-amber-50 hover:bg-amber-100 text-left transition-colors">
              <div class="text-xs font-extrabold text-amber-900">😅 Etwas zu knapp</div>
              <div class="text-xs text-amber-800 mt-0.5">Nächste Woche -10% Pensum & mehr Puffer</div>
            </button>
            <button onclick="window.QuestApp.submitWeeklyFeedback('good')" class="p-2.5 rounded-xl border-2 border-emerald-200 bg-emerald-50 hover:bg-emerald-100 text-left transition-colors">
              <div class="text-xs font-extrabold text-emerald-900">😊 Genau richtig!</div>
              <div class="text-xs text-emerald-700 mt-0.5">Ideale Balance beibehalten (+50 🪙 Bonus)</div>
            </button>
            <button onclick="window.QuestApp.submitWeeklyFeedback('easy')" class="p-2.5 rounded-xl border-2 border-sky-200 bg-sky-50 hover:bg-sky-100 text-left transition-colors">
              <div class="text-xs font-extrabold text-sky-900">🚀 Hätte mehr geschafft</div>
              <div class="text-xs text-sky-800 mt-0.5">Nächste Woche +10% Kapazität einplanen</div>
            </button>
          </div>
        </div>

        <!-- Custom Real-Life Rewards Pool for Shop -->
        <div class="bg-white rounded-2xl p-3.5 border-2 border-amber-300 shadow-sm space-y-2.5">
          <div>
            <h3 class="text-sm font-extrabold text-slate-800">
              🎁 Echte-Welt-Belohnungen (${activeThemeMeta.shopName})
            </h3>
            <p class="text-xs text-slate-500 mt-0.5">
              Jeden Tag wählt ${activeThemeMeta.shopName} zufällig 3 Items aus den Power-ups und deinen persönlichen Belohnungen aus (jedes max. 2× kaufbar):
            </p>
          </div>

          <div class="space-y-1.5">
            ${(state.rewards || [])
              .map(
                (r) => `
              <div class="p-2 rounded-xl bg-amber-50/70 border border-amber-200 flex items-center justify-between text-xs">
                <div class="flex items-center gap-2">
                  <span class="text-base">${r.icon || '🎁'}</span>
                  <div>
                    <div class="font-extrabold text-slate-800">${escapeHtml(r.name)}</div>
                    <div class="text-slate-500">${escapeHtml(r.desc || 'Echte-Welt-Gutschein')}</div>
                  </div>
                </div>
                <div class="flex items-center gap-2">
                  <span class="font-extrabold font-mono text-amber-800">${r.cost ?? r.price ?? 80} 🪙</span>
                  <button onclick="window.QuestApp.deleteReward('${r.id}')" class="text-rose-500 hover:text-rose-700 font-bold">✕</button>
                </div>
              </div>
            `
              )
              .join('')}
          </div>

          <form onsubmit="window.QuestApp.addCustomReward(event)" class="grid grid-cols-12 gap-1.5 pt-1">
            <input id="rew-icon" type="text" value="🍦" maxlength="2" class="col-span-2 px-2 py-1.5 rounded-xl border-2 border-slate-200 text-xs text-center font-bold" />
            <input id="rew-name" type="text" required placeholder="Neue Belohnung (z.B. Eis essen, Folge schauen)" class="col-span-6 px-2.5 py-1.5 rounded-xl border-2 border-slate-200 text-xs font-semibold" />
            <input id="rew-cost" type="number" min="20" max="500" step="10" value="80" class="col-span-2 px-2 py-1.5 rounded-xl border-2 border-slate-200 text-xs font-bold text-center" />
            <button type="submit" class="col-span-2 btn-3d btn-3d-amber rounded-xl text-xs font-extrabold">+ Add</button>
          </form>
        </div>

        <!-- Biorhythm / Energy Curve Selector -->
        <div class="bg-white rounded-2xl p-3.5 border-2 border-slate-200 shadow-sm">
          <h3 class="text-sm font-extrabold text-slate-800 mb-1">
            ⚡ Biorhythmus & Energie-Kurve
          </h3>
          <p class="text-xs text-slate-500 mb-2.5">
            Wann fällt dir konzentriertes Arbeiten am leichtesten?
          </p>
          <div class="space-y-2">
            ${Object.values(window.QUESTDAY_DATA.chronotypes)
              .map((c) => {
                const active = state.chronotype === c.id;
                return `
                  <button onclick="window.QuestApp.setChronotype('${c.id}')" class="w-full p-2.5 rounded-xl border-2 text-left flex items-center justify-between transition-all ${
                  active
                    ? 'bg-amber-50 border-amber-400'
                    : 'bg-slate-50 border-slate-200'
                }">
                    <div>
                      <div class="text-xs font-extrabold text-slate-800">${c.emoji} ${c.name}</div>
                      <div class="text-xs text-slate-500 mt-0.5">${c.desc}</div>
                    </div>
                    <span class="text-xs font-extrabold">${active ? '✅' : ''}</span>
                  </button>
                `;
              })
              .join('')}
          </div>
        </div>

        <!-- Reset / Demo Data Actions -->
        <div class="text-center pt-1 flex items-center justify-center gap-4 flex-wrap">
          <button onclick="window.QuestApp.resetDemoData()" class="text-xs font-bold text-slate-500 hover:text-rose-600 underline">
            🗑️ Alle Daten zurücksetzen (Leere App)
          </button>
          <button onclick="window.QuestApp.loadDemoData()" class="text-xs font-bold text-slate-400 hover:text-emerald-600 underline">
            ✨ Demo-Woche zum Testen laden
          </button>
        </div>
      </div>
    `;
  }

  function renderBottomNav() {
    const nav = document.getElementById('bottom-nav');
    if (!nav) return;

    const themeId = getActiveThemeId();
    const isSolo = themeId === 'solo';
    const isZelda = themeId === 'zelda';

    const tabs = [
      {
        id: 'overworld',
        icon: isZelda
          ? UI_ICONS.triforce('w-[19px] h-[19px]')
          : isSolo
          ? UI_ICONS.systemAlert('w-[19px] h-[19px]')
          : UI_ICONS.map('w-[19px] h-[19px]'),
        label: isSolo ? 'Quest' : isZelda ? 'Karte' : 'Overworld'
      },
      {
        id: 'calendar',
        icon: UI_ICONS.calendar('w-[19px] h-[19px]'),
        label: isSolo ? 'Grind-Log' : 'Kalender'
      },
      {
        id: 'add',
        icon: UI_ICONS.plus('w-[19px] h-[19px]'),
        label: isSolo ? '+ Quest' : 'Eintragen'
      },
      {
        id: 'projects',
        icon: UI_ICONS.projects('w-[19px] h-[19px]'),
        label: isSolo ? 'S-Rank' : 'Projekte'
      },
      {
        id: 'settings',
        icon: UI_ICONS.settings('w-[19px] h-[19px]'),
        label: 'Einstellungen'
      }
    ];

    nav.innerHTML = tabs
      .map((t) => {
        const active = state.activeTab === t.id;
        return `
          <button onclick="window.QuestApp.setTab('${t.id}')" class="qd-nav-btn ${
          active ? 'is-active' : ''
        }">
            <span class="leading-none flex items-center justify-center">${t.icon}</span>
            <span class="leading-tight truncate max-w-full">${t.label}</span>
          </button>
        `;
      })
      .join('');
  }

  // Interactive Modal for Toad-Basar, Backpack, Overflow & Level / Boss / Project Nodes
  function renderActiveModal() {
    const modalRoot = document.getElementById('modal-root');
    if (!modalRoot) return;

    if (!selectedModalNode) {
      modalRoot.innerHTML = '';
      return;
    }

    const activeThemeId = getActiveThemeId();
    const activeThemeMeta = getActiveThemeMeta();

    // 1. SHOP MODAL (Toads Basar / Terris Basar / System-Shop)
    if (selectedModalNode.modalType === 'shop') {
      const dateStr = selectedModalNode.dateStr || state.todayStr;
      const day =
        currentSchedule.weekDays.find((d) => d.dateStr === dateStr) ||
        currentSchedule.weekDays[state.selectedDayIndex] ||
        currentSchedule.weekDays[0];
      const displayNodes = buildDayOverworldDisplayNodes(day);
      const shopNode = displayNodes.find((n) => n.type === 'shop');
      const shop = shopNode ? shopNode.shopData : getDailyToadShop(dateStr, 3);
      const unlocked = shopNode ? shopNode.unlocked : true;
      const gateTitle = shopNode ? shopNode.gateTitle : '';
      const maxPerItem = window.QUESTDAY_DATA.shopConfig?.maxPerItem || 2;
      const shopBannerBg =
        activeThemeId === 'solo'
          ? 'background: linear-gradient(135deg, #04132a 0%, #072647 100%); border: 1px solid rgba(0,229,255,0.55);'
          : activeThemeId === 'zelda'
          ? 'background: linear-gradient(135deg, #211c11 0%, #16262b 100%); border: 1px solid rgba(245,192,68,0.55);'
          : '';

      modalRoot.innerHTML = `
        <div class="fixed inset-0 bg-slate-900/65 backdrop-blur-xs z-50 flex items-end sm:items-center justify-center p-3">
          <div class="bg-white w-full max-w-md rounded-3xl p-4 border-3 border-amber-400 shadow-2xl space-y-3">
            <div class="flex items-center justify-between">
              <span class="px-2.5 py-0.5 rounded-full text-xs font-extrabold bg-amber-100 text-amber-900 uppercase tracking-wide">
                ${activeThemeMeta.shopName} (${dateStr})
              </span>
              <button onclick="window.QuestApp.closeModal()" class="w-8 h-8 rounded-full bg-slate-100 text-slate-600 font-bold text-xs">✕</button>
            </div>

            <div class="flex items-center justify-between bg-gradient-to-r from-red-500 to-amber-500 text-white p-3 rounded-2xl" style="${shopBannerBg}">
              <div>
                <h3 class="text-sm font-extrabold">${
                  activeThemeId === 'solo'
                    ? '[ SYSTEM-SHOP ]'
                    : `Willkommen in ${activeThemeMeta.shopName}!`
                }</h3>
                <p class="text-xs text-white/80 mt-0.5">
                  Heute im Sortiment: 3 zufällige Items (je max. ${maxPerItem}× auf Lager)
                </p>
              </div>
              <div class="px-2.5 py-1.5 rounded-xl bg-black/30 font-mono font-extrabold text-xs flex-shrink-0">
                🪙 ${state.coins}
              </div>
            </div>

            ${
              !unlocked
                ? `
              <div class="p-3 rounded-2xl bg-amber-50 border-2 border-amber-300 text-xs text-amber-950">
                🔒 <strong>Noch verschlossen!</strong> Schließe erst die Station direkt davor ab (<strong>„${escapeHtml(
                  gateTitle
                )}“</strong>), um heute im Basar einzukaufen!
              </div>
            `
                : ''
            }

            <div class="space-y-2 max-h-72 overflow-y-auto pr-1">
              ${(shop.offers || [])
                .map((itemId) => {
                  const item = getCatalogItem(itemId);
                  if (!item) return '';
                  const bought = (shop.purchased && shop.purchased[itemId]) || 0;
                  const left = Math.max(0, maxPerItem - bought);
                  const canAfford = state.coins >= item.cost;
                  const canBuy = unlocked && left > 0 && canAfford;

                  return `
                    <div class="p-3 rounded-2xl border-2 ${
                      item.kind === 'powerup'
                        ? 'border-purple-200 bg-purple-50/40'
                        : 'border-amber-200 bg-amber-50/40'
                    } flex items-center justify-between gap-2">
                      <div class="flex items-start gap-2.5">
                        <div class="w-10 h-10 rounded-2xl bg-white border border-slate-200 flex items-center justify-center text-xl flex-shrink-0 shadow-xs">
                          ${item.icon}
                        </div>
                        <div>
                          <div class="flex items-center gap-1.5 flex-wrap">
                            <span class="text-xs font-extrabold text-slate-800">${escapeHtml(item.name)}</span>
                            <span class="text-xs font-bold px-1.5 py-0.2 rounded ${
                              item.kind === 'powerup'
                                ? 'bg-purple-200/80 text-purple-900'
                                : 'bg-amber-200/80 text-amber-900'
                            }">
                              ${item.kind === 'powerup' ? '⚡ Power-Up' : '🎁 Echte Belohnung'}
                            </span>
                          </div>
                          <p class="text-xs text-slate-600 mt-0.5">${escapeHtml(item.desc || '')}</p>
                          <div class="text-xs font-bold text-slate-500 mt-0.5">
                            Auf Lager: <strong>${left}/${maxPerItem}</strong>
                          </div>
                        </div>
                      </div>

                      <button onclick="window.QuestApp.buyShopItem('${dateStr}', '${item.id}')" ${
                    !canBuy ? 'disabled style="opacity:0.45"' : ''
                  } class="btn-3d ${
                    left === 0 ? 'btn-3d-white' : 'btn-3d-amber'
                  } px-3 py-2 rounded-xl text-xs font-extrabold flex-shrink-0">
                        ${left === 0 ? 'Ausverkauft' : `${item.cost} 🪙`}
                      </button>
                    </div>
                  `;
                })
                .join('')}
            </div>

            <div class="pt-2 border-t border-slate-200 flex items-center justify-between gap-2">
              <button onclick="window.QuestApp.openBackpack()" class="btn-3d btn-3d-violet px-3 py-2 rounded-xl text-xs font-extrabold flex-1">
                🎒 Zum Rucksack (${inventoryCount()} Items)
              </button>
              <button onclick="window.QuestApp.closeModal()" class="btn-3d btn-3d-white px-3 py-2 rounded-xl text-xs font-extrabold">
                Schließen
              </button>
            </div>
          </div>
        </div>
      `;
      return;
    }

    // 2. BACKPACK / INVENTORY MODAL (Use Power-ups & Redeem Real-Life Rewards)
    if (selectedModalNode.modalType === 'backpack') {
      const entries = Object.entries(state.inventory || {}).filter(([, qty]) => qty > 0);

      modalRoot.innerHTML = `
        <div class="fixed inset-0 bg-slate-900/60 backdrop-blur-xs z-50 flex items-end sm:items-center justify-center p-3">
          <div class="bg-white w-full max-w-md rounded-3xl p-4 border-3 border-purple-300 shadow-2xl space-y-3">
            <div class="flex items-center justify-between">
              <span class="px-2.5 py-0.5 rounded-full text-xs font-extrabold bg-purple-100 text-purple-900">
                🎒 DEIN ITEM-RUCKSACK
              </span>
              <button onclick="window.QuestApp.closeModal()" class="w-8 h-8 rounded-full bg-slate-100 text-slate-600 font-bold text-xs">✕</button>
            </div>

            ${
              state.coinStarActive > 0
                ? `
              <div class="p-2.5 rounded-xl bg-amber-100 border border-amber-300 text-xs font-extrabold text-amber-950 flex items-center gap-2">
                <span>⭐</span>
                <span>Münz-Stern ist aktiv! Deine nächste Aufgabe bringt doppelte Münzen (2× 🪙).</span>
              </div>
            `
                : ''
            }

            ${
              entries.length === 0
                ? `
              <div class="py-8 text-center space-y-2">
                <div class="text-3xl">🎒</div>
                <div class="text-sm font-extrabold text-slate-800">Dein Rucksack ist noch leer</div>
                <p class="text-xs text-slate-500 px-4">
                  Schalte auf der Tages-Overworld den <strong>Toad-Basar 🍄</strong> frei, um Power-ups und echte Belohnungen mit deinen Münzen zu kaufen!
                </p>
              </div>
            `
                : `
              <div class="space-y-2 max-h-72 overflow-y-auto pr-1">
                ${entries
                  .map(([itemId, qty]) => {
                    const item = getCatalogItem(itemId);
                    if (!item) return '';
                    return `
                      <div class="p-3 rounded-2xl border-2 border-slate-200 bg-slate-50 flex items-center justify-between gap-2">
                        <div class="flex items-center gap-2.5">
                          <div class="w-10 h-10 rounded-2xl bg-white border border-slate-200 flex items-center justify-center text-xl flex-shrink-0">
                            ${item.icon}
                          </div>
                          <div>
                            <div class="text-xs font-extrabold text-slate-800">
                              ${escapeHtml(item.name)} <span class="text-purple-700">×${qty}</span>
                            </div>
                            <div class="text-xs text-slate-500">${escapeHtml(item.desc || '')}</div>
                          </div>
                        </div>
                        <button onclick="window.QuestApp.useInventoryItem('${item.id}')" class="btn-3d btn-3d-emerald px-3 py-1.5 rounded-xl text-xs font-extrabold flex-shrink-0">
                          ${item.kind === 'powerup' ? '⚡ Einsetzen' : '🎉 Einlösen'}
                        </button>
                      </div>
                    `;
                  })
                  .join('')}
              </div>
            `
            }

            <div class="pt-2 border-t border-slate-200 flex justify-end">
              <button onclick="window.QuestApp.closeModal()" class="btn-3d btn-3d-white px-4 py-2 rounded-xl text-xs font-extrabold">
                Schließen
              </button>
            </div>
          </div>
        </div>
      `;
      return;
    }

    // 2b. DAILY CHALLENGE GIFT MODAL (opened from top-right 🎁 icon in Overworld – no reroll!)
    if (selectedModalNode.modalType === 'challenge') {
      const challengeList = window.QUESTDAY_DATA.dailyChallenges;
      const chState = state.dailyChallengeState || { challengeIndex: 0, completed: false };
      const todayChallenge =
        challengeList[chState.challengeIndex % challengeList.length] || challengeList[0];

      modalRoot.innerHTML = `
        <div class="fixed inset-0 bg-slate-900/60 backdrop-blur-xs z-50 flex items-end sm:items-center justify-center p-3">
          <div class="bg-white w-full max-w-md rounded-3xl p-4 border-3 border-amber-400 shadow-2xl space-y-3">
            <div class="flex items-center justify-between">
              <span class="px-2.5 py-0.5 rounded-full text-xs font-extrabold bg-amber-100 text-amber-900">
                🎁 TAGES-GESCHENK (CHALLENGE)
              </span>
              <button onclick="window.QuestApp.closeModal()" class="w-8 h-8 rounded-full bg-slate-100 text-slate-600 font-bold text-xs">✕</button>
            </div>

            <div class="p-3.5 rounded-2xl bg-gradient-to-br from-amber-50 via-purple-50 to-rose-50 border-2 border-amber-200 space-y-2">
              <div class="flex items-center gap-2">
                <span class="text-2xl">${chState.completed ? '✅' : todayChallenge.icon}</span>
                <span class="text-xs font-bold px-2 py-0.5 rounded-full bg-purple-100 text-purple-800">${todayChallenge.category}</span>
              </div>
              <h3 class="text-sm font-extrabold text-slate-900 ${chState.completed ? 'line-through opacity-65' : ''}">
                ${escapeHtml(todayChallenge.title)}
              </h3>
              <p class="text-xs text-slate-600 leading-relaxed">${escapeHtml(todayChallenge.hint)}</p>
              <div class="pt-1 text-xs font-extrabold text-amber-900">
                Beute: +${todayChallenge.coins} 🪙 & +${todayChallenge.xp} XP
              </div>
            </div>

            <div class="flex items-center justify-end gap-2 pt-1">
              ${
                !chState.completed
                  ? `
                <button onclick="window.QuestApp.completeChallenge()" class="flex-1 btn-3d btn-3d-violet py-2.5 rounded-xl text-xs font-extrabold">
                  🎁 Geschenk öffnen & Belohnung holen!
                </button>
              `
                  : `
                <div class="flex-1 py-2 text-xs font-extrabold text-emerald-700 text-center bg-emerald-50 rounded-xl border border-emerald-200">
                  🎉 Heutiges Geschenk schon abgeholt!
                </div>
              `
              }
              <button onclick="window.QuestApp.closeModal()" class="btn-3d btn-3d-white px-3.5 py-2.5 rounded-xl text-xs font-extrabold">
                Schließen
              </button>
            </div>
          </div>
        </div>
      `;
      return;
    }

    // 3. OVERFLOW MODAL
    if (selectedModalNode.modalType === 'overflow') {
      const list = currentSchedule.overflowTasks;
      modalRoot.innerHTML = `
        <div class="fixed inset-0 bg-slate-900/60 backdrop-blur-xs z-50 flex items-end sm:items-center justify-center p-3">
          <div class="bg-white w-full max-w-md rounded-3xl p-4 border-2 border-rose-300 shadow-2xl space-y-3">
            <div class="flex items-center justify-between">
              <span class="px-2.5 py-0.5 rounded-full text-xs font-extrabold bg-rose-100 text-rose-800">
                ⚠️ Wochen-Überlauf (${list.length})
              </span>
              <button onclick="window.QuestApp.closeModal()" class="w-8 h-8 rounded-full bg-slate-100 text-slate-600 font-bold text-xs">✕</button>
            </div>
            <h3 class="text-base font-extrabold text-slate-800">
              Nicht alle Aufgaben passen in diese Woche!
            </h3>
            <p class="text-xs text-slate-600 leading-relaxed">
              Bei deiner aktuellen Stufe <strong>${currentSchedule.ambition.emoji} ${currentSchedule.ambition.name}</strong> ist die Woche voll. Welche Aufgaben wollen wir rauswerfen oder brauchst du diese Woche eine höhere Ambitionsstufe?
            </p>

            <div class="space-y-2 max-h-56 overflow-y-auto pr-1">
              ${list
                .map(
                  (t) => `
                <div class="p-2.5 rounded-xl bg-slate-50 border border-slate-200 flex items-center justify-between gap-2">
                  <div>
                    <div class="text-xs font-extrabold text-slate-800">${escapeHtml(t.title)}</div>
                    <div class="text-xs text-slate-500">${t.effectiveDuration} Min • ${
                    t.isProjectSession
                      ? '🌀 Bonuswelt-Session'
                      : t.importance === 'critical'
                      ? '🔴 Kritisch'
                      : t.importance === 'high'
                      ? '🟡 Wichtig'
                      : '🟢 Normal'
                  }</div>
                  </div>
                  <button onclick="window.QuestApp.dropOverflowTask('${t.id}', ${Boolean(
                    t.isProjectSession || t.isProjectStage
                  )}, '${t.projectId || ''}')" class="px-2.5 py-1.5 rounded-xl bg-rose-100 hover:bg-rose-200 text-rose-800 text-xs font-extrabold flex-shrink-0">
                    🗑️ Rauswerfen
                  </button>
                </div>
              `
                )
                .join('')}
            </div>

            <div class="pt-2 border-t border-slate-200 flex items-center justify-between gap-2">
              <button onclick="window.QuestApp.setAmbition('ambitious'); window.QuestApp.closeModal();" class="btn-3d btn-3d-amber px-3 py-2 rounded-xl text-xs font-extrabold flex-1">
                🔥 Auf „Ambitioniert“ erhöhen
              </button>
              <button onclick="window.QuestApp.closeModal()" class="btn-3d btn-3d-white px-3 py-2 rounded-xl text-xs font-extrabold">
                Schließen
              </button>
            </div>
          </div>
        </div>
      `;
      return;
    }

    // 4. STANDARD / BOSS / CAMPFIRE / PROJECT SESSION NODE MODAL
    const n = selectedModalNode;
    const isBoss = n.type === 'boss' || n.type === 'hard';
    const isProject = n.type === 'project';
    const isDayFinale = n.type === 'boss';
    const isCampfire = n.type === 'campfire';
    const isEvent = n.type === 'event';
    const hpPct =
      (isBoss || isProject) && n.hpTotal
        ? Math.round((n.hpRemaining / n.hpTotal) * 100)
        : 100;
    const bombsOwned = (state.inventory && state.inventory['pu-bomb']) || 0;

    modalRoot.innerHTML = `
      <div class="fixed inset-0 bg-slate-900/60 backdrop-blur-xs z-50 flex items-end sm:items-center justify-center p-3">
        <div class="bg-white w-full max-w-md rounded-3xl p-4 border-2 ${
          isProject
            ? 'border-purple-400'
            : isBoss
            ? 'border-rose-300'
            : isCampfire
            ? 'border-teal-300'
            : 'border-emerald-300'
        } shadow-2xl space-y-3">
          <div class="flex items-center justify-between">
            <span class="px-2.5 py-0.5 rounded-full text-xs font-extrabold ${
              isProject
                ? 'bg-purple-100 text-purple-900'
                : isBoss
                ? 'bg-rose-100 text-rose-800'
                : isCampfire
                ? 'bg-teal-100 text-teal-800'
                : 'bg-emerald-100 text-emerald-800'
            }">
              ${
                isProject
                  ? `🌀 BONUSWELT-SESSION (${n.sessionNum || 1}/${n.sessionTotal || 1})`
                  : isDayFinale
                  ? `🏰 TAGES-BOSS (${n.levelCode})`
                  : n.type === 'hard'
                  ? `⚔️ SCHWERES LEVEL (${n.levelCode})`
                  : isCampfire
                  ? '🏕️ LAGERFEUER-PAUSE'
                  : isEvent
                  ? '📅 FESTER TERMIN'
                  : `⭐ LEVEL ${n.levelCode}`
              }
            </span>
            <button onclick="window.QuestApp.closeModal()" class="w-8 h-8 rounded-full bg-slate-100 text-slate-600 font-bold text-xs">✕</button>
          </div>

          <div>
            <div class="text-xs font-bold text-slate-500">🕒 ${n.startTime} – ${n.endTime} Uhr (${n.durationMinutes} Min)</div>
            <h3 class="text-base font-extrabold text-slate-800 mt-0.5">${escapeHtml(n.title)}</h3>
            ${
              isProject && n.projectTitle
                ? `<div class="text-xs font-bold text-purple-700 mt-0.5">Projekt: ${escapeHtml(
                    n.projectTitle
                  )} • Session ${n.sessionNum || 1}/${n.sessionTotal || 1}</div>`
                : ''
            }
          </div>

          ${
            isBoss
              ? `
            <div class="p-3 rounded-2xl bg-rose-50 border border-rose-200 space-y-2">
              <div class="flex justify-between text-xs font-extrabold text-rose-900">
                <span>${isDayFinale ? '🏰 Tages-Boss HP (Finale vor Feierabend)' : '⚔️ Fokus-Level HP (Früh im Tag geplant)'}</span>
                <span>${n.hpRemaining} / ${n.hpTotal} HP</span>
              </div>
              <div class="w-full h-3 bg-rose-200 rounded-full overflow-hidden">
                <div class="h-full bg-gradient-to-r from-rose-500 to-orange-500 rounded-full transition-all duration-300" style="width: ${hpPct}%"></div>
              </div>
              <p class="text-xs text-rose-800">
                ${
                  isDayFinale && !n.isHard
                    ? 'Letzte Aufgabe des Tages! Besiege diesen Tages-Boss, um die Feierabend-Flagge zu hissen.'
                    : 'Tipp: Jede 30-Minuten-Etappe zieht <strong>30 HP</strong> ab – du musst nicht alles am Stück machen!'
                }
              </p>
            </div>
          `
              : ''
          }

          ${
            isProject
              ? `
            <div class="p-3 rounded-2xl bg-purple-50 border border-purple-200 text-xs text-purple-950 leading-relaxed">
              🌀 <strong>Bonuswelt-Fortschritt:</strong> Wenn du diese Session abschließt, wächst dein Pfad in der durchgängigen Bonuswelt dauerhaft weiter!
            </div>
          `
              : ''
          }

          ${
            isCampfire
              ? `
            <div class="p-3 rounded-2xl bg-teal-50 border border-teal-200 text-xs text-teal-900 leading-relaxed">
              ☕ <strong>Warum diese Pause?</strong> Dein Auto-Planer hat dieses Lagerfeuer bewusst direkt nach einer Fokus-Etappe eingeplant, damit dein Gehirn regeneriert.
            </div>
          `
              : ''
          }

          <!-- Live Focus Timer Display -->
          <div class="p-2.5 rounded-2xl bg-slate-100 border border-slate-200 flex items-center justify-between">
            <div>
              <div class="text-xs font-bold text-slate-500">Live Fokus-Timer</div>
              <div id="modal-timer-display" class="text-sm font-extrabold font-mono text-slate-800">
                ${formatTimer(activeTimerSeconds || n.durationMinutes * 60)}
              </div>
            </div>
            <button onclick="window.QuestApp.toggleFocusTimer(${n.durationMinutes})" class="px-3 py-1.5 rounded-xl bg-white border border-slate-300 text-xs font-extrabold text-slate-800 shadow-xs">
              ${activeTimerInterval ? '⏸️ Pause' : '▶️ Timer starten'}
            </button>
          </div>

          <!-- Action Buttons -->
          <div class="flex flex-col gap-2 pt-1">
            ${
              isBoss && !n.completed && n.hpRemaining > 30
                ? `
              <button onclick="window.QuestApp.attackBossStage('${n.id}')" class="w-full btn-3d btn-3d-amber py-2.5 rounded-xl text-xs font-extrabold">
                ⚔️ 30-Min-Etappe geschafft! (-30 HP & +25 🪙)
              </button>
            `
                : ''
            }

            ${
              isEvent && n.eventId
                ? `
              <button onclick="window.QuestApp.toggleEventComplete('${n.eventId}')" class="w-full btn-3d ${
                    n.completed ? 'btn-3d-white' : 'btn-3d-sky'
                  } py-2.5 rounded-xl text-xs font-extrabold">
                ${n.completed ? '↩️ Termin wieder als offen markieren' : '✅ Termin erledigt (Punkt blau markieren)'}
              </button>
            `
                : ''
            }

            ${
              !n.completed && !isEvent
                ? `
              <button onclick="window.QuestApp.completeNode('${n.id}')" class="w-full btn-3d ${
                    isProject
                      ? 'btn-3d-violet'
                      : isBoss
                      ? 'btn-3d-rose'
                      : isCampfire
                      ? 'btn-3d-teal'
                      : 'btn-3d-emerald'
                  } py-2.5 rounded-xl text-xs font-extrabold">
                ${
                  isProject
                    ? '🌀 Projekt-Session in Bonuswelt abschließen (+65 🪙 & +85 XP)'
                    : isBoss
                    ? '🏆 Boss komplett besiegen! (+60 🪙 & +80 XP)'
                    : isCampfire
                    ? '🏕️ Rast genossen (+15 🪙 Erholungs-Bonus)'
                    : '✅ Level abschließen (+30 🪙 & +40 XP)'
                }
              </button>
            `
                : ''
            }

            ${
              !n.completed && n.taskId && !isProject && bombsOwned > 0
                ? `
              <button onclick="window.QuestApp.useBombOnTask('${n.taskId}')" class="w-full py-2 rounded-xl border-2 border-amber-300 bg-amber-50 text-amber-900 text-xs font-extrabold hover:bg-amber-100">
                💣 Verschiebe-Bombe zünden (${bombsOwned} im Rucksack) → Auf morgen schieben
              </button>
            `
                : ''
            }

            ${
              !isCampfire
                ? `
              <div class="flex items-center justify-between gap-2 pt-1">
                <a href="${window.QuestScheduler.createGoogleCalendarUrl(
                  n
                )}" target="_blank" rel="noopener" class="flex-1 text-center py-2 rounded-xl border border-slate-200 text-xs font-bold text-blue-600 hover:bg-blue-50">
                  📅 In Google Kalender öffnen ↗
                </a>
                ${
                  n.taskId && !n.isProjectStage && !isProject
                    ? `
                  <button onclick="window.QuestApp.deleteTask('${n.taskId}')" class="px-3 py-2 rounded-xl border border-rose-200 text-xs font-bold text-rose-600 hover:bg-rose-50">
                    🗑️ Löschen
                  </button>
                `
                    : isEvent && n.eventId
                    ? `
                  <button onclick="window.QuestApp.deleteEvent('${n.eventId}')" class="px-3 py-2 rounded-xl border border-rose-200 text-xs font-bold text-rose-600 hover:bg-rose-50">
                    🗑️ Termin löschen
                  </button>
                `
                    : ''
                }
              </div>
            `
                : ''
            }
          </div>
        </div>
      </div>
    `;
  }

  function formatTimer(totalSec) {
    const m = Math.floor(totalSec / 60);
    const s = totalSec % 60;
    return (m < 10 ? '0' + m : m) + ':' + (s < 10 ? '0' + s : s);
  }

  // Helper to locate a node across either the selected day or any day in the week
  function findNodeById(nodeId, optionalDayIndex) {
    if (typeof optionalDayIndex === 'number' && currentSchedule.weekDays[optionalDayIndex]) {
      const foundInOpt = currentSchedule.weekDays[optionalDayIndex].nodes.find(
        (n) => n.id === nodeId
      );
      if (foundInOpt) return foundInOpt;
    }
    const currentDay =
      currentSchedule.weekDays[state.selectedDayIndex] || currentSchedule.weekDays[0];
    const foundCurrent = currentDay.nodes.find((n) => n.id === nodeId);
    if (foundCurrent) return foundCurrent;

    for (const d of currentSchedule.weekDays) {
      const f = d.nodes.find((n) => n.id === nodeId);
      if (f) return f;
    }
    return null;
  }

  // Public Controller Actions
  window.QuestApp = {
    selectDay(idx) {
      state.selectedDayIndex = idx;
      uiState.shouldFocusCurrentNode = true;
      saveState();
      render();
    },

    setTheme(themeId) {
      const valid = themeId === 'zelda' || themeId === 'solo' ? themeId : 'paper';
      state.theme = valid;
      state.worldView = 'day';
      uiState.shouldFocusCurrentNode = true;
      saveState();
      SoundFX.coin();
      const msg =
        valid === 'solo'
          ? 'System aktiviert. Arise.'
          : valid === 'zelda'
          ? 'Sheikah-Karte synchronisiert.'
          : 'Paper Mario Craft aktiviert!';
      showToast(msg);
      render();
    },

    setTab(tabId) {
      state.activeTab = tabId;
      if (tabId === 'overworld') {
        uiState.shouldFocusCurrentNode = true;
      }
      saveState();
      render();
    },

    setWorldView(viewMode) {
      state.worldView = viewMode === 'bonus' ? 'bonus' : 'day';
      uiState.shouldFocusCurrentNode = true;
      saveState();
      SoundFX.coin();
      render();
    },

    enterBonusPortal(projectId) {
      state.activeTab = 'overworld';
      state.worldView = 'bonus';
      uiState.shouldFocusCurrentNode = true;
      saveState();
      SoundFX.bossDefeat();
      showToast('🌀 Portal durchschritten! Willkommen in der Projekt-Bonuswelt.');
      render();
    },

    toggleManageList(listKey) {
      if (listKey === 'tasks') {
        uiState.manageTasksOpen = !uiState.manageTasksOpen;
      } else if (listKey === 'events') {
        uiState.manageEventsOpen = !uiState.manageEventsOpen;
      }
      render();
    },

    setCalendarView(mode) {
      uiState.calendarView = mode === 'week' ? 'week' : 'day';
      render();
    },

    openChallengeModal() {
      SoundFX.coin();
      selectedModalNode = { modalType: 'challenge' };
      renderActiveModal();
    },

    toggleEventComplete(eventId) {
      const ev = (state.events || []).find((e) => e.id === eventId);
      if (!ev) return;
      ev.completed = !ev.completed;
      saveState();
      if (ev.completed) SoundFX.coin();
      uiState.shouldFocusCurrentNode = true;
      this.closeModal();
      render();
    },

    cycleAmbition() {
      const order = ['relaxed', 'medium', 'ambitious'];
      const next = order[(order.indexOf(state.ambitionMode) + 1) % order.length];
      this.setAmbition(next);
    },

    setAmbition(modeId) {
      state.ambitionMode = modeId;
      saveState();
      SoundFX.coin();
      const m = window.QUESTDAY_DATA.ambitionModes[modeId];
      showToast(`Wochen-Ambition auf „${m.emoji} ${m.name}“ angepasst!`);
      render();
    },

    setChronotype(chronoId) {
      state.chronotype = chronoId;
      saveState();
      SoundFX.coin();
      const c = window.QUESTDAY_DATA.chronotypes[chronoId];
      showToast(`Biorhythmus: ${c.emoji} ${c.name} aktiviert!`);
      render();
    },

    toggleSound() {
      state.soundEnabled = state.soundEnabled === false ? true : false;
      saveState();
      render();
    },

    completeChallenge() {
      if (!state.dailyChallengeState || state.dailyChallengeState.completed) return;
      const ch =
        window.QUESTDAY_DATA.dailyChallenges[
          state.dailyChallengeState.challengeIndex %
            window.QUESTDAY_DATA.dailyChallenges.length
        ];
      state.dailyChallengeState.completed = true;
      SoundFX.bossDefeat();
      awardRewards(ch.coins, ch.xp, 'Tages-Challenge gemeistert!');
      uiState.shouldFocusCurrentNode = true;
      this.closeModal();
      render();
    },

    toggleShield(dateStr) {
      state.shieldedDays = state.shieldedDays || {};
      state.shieldedDays[dateStr] = !state.shieldedDays[dateStr];
      saveState();
      SoundFX.campfire();
      showToast(
        state.shieldedDays[dateStr]
          ? '🛡️ Notfall-Schild aktiviert! Aufgaben wurden auf die Woche verteilt.'
          : '🛡️ Notfall-Schild aufgehoben.'
      );
      render();
    },

    openToadShop(dateStr) {
      SoundFX.coin();
      selectedModalNode = { modalType: 'shop', dateStr: dateStr || state.todayStr };
      renderActiveModal();
    },

    buyShopItem(dateStr, itemId) {
      const day =
        currentSchedule.weekDays.find((d) => d.dateStr === dateStr) ||
        currentSchedule.weekDays[state.selectedDayIndex] ||
        currentSchedule.weekDays[0];
      const displayNodes = buildDayOverworldDisplayNodes(day);
      const shopNode = displayNodes.find((n) => n.type === 'shop');
      if (shopNode && !shopNode.unlocked) {
        showToast('🔒 Erledige erst die Station direkt vor dem Basar!');
        return;
      }

      const shop = getDailyToadShop(dateStr, 3);
      const item = getCatalogItem(itemId);
      if (!item) return;

      const maxPerItem = window.QUESTDAY_DATA.shopConfig?.maxPerItem || 2;
      const bought = (shop.purchased && shop.purchased[itemId]) || 0;
      if (bought >= maxPerItem) {
        showToast('Dieses Item ist heute schon ausverkauft!');
        return;
      }
      if ((state.coins || 0) < item.cost) {
        showToast('Nicht genug Münzen! Schließe noch ein Level ab.');
        return;
      }

      state.coins -= item.cost;
      if (!state.shopState || state.shopState.dateStr !== dateStr) {
        state.shopState = { dateStr, purchases: {} };
      }
      state.shopState.purchases = state.shopState.purchases || {};
      state.shopState.purchases[itemId] = bought + 1;
      state.inventory = state.inventory || {};
      state.inventory[itemId] = (state.inventory[itemId] || 0) + 1;

      saveState();
      SoundFX.bossDefeat();
      showToast(`🛍️ „${item.name}“ gekauft und in den Rucksack gelegt!`);
      render();
      selectedModalNode = { modalType: 'shop', dateStr };
      renderActiveModal();
    },

    openBackpack() {
      SoundFX.coin();
      selectedModalNode = { modalType: 'backpack' };
      renderActiveModal();
    },

    useInventoryItem(itemId) {
      if (!state.inventory || !state.inventory[itemId] || state.inventory[itemId] <= 0) {
        return;
      }
      const item = getCatalogItem(itemId);
      if (!item) return;

      const currentDay =
        currentSchedule.weekDays[state.selectedDayIndex] || currentSchedule.weekDays[0];

      if (item.kind === 'powerup') {
        if (itemId === 'pu-dice') {
          state.coins = (state.coins || 0) + 20;
          showToast('🪙 Alter Würfel gegen 20 Münzen eingetauscht!');
        } else if (itemId === 'pu-rest') {
          state.breakBoosts = state.breakBoosts || {};
          state.breakBoosts[currentDay.dateStr] =
            (state.breakBoosts[currentDay.dateStr] || 0) + 15;
          showToast('🏕️ Super-Lagerfeuer aktiv! Heute +15 Min längere Erholungspausen.');
        } else if (itemId === 'pu-star') {
          state.coinStarActive = (state.coinStarActive || 0) + 1;
          showToast('⭐ Münz-Stern aktiviert! Dein nächstes Level bringt 2× Münzen.');
        } else if (itemId === 'pu-bomb') {
          // Find the first open regular task on the currently selected day
          const openTaskNode = (currentDay.nodes || []).find(
            (n) => (n.type === 'task' || n.type === 'hard' || n.type === 'boss') && !n.completed && n.taskId
          );
          if (!openTaskNode) {
            showToast('Keine offene Tages-Aufgabe zum Verschieben auf dieser Karte!');
            return;
          }
          const t = (state.tasks || []).find((x) => x.id === openTaskNode.taskId);
          if (t) {
            t.postponedUntil = window.QuestScheduler.addDays(currentDay.dateStr, 1);
          }
          showToast(`💣 Verschiebe-Bombe! „${openTaskNode.title}“ schuldfrei auf morgen geschoben.`);
        }
      } else {
        showToast(`🎉 Gutschein eingelöst: Gönn dir jetzt „${item.name}“ im echten Leben!`);
      }

      state.inventory[itemId] -= 1;
      if (state.inventory[itemId] <= 0) delete state.inventory[itemId];

      saveState();
      SoundFX.bossDefeat();
      render();
      selectedModalNode = { modalType: 'backpack' };
      renderActiveModal();
    },

    useBombOnTask(taskId) {
      if (!state.inventory || !state.inventory['pu-bomb'] || state.inventory['pu-bomb'] <= 0) {
        return;
      }
      const currentDay =
        currentSchedule.weekDays[state.selectedDayIndex] || currentSchedule.weekDays[0];
      const t = (state.tasks || []).find((x) => x.id === taskId);
      if (!t) return;

      t.postponedUntil = window.QuestScheduler.addDays(currentDay.dateStr, 1);
      state.inventory['pu-bomb'] -= 1;
      if (state.inventory['pu-bomb'] <= 0) delete state.inventory['pu-bomb'];

      saveState();
      SoundFX.bossDefeat();
      this.closeModal();
      showToast(`💣 „${t.title}“ per Bombe schuldfrei auf morgen geschoben!`);
      render();
    },

    openNodeModal(nodeId, optionalDayIndex) {
      const found = findNodeById(nodeId, optionalDayIndex);
      if (!found) return;
      if (activeTimerInterval) {
        clearInterval(activeTimerInterval);
        activeTimerInterval = null;
      }
      activeTimerSeconds = (found.durationMinutes || 30) * 60;
      selectedModalNode = found;
      renderActiveModal();
    },

    openOverflowModal() {
      selectedModalNode = { modalType: 'overflow' };
      renderActiveModal();
    },

    closeModal() {
      if (activeTimerInterval) {
        clearInterval(activeTimerInterval);
        activeTimerInterval = null;
      }
      selectedModalNode = null;
      renderActiveModal();
    },

    toggleFocusTimer(defaultMins) {
      if (activeTimerInterval) {
        clearInterval(activeTimerInterval);
        activeTimerInterval = null;
        renderActiveModal();
        return;
      }
      if (!activeTimerSeconds) activeTimerSeconds = defaultMins * 60;
      activeTimerInterval = setInterval(() => {
        activeTimerSeconds = Math.max(0, activeTimerSeconds - 1);
        const disp = document.getElementById('modal-timer-display');
        if (disp) disp.textContent = formatTimer(activeTimerSeconds);
        if (activeTimerSeconds <= 0) {
          clearInterval(activeTimerInterval);
          activeTimerInterval = null;
          SoundFX.bossDefeat();
          showToast('⏰ Fokus-Timer abgelaufen! Zeit für deine Belohnung.');
        }
      }, 1000);
      renderActiveModal();
    },

    attackBossStage(nodeId) {
      const node = findNodeById(nodeId);
      if (!node) return;

      const task = (state.tasks || []).find((t) => t.id === node.taskId);
      if (task) {
        task.hpTotal = task.hpTotal || task.durationMinutes || 60;
        const currentHp =
          typeof task.hpRemaining === 'number' ? task.hpRemaining : task.hpTotal;
        task.hpRemaining = Math.max(0, currentHp - 30);
        task.durationMinutes = Math.max(30, task.hpRemaining);
        if (task.hpRemaining <= 0) {
          task.completed = true;
          task.completedDate = state.todayStr;
          task.scheduledStart = node.startTime;
          task.scheduledEnd = node.endTime;
        }
      }

      SoundFX.bossHit();
      awardRewards(25, 35, '⚔️ Boss-Etappe (-30 HP) getroffen!');
      uiState.shouldFocusCurrentNode = true;
      this.closeModal();
      render();
    },

    completeNode(nodeId) {
      const node = findNodeById(nodeId);
      if (!node) return;

      if (node.type === 'campfire') {
        if (state.completedCampfires && state.completedCampfires[node.id]) {
          this.closeModal();
          return;
        }
        state.completedCampfires = state.completedCampfires || {};
        state.completedCampfires[node.id] = true;
        SoundFX.campfire();
        awardRewards(15, 20, '🏕️ Lagerfeuer-Pause genossen!');
        this.closeModal();
        render();
        return;
      }

      // Project Session in the Continuous Bonus World
      if (node.type === 'project' || (node.isProjectStage && node.projectId)) {
        state.completedProjectStages = state.completedProjectStages || {};
        state.completedProjectStages[node.taskId] = true;

        const proj = (state.projects || []).find((p) => p.id === node.projectId);
        let milestoneFinished = false;
        let bigProjectFinished = false;
        let msTitle = node.milestoneTitle || (proj ? proj.title : 'Projekt');

        if (proj) {
          const ms =
            (proj.milestones || []).find((m) => m.id === node.milestoneId) ||
            window.QuestScheduler.activeMilestone(proj);
          if (ms) {
            msTitle = ms.title;
            ms.completedSessions = Math.min(
              ms.totalSessions || 1,
              (ms.completedSessions || 0) + 1
            );
            if (ms.completedSessions >= (ms.totalSessions || 1)) {
              milestoneFinished = true;
            }
          }

          const currentWorldIdx = state.bonusWorldIndex || 0;
          state.bonusLog = state.bonusLog || [];
          state.bonusLog.push({
            id: 'bl-' + Date.now(),
            type: 'session',
            projectId: proj.id,
            milestoneId: ms ? ms.id : node.milestoneId || null,
            projectTitle: proj.title,
            milestoneTitle: msTitle,
            label: `${msTitle} (Session ${ms ? ms.completedSessions : 1}/${
              ms ? ms.totalSessions : 1
            })`,
            date: state.todayStr,
            weekKey: window.QuestScheduler.weekKey(node.dateStr || state.todayStr),
            startTime: node.dateStr === state.todayStr ? node.startTime : null,
            endTime: node.dateStr === state.todayStr ? node.endTime : null,
            minutes: node.durationMinutes || proj.sessionMinutes || 60,
            worldIndex: currentWorldIdx
          });

          if (milestoneFinished) {
            state.bonusLog.push({
              id: 'bl-mon-' + Date.now(),
              type: 'milestone_complete',
              projectId: proj.id,
              projectTitle: proj.title,
              milestoneTitle: msTitle,
              label: `🏆 Meilenstein-Monument: ${msTitle}`,
              date: state.todayStr,
              worldIndex: currentWorldIdx
            });
          }

          const totals = window.QuestScheduler.projectTotals(proj);
          if (totals.remaining === 0) {
            proj.completed = true;
            if (proj.kind === 'big') {
              bigProjectFinished = true;
              state.bonusWorldIndex = currentWorldIdx + 1;
            }
          }
        }

        SoundFX.bossDefeat();
        if (bigProjectFinished) {
          awardRewards(
            150,
            200,
            `👑 Großprojekt „${proj.title}“ vollendet! Eine neue Bonuswelt-Ära beginnt!`
          );
        } else if (milestoneFinished) {
          awardRewards(
            100,
            130,
            `🏆 Monument errichtet! „${msTitle}“ in der Bonuswelt abgeschlossen!`
          );
        } else {
          awardRewards(65, 85, '🌀 Bonuswelt-Session gemeistert!');
        }

        this.closeModal();
        render();
        return;
      }

      const task = (state.tasks || []).find((t) => t.id === node.taskId);
      if (task) {
        task.completed = true;
        task.completedDate = state.todayStr;
        task.hpRemaining = 0;
        task.scheduledStart = node.startTime;
        task.scheduledEnd = node.endTime;
      }

      if (node.type === 'boss') {
        SoundFX.bossDefeat();
        awardRewards(60, 80, '🏰 Tages-Boss besiegt & Feierabend erreicht!');
      } else if (node.type === 'hard') {
        SoundFX.bossDefeat();
        awardRewards(50, 70, '⚔️ Schweres Fokus-Level gemeistert!');
      } else {
        SoundFX.coin();
        awardRewards(30, 40, '✅ Level abgeschlossen!');
      }

      uiState.shouldFocusCurrentNode = true;
      this.closeModal();
      render();
    },

    deleteTask(taskId) {
      state.tasks = (state.tasks || []).filter((t) => t.id !== taskId);
      saveState();
      this.closeModal();
      showToast('🗑️ Aufgabe entfernt.');
      render();
    },

    clearCompletedTasks() {
      const before = (state.tasks || []).length;
      state.tasks = (state.tasks || []).filter((t) => !t.completed);
      const removed = before - state.tasks.length;
      saveState();
      showToast(`🧹 ${removed} erledigte Aufgabe(n) entfernt.`);
      render();
    },

    deleteEvent(eventId) {
      state.events = (state.events || []).filter((ev) => ev.id !== eventId);
      saveState();
      this.closeModal();
      showToast('🗑️ Kalendereintrag entfernt.');
      render();
    },

    dropOverflowTask(taskId, isProjectStage, projectId) {
      const wk = window.QuestScheduler.weekKey(state.todayStr);
      if (isProjectStage && projectId) {
        const proj = (state.projects || []).find((p) => p.id === projectId);
        if (proj) {
          proj.pausedWeeks = proj.pausedWeeks || {};
          proj.pausedWeeks[wk] = true;
        }
      } else {
        state.tasks = (state.tasks || []).filter((t) => t.id !== taskId);
      }
      saveState();
      showToast('Aufgabe für diese Woche aussortiert!');
      render();
      if (currentSchedule.overflowTasks.length === 0) {
        this.closeModal();
      } else {
        this.openOverflowModal();
      }
    },

    handleAddTask(e) {
      e.preventDefault();
      const title = document.getElementById('task-title').value.trim();
      if (!title) return;
      const category = document.getElementById('task-category').value;
      let durationMinutes = parseInt(
        document.getElementById('task-duration').value,
        10
      );
      const importance = document.getElementById('task-importance').value;
      const timeAvailability = document.getElementById('task-tightness').value;
      const deadline = document.getElementById('task-deadline').value || state.todayStr;
      const fixedStartTime = (document.getElementById('task-start')?.value || '').trim() || null;
      let fixedEndTime = (document.getElementById('task-end')?.value || '').trim() || null;

      if (fixedStartTime && fixedEndTime) {
        const [sh, sm] = fixedStartTime.split(':').map(Number);
        const [eh, em] = fixedEndTime.split(':').map(Number);
        const diff = eh * 60 + em - (sh * 60 + sm);
        if (diff >= 10) {
          durationMinutes = diff;
        } else {
          fixedEndTime = null;
        }
      } else if (!fixedStartTime) {
        fixedEndTime = null;
      }

      state.tasks.push({
        id: 't-' + Date.now(),
        title,
        category,
        importance,
        timeAvailability,
        deadline,
        fixedDate: fixedStartTime ? deadline : null,
        fixedStartTime,
        fixedEndTime,
        durationMinutes,
        hpTotal: durationMinutes,
        hpRemaining: durationMinutes,
        completed: false
      });

      // Stay in the "Eintragen" tab so multiple tasks/events can be entered smoothly
      saveState();
      SoundFX.coin();
      showToast(
        fixedStartTime
          ? `🕒 „${title}“ fest für ${deadline} um ${fixedStartTime} Uhr eingetragen!`
          : `🗺️ „${title}“ automatisch eingeplant!`
      );
      render();
    },

    handleAddEvent(e) {
      e.preventDefault();
      const title = document.getElementById('ev-title').value.trim();
      const date = document.getElementById('ev-date').value;
      const startTime = document.getElementById('ev-start').value;
      const endTime = document.getElementById('ev-end').value;
      if (!title || !date) return;

      state.events.push({
        id: 'ev-' + Date.now(),
        title,
        date,
        startTime,
        endTime,
        source: 'local',
        category: 'work'
      });

      // Remember the last entered event date and stay in the "Eintragen" tab
      state.lastEventDate = date;
      saveState();
      SoundFX.coin();
      showToast(`📅 Termin „${title}“ (${date}, ${startTime}–${endTime}) eingetragen!`);
      render();
    },

    handleAddProject(e) {
      e.preventDefault();
      const activeCount = (state.projects || []).filter((p) => {
        const tot = window.QuestScheduler.projectTotals(p);
        return tot.completed < tot.total;
      }).length;
      const maxActive = window.QUESTDAY_DATA.projectConfig?.maxActiveProjects || 2;
      if (activeCount >= maxActive) {
        showToast(`⚠️ Maximal ${maxActive} aktive Projekte gleichzeitig erlaubt!`);
        return;
      }

      const title = document.getElementById('proj-title').value.trim();
      if (!title) return;
      const sessionMinutes =
        parseInt(document.getElementById('proj-session-mins').value, 10) || 60;
      const sessionsPerWeek =
        parseInt(document.getElementById('proj-weekly-quota').value, 10) || 2;
      const deadline =
        document.getElementById('proj-deadline').value ||
        window.QuestScheduler.addDays(state.todayStr, 21);
      const mediumSessions =
        parseInt(document.getElementById('proj-medium-sessions').value, 10) || 4;

      const milestoneRows = document.querySelectorAll(
        '#milestone-rows-container .milestone-row'
      );
      const rawMilestones = Array.from(milestoneRows)
        .map((row, idx) => {
          const mTitle = (row.querySelector('.ms-title')?.value || '').trim();
          const mSess =
            parseInt(row.querySelector('.ms-sessions')?.value, 10) || 3;
          const mDl =
            row.querySelector('.ms-deadline')?.value || deadline;
          if (!mTitle) return null;
          return {
            id: `ms-${Date.now()}-${idx + 1}`,
            title: mTitle,
            totalSessions: mSess,
            completedSessions: 0,
            deadline: mDl
          };
        })
        .filter(Boolean);

      const isBig = rawMilestones.length > 0;
      const milestones = isBig
        ? rawMilestones
        : [
            {
              id: `ms-${Date.now()}-1`,
              title,
              totalSessions: mediumSessions,
              completedSessions: 0,
              deadline
            }
          ];

      state.projects.push({
        id: 'proj-' + Date.now(),
        title,
        kind: isBig ? 'big' : 'medium',
        importance: 'high',
        sessionMinutes,
        sessionsPerWeek,
        deadline,
        pausedWeeks: {},
        milestones
      });

      saveState();
      SoundFX.bossDefeat();
      showToast(
        isBig
          ? `🏰 Großprojekt „${title}“ mit ${milestones.length} Meilensteinen gestartet!`
          : `🎯 Mittelfristiges Projekt „${title}“ in der Bonuswelt gestartet!`
      );
      render();
    },

    adjustProjectQuota(projId, delta) {
      const p = (state.projects || []).find((x) => x.id === projId);
      if (!p) return;
      p.sessionsPerWeek = Math.max(1, Math.min(7, (p.sessionsPerWeek || 2) + delta));
      saveState();
      SoundFX.coin();
      showToast(`🌀 „${p.title}“: ${p.sessionsPerWeek} Sessions/Woche eingestellt.`);
      render();
    },

    toggleProjectPause(projId) {
      const p = (state.projects || []).find((x) => x.id === projId);
      if (!p) return;
      const wk = window.QuestScheduler.weekKey(state.todayStr);
      p.pausedWeeks = p.pausedWeeks || {};
      p.pausedWeeks[wk] = !p.pausedWeeks[wk];
      saveState();
      showToast(
        p.pausedWeeks[wk]
          ? '⏸️ Projekt-Sessions für diese Woche pausiert.'
          : '▶️ Projekt-Sessions wieder in den Wochenplan aufgenommen!'
      );
      render();
    },

    deleteProject(projId) {
      state.projects = (state.projects || []).filter((p) => p.id !== projId);
      saveState();
      showToast('🗑️ Projekt entfernt.');
      render();
    },

    addMilestoneInputRow() {
      const container = document.getElementById('milestone-rows-container');
      if (!container) return;
      const count = container.querySelectorAll('.milestone-row').length + 1;
      const defaultDate = window.QuestScheduler.addDays(state.todayStr, count * 7);
      const row = document.createElement('div');
      row.className = 'milestone-row grid grid-cols-12 gap-1 items-center';
      row.innerHTML = `
        <input type="text" placeholder="${count}. Meilenstein" class="ms-title col-span-5 px-2 py-1.5 rounded-lg border border-purple-200 text-xs bg-white" />
        <input type="number" min="1" max="25" placeholder="Sess." value="3" class="ms-sessions col-span-2 px-1 py-1.5 rounded-lg border border-purple-200 text-xs bg-white text-center font-bold" title="Anzahl Sessions à gewählter Dauer" />
        <input type="date" value="${defaultDate}" class="ms-deadline col-span-4 px-1 py-1.5 rounded-lg border border-purple-200 text-xs bg-white" title="Deadline des Meilensteins" />
        <button type="button" onclick="window.QuestApp.removeMilestoneInputRow(this)" class="col-span-1 text-slate-400 hover:text-rose-600 font-extrabold text-xs text-center" title="Entfernen">✕</button>
      `;
      container.appendChild(row);
      SoundFX.coin();
    },

    removeMilestoneInputRow(btn) {
      const row = btn && btn.closest ? btn.closest('.milestone-row') : null;
      if (row) {
        row.remove();
      }
    },

    addCustomReward(e) {
      e.preventDefault();
      const icon = (document.getElementById('rew-icon')?.value || '🎁').trim();
      const name = (document.getElementById('rew-name')?.value || '').trim();
      const cost = parseInt(document.getElementById('rew-cost')?.value, 10) || 80;
      if (!name) return;

      state.rewards = state.rewards || [];
      state.rewards.push({
        id: 'rew-' + Date.now(),
        name,
        icon,
        cost,
        desc: 'Persönliche Echte-Welt-Belohnung'
      });

      saveState();
      SoundFX.coin();
      showToast(`🍄 „${name}“ (${cost} 🪙) zum Toad-Basar-Pool hinzugefügt!`);
      render();
    },

    deleteReward(rewId) {
      state.rewards = (state.rewards || []).filter((r) => r.id !== rewId);
      saveState();
      showToast('Belohnung aus dem Pool entfernt.');
      render();
    },

    submitWeeklyFeedback(rating) {
      if (rating === 'overwhelmed') {
        state.capacityMultiplier = Math.max(
          0.7,
          Number(((state.capacityMultiplier || 1.0) - 0.15).toFixed(2))
        );
        if (state.ambitionMode === 'ambitious') state.ambitionMode = 'medium';
        else if (state.ambitionMode === 'medium') state.ambitionMode = 'relaxed';
        showToast(
          '🌿 Verstanden! Nächste Woche wird 15% luftiger & entspannter geplant.'
        );
      } else if (rating === 'tight') {
        state.capacityMultiplier = Math.max(
          0.75,
          Number(((state.capacityMultiplier || 1.0) - 0.1).toFixed(2))
        );
        showToast('👍 Planer merkt sich: 10% mehr Puffer für nächste Woche!');
      } else if (rating === 'good') {
        awardRewards(50, 50, 'Starkes Wochen-Review!');
      } else if (rating === 'easy') {
        state.capacityMultiplier = Math.min(
          1.3,
          Number(((state.capacityMultiplier || 1.0) + 0.1).toFixed(2))
        );
        showToast('🚀 Stark! Kapazität für nächste Woche um +10% erhöht.');
      }
      SoundFX.coin();
      saveState();
      render();
    },

    exportICS() {
      const ics = window.QuestScheduler.exportWeekToICS(currentSchedule.weekDays);
      const blob = new Blob([ics], { type: 'text/calendar;charset=utf-8' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = 'questday-wochenplan.ics';
      document.body.appendChild(a);
      a.click();
      a.remove();
      URL.revokeObjectURL(url);
      showToast('📤 Wochenplan als .ics für Google/Apple Kalender exportiert!');
    },

    importICSFile(event) {
      const file = event.target.files && event.target.files[0];
      if (!file) return;
      const reader = new FileReader();
      reader.onload = (e) => {
        const imported = window.QuestScheduler.parseICS(e.target.result || '');
        if (imported.length > 0) {
          state.events.push(...imported);
          saveState();
          SoundFX.coin();
          showToast(`📥 ${imported.length} Google-Kalender-Termine importiert!`);
          render();
        } else {
          showToast('⚠️ Keine Termine im ausgewählten Zeitfenster gefunden.');
        }
      };
      reader.readAsText(file);
    },

    resetDemoData() {
      const keepTheme = getActiveThemeId();
      localStorage.removeItem(STORAGE_KEY);
      state = createStarterState();
      state.theme = keepTheme;
      saveState();
      showToast('🔄 App auf sauberen Startzustand zurückgesetzt!');
      render();
    },

    loadDemoData() {
      const keepTheme = getActiveThemeId();
      state = createDemoState();
      state.theme = keepTheme;
      state.activeTab = 'overworld';
      uiState.shouldFocusCurrentNode = true;
      saveState();
      SoundFX.bossDefeat();
      showToast('✨ Demo-Woche zum Testen geladen!');
      render();
    }
  };

  window.addEventListener('DOMContentLoaded', () => {
    render();
  });
})();
