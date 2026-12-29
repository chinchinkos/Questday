// QuestDay – Core State, Persistence, WebAudio SFX, Theme Helpers & Shop Logic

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
