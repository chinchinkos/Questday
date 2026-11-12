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

  // Fill in fields that older saves may not have yet
  function ensureStateShape(s) {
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
            completed: false,
            rerollsLeft: 1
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
    SoundFX.enabled = state.soundEnabled !== false;
    currentSchedule = window.QuestScheduler.buildWeeklySchedule(state);

    renderTopHUD();
    renderMainViewport();
    renderBottomNav();
    renderActiveModal();
  }

  function renderTopHUD() {
    const hud = document.getElementById('top-hud');
    if (!hud) return;

    const xpInLevel = state.xp % 100;
    const ambition = window.QUESTDAY_DATA.ambitionModes[state.ambitionMode];
    const overflowCount = currentSchedule.overflowTasks.length;

    hud.innerHTML = `
      <div class="flex items-center justify-between gap-2 mb-2">
        <div class="flex items-center gap-2">
          <div class="w-9 h-9 rounded-xl bg-emerald-500 border-2 border-emerald-700 shadow-sm flex items-center justify-center text-white font-extrabold text-sm">
            L${state.level}
          </div>
          <div>
            <div class="flex items-center gap-1.5">
              <span class="font-extrabold text-slate-800 text-sm tracking-tight">QuestDay</span>
              <button onclick="window.QuestApp.cycleAmbition()" class="px-2 py-0.5 rounded-full text-xs font-bold border border-emerald-300 bg-emerald-50 text-emerald-800 hover:bg-emerald-100 transition-colors" title="Wochen-Ambition wechseln">
                ${ambition.emoji} ${ambition.name}
              </button>
            </div>
            <div class="w-28 h-2 bg-slate-200 rounded-full overflow-hidden mt-0.5 border border-slate-300/60">
              <div class="h-full bg-gradient-to-r from-emerald-400 to-teal-500 rounded-full transition-all duration-300" style="width: ${xpInLevel}%"></div>
            </div>
          </div>
        </div>

        <div class="flex items-center gap-1.5">
          <div class="px-2.5 py-1 rounded-xl bg-orange-50 border border-orange-200 text-orange-700 font-extrabold text-xs flex items-center gap-1">
            🔥 ${state.streak}
          </div>
          <div class="px-2.5 py-1 rounded-xl bg-amber-50 border border-amber-200 text-amber-800 font-extrabold text-xs flex items-center gap-1">
            🪙 ${state.coins}
          </div>
          <button onclick="window.QuestApp.openBackpack()" class="relative w-8 h-8 rounded-xl bg-slate-100 border border-slate-200 flex items-center justify-center text-sm" title="Rucksack">
            🎒
            ${
              inventoryCount() > 0
                ? `<span class="absolute -top-1.5 -right-1.5 min-w-[18px] h-[18px] px-1 rounded-full bg-rose-500 text-white text-xs font-extrabold flex items-center justify-center border-2 border-white">${inventoryCount()}</span>`
                : ''
            }
          </button>
        </div>
      </div>

      ${
        overflowCount > 0
          ? `
        <button onclick="window.QuestApp.openOverflowModal()" class="w-full mb-2 px-3 py-2 rounded-xl bg-rose-50 border-2 border-rose-300 text-rose-900 flex items-center justify-between text-xs font-bold shadow-sm hover:bg-rose-100 transition-colors">
          <span>⚠️ ${overflowCount} Aufgabe(n) passen nicht in diese Woche!</span>
          <span class="underline text-rose-700">Jetzt aussortieren →</span>
        </button>
      `
          : ''
      }

      <!-- 7-Day Overworld World Selector -->
      <div class="flex gap-1.5 overflow-x-auto pb-1 no-scrollbar">
        ${currentSchedule.weekDays
          .map((d, idx) => {
            const info = formatGermanDate(d.dateStr, idx);
            const active = idx === state.selectedDayIndex;
            const taskNodes = d.nodes.filter(
              (n) => n.type === 'task' || n.type === 'hard' || n.type === 'boss'
            );
            const doneCount = taskNodes.filter((n) => n.completed).length;
            const hasBoss = taskNodes.some(
              (n) => (n.type === 'boss' || n.type === 'hard') && !n.completed
            );
            const hasPortal = d.nodes.some((n) => n.type === 'project');

            return `
              <button onclick="window.QuestApp.selectDay(${idx})" class="flex-shrink-0 px-2.5 py-1.5 rounded-xl border-2 text-xs transition-all flex flex-col items-center min-w-[54px] ${
              active
                ? 'bg-emerald-500 text-white border-emerald-700 shadow-sm font-extrabold scale-105'
                : 'bg-white text-slate-700 border-slate-200 hover:border-emerald-300 font-semibold'
            }">
                <span class="text-xs opacity-85">${idx === 0 ? 'Heute' : info.shortDay}</span>
                <span class="text-xs font-extrabold flex items-center gap-0.5 mt-0.5">
                  ${d.isShielded ? '🛡️' : hasBoss ? '🏰' : '⭐'} ${doneCount}/${taskNodes.length}${hasPortal ? ' 🌀' : ''}
                </span>
              </button>
            `;
          })
          .join('')}
      </div>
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

          <!-- Paper Cutout Clouds & Sun -->
          <g class="animate-cloud">
            <rect x="64" y="10" width="44" height="16" rx="8" fill="#ffffff" stroke="#e2e8f0" stroke-width="2"/>
            <circle cx="77" cy="12" r="9" fill="#ffffff"/>
            <circle cx="92" cy="10" r="10" fill="#ffffff"/>
          </g>
          <g class="animate-block">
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
          <g class="animate-cloud paper-sticker">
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
        <!-- Animated Origami Clouds -->
        <g class="animate-cloud">
          <rect x="86" y="14" width="42" height="16" rx="8" fill="#ffffff" stroke="#e2e8f0" stroke-width="1.5"/>
        </g>
        <g class="animate-cloud-rev">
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

  // Helper SVG Illustrations for Overworld Nodes
  function renderNodeIllustration(node, cat) {
    if (node.type === 'shop') {
      // Illustrated Toad-Basar Mushroom Shop SVG
      return `
        <svg viewBox="0 0 60 54" class="w-12 h-11 drop-shadow">
          <!-- House Base -->
          <rect x="14" y="26" width="32" height="22" rx="4" fill="#fef3c7" stroke="#fff" stroke-width="2"/>
          <rect x="24" y="34" width="12" height="14" rx="2" fill="#b45309"/>
          <!-- Mushroom Dome Roof -->
          <path d="M 6 28 C 6 8, 54 8, 54 28 Z" fill="#ef4444" stroke="#fff" stroke-width="2"/>
          <circle cx="20" cy="20" r="4.5" fill="#ffffff"/>
          <circle cx="38" cy="18" r="5" fill="#ffffff"/>
          <circle cx="29" cy="12" r="3.5" fill="#ffffff"/>
        </svg>
      `;
    }

    if (node.type === 'portal') {
      // Illustrated Dimensional Warp Portal to Bonus World
      return `
        <svg viewBox="0 0 60 56" class="w-12 h-11 drop-shadow">
          <ellipse cx="30" cy="28" rx="22" ry="22" fill="none" stroke="#c084fc" stroke-width="3" stroke-dasharray="6 4"/>
          <ellipse cx="30" cy="28" rx="16" ry="16" fill="#4c1d95" stroke="#38bdf8" stroke-width="2.5"/>
          <text x="30" y="34" text-anchor="middle" font-size="16">🌀</text>
        </svg>
      `;
    }

    if (node.type === 'boss') {
      // Illustrated Twin-Tower Boss Castle SVG
      return `
        <svg viewBox="0 0 64 56" class="w-12 h-11 drop-shadow">
          <!-- Left & Right Towers -->
          <rect x="6" y="16" width="14" height="34" rx="2" fill="${node.completed ? '#f59e0b' : '#9f1239'}" stroke="#fff" stroke-width="2"/>
          <rect x="44" y="16" width="14" height="34" rx="2" fill="${node.completed ? '#f59e0b' : '#9f1239'}" stroke="#fff" stroke-width="2"/>
          <!-- Tower Roofs -->
          <polygon points="4,16 13,4 22,16" fill="#fde047" stroke="#fff" stroke-width="1.5"/>
          <polygon points="42,16 51,4 60,16" fill="#fde047" stroke="#fff" stroke-width="1.5"/>
          <!-- Main Keep -->
          <rect x="16" y="20" width="32" height="30" rx="3" fill="${node.completed ? '#fbbf24' : '#e11d48'}" stroke="#fff" stroke-width="2"/>
          <!-- Battlements -->
          <rect x="18" y="14" width="6" height="7" fill="#fff"/>
          <rect x="29" y="14" width="6" height="7" fill="#fff"/>
          <rect x="40" y="14" width="6" height="7" fill="#fff"/>
          <!-- Castle Gate -->
          <path d="M 25 50 L 25 35 A 7 7 0 0 1 39 35 L 39 50 Z" fill="#4c0519" stroke="#fde047" stroke-width="2"/>
          <!-- Crown / Emblem -->
          <text x="32" y="31" text-anchor="middle" font-size="11">${node.completed ? '👑' : '🐉'}</text>
        </svg>
      `;
    }

    if (node.type === 'hard') {
      // Illustrated Crimson Spike-Fortress / Early Learning Tower
      return `
        <svg viewBox="0 0 56 52" class="w-11 h-10 drop-shadow">
          <rect x="12" y="12" width="32" height="34" rx="4" fill="${node.completed ? '#10b981' : '#dc2626'}" stroke="#fff" stroke-width="2.2"/>
          <!-- Spikes / Battlements -->
          <polygon points="12,12 17,3 22,12" fill="#fde047"/>
          <polygon points="23,12 28,2 33,12" fill="#fde047"/>
          <polygon points="34,12 39,3 44,12" fill="#fde047"/>
          <circle cx="28" cy="29" r="10" fill="rgba(0,0,0,0.25)"/>
          <text x="28" y="34" text-anchor="middle" font-size="14">${node.completed ? '✅' : '⚔️'}</text>
        </svg>
      `;
    }

    if (node.type === 'event') {
      // Illustrated Classic Green Mario Warp Pipe
      return `
        <svg viewBox="0 0 54 50" class="w-11 h-10 drop-shadow">
          <!-- Pipe Body -->
          <rect x="12" y="18" width="30" height="28" fill="#16a34a" stroke="#fff" stroke-width="2"/>
          <rect x="16" y="18" width="6" height="28" fill="#86efac" opacity="0.7"/>
          <!-- Pipe Rim -->
          <rect x="8" y="8" width="38" height="12" rx="3" fill="#22c55e" stroke="#fff" stroke-width="2"/>
          <rect x="13" y="10" width="7" height="8" fill="#bbf7d0" opacity="0.8"/>
          <text x="27" y="38" text-anchor="middle" font-size="14">📅</text>
        </svg>
      `;
    }

    if (node.type === 'campfire') {
      // Cozy Campfire & Tent Illustration
      return `
        <svg viewBox="0 0 52 48" class="w-10 h-9 drop-shadow">
          <!-- Logs -->
          <rect x="14" y="34" width="24" height="5" rx="2.5" fill="#78350f" transform="rotate(-12 26 36)"/>
          <rect x="14" y="34" width="24" height="5" rx="2.5" fill="#92400e" transform="rotate(12 26 36)"/>
          <!-- Outer Flame -->
          <path d="M 26 8 C 35 18, 38 28, 26 35 C 14 28, 17 18, 26 8 Z" fill="#f97316" stroke="#fde047" stroke-width="1.5"/>
          <!-- Inner Flame -->
          <path d="M 26 16 C 31 22, 32 28, 26 33 C 20 28, 21 22, 26 16 Z" fill="#fde047"/>
        </svg>
      `;
    }

    // Standard Level Node (Star / Completed Flag / Category Icon)
    return `<span class="text-2xl leading-none drop-shadow-xs">${
      node.completed ? '🚩' : node.isActiveNext ? '⭐' : cat.icon
    }</span>`;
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
        title: 'Toads Basar (Power-ups & Belohnungen)',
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

  // Render the Continuous Bonus World (long campaign path across all milestones & medium projects)
  function renderBonusWorldView(day, info) {
    const themeIdx = (state.bonusWorldIndex || 0) % BONUS_WORLD_THEMES.length;
    const theme = BONUS_WORLD_THEMES[themeIdx];
    const currentEraLogs = (state.bonusLog || []).filter(
      (e) => (e.worldIndex || 0) === (state.bonusWorldIndex || 0)
    );

    // Collect open project sessions scheduled on the currently selected day (or all week if today has none)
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
    const xOffsets = [0, -52, 52, -44, 48, -38, 42];

    return `
      <div class="space-y-3">
        <!-- Paper Mario Bonus World Era Plaque -->
        <div class="paper-plaque rounded-2xl p-3.5">
          <div class="flex items-center justify-between gap-2 relative z-10 pl-1">
            <div>
              <div class="text-xs font-extrabold uppercase tracking-wider text-purple-800 flex items-center gap-1">
                <span>${theme.icon} Bonuswelt ${(state.bonusWorldIndex || 0) + 1}: ${theme.name}</span>
              </div>
              <h2 class="text-base font-black text-stone-900 mt-0.5">${theme.sub}</h2>
              <p class="text-xs text-stone-600 font-bold mt-0.5">
                Durchgängige Projekt-Welt • Wechselt erst bei Abschluss eines Großprojekts!
              </p>
            </div>
            <button onclick="window.QuestApp.setWorldView('day')" class="btn-3d btn-3d-amber px-3 py-1.5 rounded-xl text-xs font-extrabold flex-shrink-0">
              🌀 Zurück zum Tag
            </button>
          </div>
        </div>

        <!-- Continuous Paper Craft Bonus World Path Canvas -->
        <div class="paper-map-canvas p-4 min-h-[460px] text-white" style="background: ${theme.skyGrad};">
          <div class="paper-grain-overlay"></div>
          <div class="absolute top-4 left-4 text-xl opacity-80 pointer-events-none paper-sticker">✨</div>
          <div class="absolute top-10 right-6 text-2xl opacity-85 pointer-events-none paper-sticker">🪐</div>
          <div class="absolute bottom-24 left-5 text-xl opacity-80 pointer-events-none paper-sticker">☄️</div>
          <div class="absolute bottom-12 right-5 text-xl opacity-80 pointer-events-none paper-sticker">🌟</div>

          <div class="relative z-10 flex flex-col items-center space-y-4 py-2">
            <!-- Entry Portal from Normal Overworld -->
            <button onclick="window.QuestApp.setWorldView('day')" class="px-3.5 py-1.5 rounded-full bg-purple-900/95 border-2 border-white text-cyan-100 text-xs font-extrabold shadow-md flex items-center gap-1.5 hover:scale-105 transition-transform paper-sticker">
              <span>🌀 Eingangs-Portal (Aus ${info.shortDay}s-Overworld)</span>
            </button>

            <!-- 1. Conquered History Trail (All past sessions & Milestone Monuments in this Bonus World!) -->
            ${
              currentEraLogs.length === 0
                ? `<div class="text-xs text-purple-100 bg-black/25 px-3.5 py-2.5 rounded-xl border-2 border-white/30 font-bold">Noch keine abgeschlossenen Etappen in dieser Bonuswelt-Ära.</div>`
                : currentEraLogs
                    .map((entry, idx) => {
                      const shift = xOffsets[idx % xOffsets.length];
                      if (entry.type === 'milestone_complete') {
                        return `
                          <div class="flex flex-col items-center" style="transform: translateX(${shift}px)">
                            <div class="w-2 h-5 bg-white/80 rounded-full -mt-3 mb-1"></div>
                            <div class="node-monument px-4 py-2.5 rounded-2xl text-center max-w-[250px] border-2 border-white">
                              <div class="text-xl leading-none">🏆🚩</div>
                              <div class="text-xs font-extrabold uppercase tracking-wide mt-1">
                                Meilenstein / Projekt vollendet!
                              </div>
                              <div class="text-xs font-bold mt-0.5">${escapeHtml(entry.milestoneTitle || entry.projectTitle)}</div>
                            </div>
                          </div>
                        `;
                      }
                      return `
                        <div class="flex flex-col items-center" style="transform: translateX(${shift}px)">
                          <div class="w-2 h-4 bg-white/70 rounded-full -mt-3 mb-1"></div>
                          <div class="paper-signpost flex items-center gap-2 px-3 py-1.5 rounded-xl max-w-[245px]">
                            <span class="w-7 h-7 rounded-lg bg-emerald-500 text-white font-extrabold text-xs flex items-center justify-center flex-shrink-0 border border-white">✓</span>
                            <div class="text-left">
                              <div class="text-xs font-black text-stone-900">${escapeHtml(entry.label)}</div>
                              <div class="text-[11px] font-bold text-stone-600">${escapeHtml(entry.projectTitle)}</div>
                            </div>
                          </div>
                        </div>
                      `;
                    })
                    .join('')
            }

            <!-- 2. Current Active Sessions in the Bonus World -->
            <div class="w-full pt-2 border-t-2 border-dashed border-white/30 flex flex-col items-center space-y-4">
              <div class="animate-avatar px-3 py-1 rounded-full bg-amber-300 text-stone-900 font-black text-xs border-2 border-white shadow-md">
                🏃 AKTUELLE BONUSWELT-SESSIONS (${todayOpenSessions.length > 0 ? 'Heute' : 'Diese Woche'})
              </div>

              ${
                activeSessions.length === 0
                  ? `
                <div class="bg-black/25 backdrop-blur-xs border-2 border-white/30 rounded-2xl p-4 text-center max-w-xs">
                  <div class="text-2xl mb-1">🎉</div>
                  <div class="text-xs font-extrabold">Alle eingeplanten Projekt-Sessions für diese Woche sind geschafft!</div>
                </div>
              `
                  : activeSessions
                      .map((sess, sIdx) => {
                        const shift = xOffsets[(currentEraLogs.length + sIdx) % xOffsets.length];
                        return `
                          <div class="flex flex-col items-center" style="transform: translateX(${shift}px)">
                            <button onclick="window.QuestApp.openNodeModal('${sess.id}', ${sess.dayIndex != null ? sess.dayIndex : state.selectedDayIndex})" class="paper-octagon-wrap cursor-pointer">
                              <div class="paper-octagon-inner w-20 h-20 text-white" style="background: linear-gradient(135deg, #38bdf8 0%, #8b5cf6 55%, #ec4899 100%);">
                                <span class="text-2xl">🚀</span>
                                <span class="text-[11px] font-black mt-0.5">${sess.durationMinutes}m</span>
                              </div>
                            </button>
                            <div onclick="window.QuestApp.openNodeModal('${sess.id}', ${sess.dayIndex != null ? sess.dayIndex : state.selectedDayIndex})" class="paper-signpost mt-1.5 cursor-pointer px-3 py-2 rounded-xl max-w-[245px] text-center">
                              <div class="text-xs font-extrabold text-purple-800">
                                ${sess.dayLabel ? sess.dayLabel + ' • ' : ''}${sess.startTime}–${sess.endTime} Uhr
                              </div>
                              <div class="text-xs font-black text-stone-900 mt-0.5">${escapeHtml(sess.title)}</div>
                              <div class="text-xs text-stone-600 font-bold">${escapeHtml(sess.projectTitle || '')}</div>
                            </div>
                          </div>
                        `;
                      })
                      .join('')
              }
            </div>

            <!-- Exit Portal back to Normal Day Overworld -->
            <div class="pt-3 flex flex-col items-center">
              <div class="w-2 h-5 bg-cyan-300/70 rounded-full mb-1"></div>
              <button onclick="window.QuestApp.setWorldView('day')" class="btn-3d btn-3d-sky px-4 py-2.5 rounded-2xl text-xs font-extrabold flex items-center gap-2 shadow-lg">
                <span>🌀 Durch das Portal zurück in die Tages-Overworld</span>
              </button>
            </div>
          </div>
        </div>
      </div>
    `;
  }

  // TAB 1: OVERWORLD MAP (Super Mario 3D World × Duolingo style)
  function renderOverworldTab() {
    const day = currentSchedule.weekDays[state.selectedDayIndex] || currentSchedule.weekDays[0];
    const biome = WORLD_BIOMES[state.selectedDayIndex % WORLD_BIOMES.length];
    const info = formatGermanDate(day.dateStr, state.selectedDayIndex);
    const challengeList = window.QUESTDAY_DATA.dailyChallenges;
    const chState = state.dailyChallengeState || { challengeIndex: 0, completed: false, rerollsLeft: 1 };
    const todayChallenge =
      challengeList[chState.challengeIndex % challengeList.length] || challengeList[0];

    const loadPct = day.maxTaskMinutes
      ? Math.min(100, Math.round((day.scheduledTaskMinutes / day.maxTaskMinutes) * 100))
      : 0;

    // Switch between Normal Day Overworld and Continuous Project Bonus World
    const worldSwitcherBar = `
      <div class="grid grid-cols-2 gap-1.5 bg-white p-1.5 rounded-2xl border-2 border-slate-200 shadow-xs">
        <button onclick="window.QuestApp.setWorldView('day')" class="py-1.5 px-2.5 rounded-xl text-xs font-extrabold flex items-center justify-center gap-1.5 transition-all ${
          state.worldView !== 'bonus'
            ? 'bg-emerald-500 text-white shadow-xs'
            : 'text-slate-600 hover:bg-slate-100'
        }">
          <span>🗺️ Tages-Overworld</span>
        </button>
        <button onclick="window.QuestApp.setWorldView('bonus')" class="py-1.5 px-2.5 rounded-xl text-xs font-extrabold flex items-center justify-center gap-1.5 transition-all ${
          state.worldView === 'bonus'
            ? 'bg-purple-600 text-white shadow-xs'
            : 'text-purple-700 hover:bg-purple-50'
        }">
          <span>🌀 Bonuswelt (${(state.bonusLog || []).length})</span>
        </button>
      </div>
    `;

    if (state.worldView === 'bonus') {
      return `
        <div class="space-y-3 pb-6">
          ${worldSwitcherBar}
          ${renderBonusWorldView(day, info)}
        </div>
      `;
    }

    const displayNodes = buildDayOverworldDisplayNodes(day);

    // Horizontal zig-zag positions (in px) for the winding Overworld S-curve
    const xNumericOffsets = [0, -58, 54, -50, 58, -46, 44, -38];

    return `
      <div class="space-y-3 pb-6">
        ${worldSwitcherBar}

        <!-- Paper Mario Port-Prisma Inspired Parchment Biome Plaque -->
        <div class="paper-plaque rounded-2xl p-3.5 relative">
          <div class="flex items-center justify-between gap-2 relative z-10 pl-1">
            <div>
              <div class="text-xs font-extrabold uppercase tracking-wider text-amber-900 flex items-center gap-1">
                <span>${biome.icon} ${info.worldName}: ${biome.name}</span>
                <span>• ${info.dayMonth}</span>
              </div>
              <h2 class="text-base font-black text-stone-900 mt-0.5">${info.fullDay}</h2>
              <div class="text-xs text-stone-600 font-bold">${biome.sub}</div>
            </div>
            <div class="text-right bg-white/85 px-2.5 py-1.5 rounded-xl border-2 border-amber-800/30 shadow-xs flex-shrink-0">
              <div class="text-[11px] font-bold text-stone-600">Pensum (${currentSchedule.ambition.name})</div>
              <div class="text-xs font-black text-stone-900">${day.scheduledTaskMinutes} / ${day.maxTaskMinutes} Min (${loadPct}%)</div>
            </div>
          </div>

          <div class="w-full h-3 bg-stone-300/80 rounded-full overflow-hidden mt-2.5 p-0.5 border border-stone-400">
            <div class="h-full bg-gradient-to-r from-emerald-500 via-amber-400 to-rose-500 rounded-full transition-all duration-300" style="width: ${loadPct}%"></div>
          </div>
        </div>

        <!-- Daily Challenge Chest Card (Taped Craft Scroll on Today's Map) -->
        ${
          state.selectedDayIndex === 0
            ? `
          <div class="paper-tape rounded-2xl p-3.5 border-2 transition-all ${
            chState.completed
              ? 'bg-purple-50 border-purple-300 text-purple-900'
              : 'bg-gradient-to-br from-amber-50 via-purple-50 to-rose-50 border-amber-800/35 shadow-sm'
          }">
            <div class="flex items-start justify-between gap-2">
              <div class="flex items-start gap-2.5">
                <div class="w-12 h-12 rounded-2xl flex items-center justify-center text-2xl flex-shrink-0 ${
                  chState.completed ? 'bg-emerald-500 text-white' : 'node-challenge animate-avatar'
                }">
                  ${chState.completed ? '✅' : '🎁'}
                </div>
                <div>
                  <div class="flex items-center gap-1.5 flex-wrap">
                    <span class="text-xs font-extrabold uppercase tracking-wide px-2 py-0.5 rounded-full bg-purple-200/80 text-purple-900">
                      ⭐ Geheime Schatztruhe (Tages-Challenge)
                    </span>
                    <span class="text-xs font-semibold text-purple-700">${todayChallenge.category}</span>
                  </div>
                  <h3 class="text-sm font-extrabold text-slate-800 mt-1 ${
                    chState.completed ? 'line-through opacity-70' : ''
                  }">
                    ${todayChallenge.icon} ${todayChallenge.title}
                  </h3>
                  <p class="text-xs text-slate-600 mt-0.5">${todayChallenge.hint}</p>
                </div>
              </div>
            </div>

            <div class="flex items-center justify-between mt-3 pt-2 border-t border-purple-200/60">
              <span class="text-xs font-bold text-purple-800">
                Beute: +${todayChallenge.coins} 🪙 & +${todayChallenge.xp} XP
              </span>
              <div class="flex items-center gap-1.5">
                ${
                  !chState.completed
                    ? `
                  <button onclick="window.QuestApp.rerollChallenge()" class="px-2.5 py-1 rounded-xl text-xs font-bold border border-purple-300 bg-white text-purple-800 hover:bg-purple-100 transition-colors" ${
                    chState.rerollsLeft <= 0 ? 'disabled style="opacity:0.45"' : ''
                  }>
                    🎲 Würfeln (${chState.rerollsLeft})
                  </button>
                  <button onclick="window.QuestApp.completeChallenge()" class="btn-3d btn-3d-violet px-3 py-1 rounded-xl text-xs font-extrabold">
                    Truhe öffnen!
                  </button>
                `
                    : `<span class="text-xs font-extrabold text-emerald-700">🎉 Schatztruhe geplündert!</span>`
                }
              </div>
            </div>
          </div>
        `
            : ''
        }

        <!-- PAPER MARIO CRAFT DIORAMA OVERWORLD CANVAS (Vertical Top-to-Bottom Scroll) -->
        <div class="paper-map-canvas min-h-[500px]" style="background: ${biome.paperCanvasBg};">
          <div class="paper-grain-overlay"></div>

          <!-- TOP HORIZON: Detailed Paper Cutout Landmark Scene for This World -->
          <div class="relative z-10 pointer-events-none">
            ${renderPaperTopDiorama(biome)}
          </div>

          ${
            day.isShielded
              ? `
            <div class="mx-4 my-8 paper-plaque paper-tape rounded-3xl p-5 text-center relative z-20">
              <div class="text-4xl mb-2">🛡️</div>
              <h3 class="text-base font-extrabold text-stone-800">Notfall-Schild schützt diese Welt!</h3>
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
              ${renderPaperSideProps(biome, 0)}
              <div class="paper-plaque paper-tape rounded-2xl p-5 text-center max-w-xs relative z-20 mt-6">
                <div class="text-3xl mb-1.5">${biome.icon}</div>
                <h3 class="text-sm font-black text-stone-900">Deine ${biome.name}-Welt ist bereit!</h3>
                <p class="text-xs text-stone-600 mt-1 leading-relaxed">
                  Noch keine Aufgaben oder Termine für diesen Tag. Trage dein erstes Level ein – die Papierwelt baut deinen Weg automatisch!
                </p>
                <button onclick="window.QuestApp.setTab('add')" class="mt-3 btn-3d btn-3d-emerald px-4 py-2 rounded-xl text-xs font-extrabold">
                  ➕ Erste Aufgabe / Termin eintragen
                </button>
              </div>
              <div class="relative w-full h-24 pointer-events-none">
                ${renderPaperSideProps(biome, 1)}
              </div>
            </div>
          `
              : `
            <div class="relative z-10 flex flex-col items-center px-3 pb-7 -mt-2">
              <!-- Folded Paper Ribbon Start Signpost -->
              <div class="flex flex-col items-center mb-1">
                <div class="paper-signpost px-3.5 py-1 rounded-xl text-stone-900 text-xs font-extrabold flex items-center gap-1.5">
                  <span>🌅 Tag-Start</span>
                  <span class="px-1.5 py-0.2 rounded bg-amber-200 text-amber-950">${currentSchedule.ambition.workStartHour}:00 Uhr</span>
                </div>
              </div>

              ${displayNodes
                .map((node, i) => {
                  const currX = xNumericOffsets[i % xNumericOffsets.length];
                  const prevX = i === 0 ? 0 : xNumericOffsets[(i - 1) % xNumericOffsets.length];
                  const cat =
                    window.QUESTDAY_DATA.categories[node.category] ||
                    window.QUESTDAY_DATA.categories.work;

                  let octagonInnerBg = 'linear-gradient(180deg, #eff6ff 0%, #bfdbfe 100%)';
                  let octagonText = '#1e3a8a';
                  let badgeLabel = node.levelCode ? `LVL ${node.levelCode}` : '';
                  let showYellowFlag = Boolean(node.completed && node.type !== 'shop');
                  let sizeClass = 'w-16 h-16';

                  if (node.type === 'shop') {
                    octagonInnerBg = node.unlocked
                      ? 'linear-gradient(180deg, #fde047 0%, #ef4444 100%)'
                      : 'linear-gradient(180deg, #e2e8f0 0%, #94a3b8 100%)';
                    octagonText = node.unlocked ? '#ffffff' : '#334155';
                    sizeClass = 'w-20 h-20';
                    badgeLabel = node.unlocked ? '🍄 TOAD-BASAR' : '🔒 BASAR';
                  } else if (node.type === 'portal') {
                    octagonInnerBg = node.completed
                      ? 'linear-gradient(180deg, #34d399 0%, #059669 100%)'
                      : 'linear-gradient(135deg, #38bdf8 0%, #8b5cf6 55%, #ec4899 100%)';
                    octagonText = '#ffffff';
                    sizeClass = 'w-20 h-20';
                    badgeLabel = `🌀 BONUSWELT (${node.sessionsCount}×)`;
                  } else if (node.type === 'event') {
                    octagonInnerBg = 'linear-gradient(180deg, #4ade80 0%, #15803d 100%)';
                    octagonText = '#ffffff';
                    badgeLabel = 'WARP-TERMIN';
                  } else if (node.type === 'campfire') {
                    octagonInnerBg = node.completed
                      ? 'linear-gradient(180deg, #34d399 0%, #059669 100%)'
                      : 'linear-gradient(180deg, #5eead4 0%, #0d9488 100%)';
                    octagonText = '#ffffff';
                    badgeLabel = '🏕️ RASTPLATZ';
                  } else if (node.type === 'hard') {
                    octagonInnerBg = node.completed
                      ? 'linear-gradient(180deg, #34d399 0%, #059669 100%)'
                      : 'linear-gradient(180deg, #f87171 0%, #b91c1c 100%)';
                    octagonText = '#ffffff';
                    sizeClass = 'w-20 h-20';
                    badgeLabel = node.completed ? 'GEMEISTERT!' : `⚔️ FOKUS-FESTUNG ${node.levelCode}`;
                  } else if (node.type === 'boss') {
                    octagonInnerBg = node.completed
                      ? 'linear-gradient(180deg, #fde047 0%, #d97706 100%)'
                      : 'linear-gradient(180deg, #fb7185 0%, #9f1239 100%)';
                    octagonText = '#ffffff';
                    sizeClass = 'w-22 h-22';
                    badgeLabel = node.completed ? '👑 BESIEGT!' : `🏰 TAGES-BOSS ${node.levelCode}`;
                  } else {
                    if (node.completed) {
                      octagonInnerBg = 'linear-gradient(180deg, #34d399 0%, #059669 100%)';
                      octagonText = '#ffffff';
                    } else if (node.isActiveNext) {
                      octagonInnerBg = 'linear-gradient(180deg, #fef08a 0%, #f59e0b 100%)';
                      octagonText = '#451a03';
                    }
                  }

                  const hpPct =
                    (node.type === 'boss' || node.type === 'hard') && node.hpTotal
                      ? Math.round((node.hpRemaining / node.hpTotal) * 100)
                      : 0;

                  const svgStartX = 150 + prevX;
                  const svgEndX = 150 + currX;
                  const svgMidY = 30;
                  const showRiverBridge = i === Math.max(1, Math.floor(displayNodes.length / 2));

                  const clickAction =
                    node.type === 'shop'
                      ? `window.QuestApp.openToadShop('${day.dateStr}')`
                      : node.type === 'portal'
                      ? `window.QuestApp.enterBonusPortal('${node.projectId}')`
                      : `window.QuestApp.openNodeModal('${node.id}')`;

                  return `
                    <!-- Folded Paper Ribbon Track Segment + Flanked Diorama Scenery -->
                    <div class="w-full flex justify-center -my-1 relative">
                      ${renderPaperSideProps(biome, i)}
                      <svg width="300" height="${showRiverBridge ? '72' : '58'}" viewBox="0 0 300 ${showRiverBridge ? '72' : '58'}" class="overflow-visible pointer-events-none relative z-10">
                        ${
                          showRiverBridge
                            ? `
                          <path d="M -50 36 Q 75 24, 150 36 T 350 36" fill="none" stroke="#ffffff" stroke-width="26" opacity="0.85"/>
                          <path d="M -50 36 Q 75 24, 150 36 T 350 36" fill="none" stroke="${biome.waterColor}" stroke-width="20"/>
                          <path d="M -50 36 Q 75 24, 150 36 T 350 36" fill="none" stroke="#e0f2fe" stroke-width="6" stroke-dasharray="10 12" opacity="0.8"/>
                        `
                            : ''
                        }
                        <!-- Crisp Angular Paper Mario Track Fold -->
                        <polyline points="${svgStartX},0 ${svgStartX},${svgMidY} ${svgEndX},${svgMidY} ${svgEndX},${showRiverBridge ? 72 : 58}"
                          fill="none" stroke="#ffffff" stroke-width="22" stroke-linejoin="round" stroke-linecap="square" opacity="0.9"/>
                        <polyline points="${svgStartX},0 ${svgStartX},${svgMidY} ${svgEndX},${svgMidY} ${svgEndX},${showRiverBridge ? 72 : 58}"
                          fill="none" stroke="${node.completed ? biome.roadDoneBorder : biome.roadBorder}" stroke-width="18" stroke-linejoin="round" stroke-linecap="square"/>
                        <polyline points="${svgStartX},0 ${svgStartX},${svgMidY} ${svgEndX},${svgMidY} ${svgEndX},${showRiverBridge ? 72 : 58}"
                          fill="none" stroke="${node.completed ? biome.roadDoneFill : biome.roadFill}" stroke-width="12" stroke-linejoin="round" stroke-linecap="square"/>
                        <polyline points="${svgStartX},0 ${svgStartX},${svgMidY} ${svgEndX},${svgMidY} ${svgEndX},${showRiverBridge ? 72 : 58}"
                          fill="none" stroke="${biome.roadShine}" stroke-width="3" stroke-dasharray="10 8" stroke-linejoin="round" opacity="0.8"/>
                        ${
                          showRiverBridge
                            ? `
                          <g class="paper-sticker">
                            <rect x="${svgEndX - 24}" y="22" width="48" height="26" rx="3" fill="#b45309" stroke="#fffbeb" stroke-width="2.2"/>
                            <line x1="${svgEndX - 14}" y1="22" x2="${svgEndX - 14}" y2="48" stroke="#fef3c7" stroke-width="2"/>
                            <line x1="${svgEndX}" y1="22" x2="${svgEndX}" y2="48" stroke="#fef3c7" stroke-width="2"/>
                            <line x1="${svgEndX + 14}" y1="22" x2="${svgEndX + 14}" y2="48" stroke="#fef3c7" stroke-width="2"/>
                          </g>
                        `
                            : ''
                        }
                      </svg>
                    </div>

                    <!-- Interactive Octagonal Paper Mario Medallion Node -->
                    <div class="flex flex-col items-center relative z-20" style="transform: translateX(${currX}px)">
                      ${
                        node.isActiveNext
                          ? `
                        <div class="animate-avatar mb-1.5 px-3 py-1 rounded-full bg-gradient-to-r from-amber-300 to-yellow-200 text-stone-900 font-black text-xs border-2 border-white shadow-md flex items-center gap-1.5 paper-sticker">
                          <span class="text-base">🏃</span>
                          <span>DU BIST HIER</span>
                        </div>
                      `
                          : ''
                      }

                      ${
                        (node.type === 'boss' || node.type === 'hard') && !node.completed
                          ? `
                        <div class="mb-1.5 bg-stone-900/95 text-white px-2.5 py-1 rounded-xl border-2 border-white shadow-md min-w-[125px]">
                          <div class="flex justify-between items-center text-xs font-extrabold gap-2">
                            <span class="text-rose-300">${node.type === 'boss' ? '🏰 BOSS' : '⚔️ HP'}</span>
                            <span>${node.hpRemaining}/${node.hpTotal} HP</span>
                          </div>
                          <div class="w-full h-2 bg-rose-950 rounded-full overflow-hidden mt-0.5 border border-rose-700/50">
                            <div class="h-full bg-gradient-to-r from-rose-500 via-red-500 to-amber-400 rounded-full transition-all" style="width: ${hpPct}%"></div>
                          </div>
                        </div>
                      `
                          : ''
                      }

                      <div class="relative flex items-center justify-center">
                        <!-- Yellow Triangular Paper Flag on Completed Nodes (like Port Prisma screenshot!) -->
                        ${
                          showYellowFlag
                            ? `
                          <svg viewBox="0 0 36 44" class="w-8 h-10 -mr-2 -mt-6 paper-sticker pointer-events-none z-30">
                            <line x1="6" y1="6" x2="6" y2="42" stroke="#78350f" stroke-width="3.5" stroke-linecap="round"/>
                            <polygon points="8,7 34,15 8,24" fill="#facc15" stroke="#ffffff" stroke-width="2"/>
                          </svg>
                        `
                            : ''
                        }

                        <button onclick="${clickAction}" class="paper-octagon-wrap cursor-pointer">
                          <div class="paper-octagon-inner ${sizeClass} p-1" style="background: ${octagonInnerBg}; color: ${octagonText};">
                            ${renderNodeIllustration(node, cat)}
                            <span class="text-[10px] font-black tracking-tight leading-none mt-0.5 px-1.5 py-0.5 rounded bg-stone-900/20 text-white">
                              ${node.type === 'shop' ? '3 Items' : node.durationMinutes + 'm'}
                            </span>
                          </div>
                        </button>
                      </div>

                      <!-- Parchment Signpost Card -->
                      <div onclick="${clickAction}" class="paper-signpost mt-1.5 cursor-pointer px-3 py-1.5 rounded-xl max-w-[245px] text-center transition-transform hover:scale-[1.02]">
                        <div class="flex items-center justify-center gap-1.5 text-[11px] font-extrabold flex-wrap">
                          ${
                            node.type !== 'shop'
                              ? `<span class="text-stone-500">${node.startTime}–${node.endTime}</span>`
                              : ''
                          }
                          <span class="px-1.5 py-0.2 rounded ${
                            node.type === 'shop'
                              ? 'bg-amber-200 text-amber-950'
                              : node.type === 'portal'
                              ? 'bg-purple-200 text-purple-950'
                              : node.type === 'hard'
                              ? 'bg-red-200 text-red-900'
                              : node.type === 'boss'
                              ? 'bg-rose-200 text-rose-950'
                              : 'bg-stone-200 text-stone-800'
                          }">${badgeLabel}</span>
                          ${
                            node.energyMatch === 'peak' && !node.completed
                              ? `<span class="text-amber-700" title="Früh / im Biorhythmus-Hoch geplant">⚡Früh</span>`
                              : ''
                          }
                        </div>
                        <div class="text-xs font-black text-stone-900 mt-0.5 ${
                          node.completed && node.type !== 'shop' ? 'line-through opacity-60' : ''
                        }">
                          ${escapeHtml(node.title)}
                        </div>
                        ${
                          node.type === 'shop'
                            ? `<div class="text-[11px] font-bold ${
                                node.unlocked ? 'text-emerald-700' : 'text-amber-800'
                              } mt-0.5">${
                                node.unlocked
                                  ? '✨ Freigeschaltet! Tippe zum Einkaufen'
                                  : '🔒 Aufgabe davor erledigen!'
                              }</div>`
                            : ''
                        }
                        ${
                          node.type === 'portal'
                            ? `<div class="text-[11px] font-bold text-purple-800 mt-0.5">🌀 Portal zur Bonuswelt öffnen</div>`
                            : ''
                        }
                        ${
                          node.type === 'boss' && !node.isHard && !node.completed
                            ? `<div class="text-[11px] font-bold text-rose-800 mt-0.5">🏁 Letztes Level vor Feierabend!</div>`
                            : ''
                        }
                        ${
                          node.type === 'event' && node.bufferAfter
                            ? `<div class="text-[11px] font-semibold text-emerald-800 mt-0.5">🛡️ +${node.bufferAfter} Min Puffer</div>`
                            : ''
                        }
                      </div>
                    </div>
                  `;
                })
                .join('')}

              <!-- PAPER MARIO GOAL FLAGPOLE & CARDBOARD STAIRWAY (Feierabend-Cut) -->
              <div class="flex flex-col items-center pt-2 relative w-full">
                <svg width="180" height="84" viewBox="0 0 180 84" class="overflow-visible paper-sticker">
                  <polyline points="90,0 90,62" fill="none" stroke="#ffffff" stroke-width="20"/>
                  <polyline points="90,0 90,62" fill="none" stroke="${biome.roadBorder}" stroke-width="15"/>
                  <polyline points="90,0 90,62" fill="none" stroke="${biome.roadFill}" stroke-width="9"/>
                  <!-- Cardboard Stepped Stair Pyramid -->
                  <rect x="34" y="60" width="22" height="18" rx="2" fill="#d97706" stroke="#ffffff" stroke-width="2"/>
                  <rect x="56" y="46" width="22" height="32" rx="2" fill="#f59e0b" stroke="#ffffff" stroke-width="2"/>
                  <rect x="78" y="54" width="32" height="24" rx="3" fill="#b45309" stroke="#ffffff" stroke-width="2"/>
                  <!-- Golden Flagpole & Waving Cutout Pennant -->
                  <line x1="94" y1="10" x2="94" y2="54" stroke="#fef08a" stroke-width="4.5" stroke-linecap="round"/>
                  <circle cx="94" cy="8" r="6" fill="#fde047" stroke="#ffffff" stroke-width="2"/>
                  <polygon points="97,12 146,21 97,31" fill="#10b981" stroke="#ffffff" stroke-width="2.2"/>
                  <text x="114" y="25" font-size="11" fill="#fff" font-weight="bold">★</text>
                </svg>
                <div class="paper-plaque -mt-1 px-5 py-2 rounded-2xl text-xs font-extrabold flex flex-col items-center gap-0.5 text-center">
                  <span class="text-stone-900">🏁 Ziel-Flagge: Feierabend-Cut (${currentSchedule.ambition.workEndHour}:00 Uhr)</span>
                  <span class="text-stone-600 font-bold text-[11px]">Stufe „${currentSchedule.ambition.name}“ – ab hier gehört der Abend dir!</span>
                </div>
              </div>
            </div>
          `
          }
        </div>

        <!-- Emergency Shield ("Heute ist zu viel") & Quick Actions Footer -->
        <div class="flex items-center justify-between gap-2 bg-white rounded-2xl p-3 border-2 border-slate-200 shadow-sm">
          <div>
            <div class="text-xs font-extrabold text-slate-800 flex items-center gap-1">
              🛡️ Notfall-Schild (${info.shortDay})
            </div>
            <p class="text-xs text-slate-500">
              Tag unvorhergesehen voll? Räume den Tag schuldfrei frei.
            </p>
          </div>
          <button onclick="window.QuestApp.toggleShield('${day.dateStr}')" class="btn-3d ${
      day.isShielded ? 'btn-3d-emerald' : 'btn-3d-sky'
    } px-3 py-1.5 rounded-xl text-xs font-extrabold flex-shrink-0">
            ${day.isShielded ? 'Schild aktiv ✓' : '🛡️ Tag freiräumen'}
          </button>
        </div>
      </div>
    `;
  }

  // TAB 2: CALENDAR & GOOGLE CALENDAR SYNC
  function renderCalendarTab() {
    const day = currentSchedule.weekDays[state.selectedDayIndex] || currentSchedule.weekDays[0];
    const info = formatGermanDate(day.dateStr, state.selectedDayIndex);

    return `
      <div class="space-y-3 pb-6">
        <!-- Google Calendar Sync Status Card -->
        <div class="bg-white rounded-2xl p-3.5 border-2 border-blue-200 shadow-sm">
          <div class="flex items-center justify-between gap-2">
            <div class="flex items-center gap-2.5">
              <div class="w-10 h-10 rounded-2xl bg-blue-50 border border-blue-200 flex items-center justify-center text-lg">
                📅
              </div>
              <div>
                <div class="flex items-center gap-1.5">
                  <h3 class="text-sm font-extrabold text-slate-800">Google Kalender Sync</h3>
                  <span class="px-2 py-0.5 rounded-full text-xs font-bold bg-emerald-100 text-emerald-800">
                    Aktiv
                  </span>
                </div>
                <p class="text-xs text-slate-500">
                  Termine blockieren Zeitfenster inkl. ${currentSchedule.ambition.eventBufferMinutes} Min Übergangspuffer.
                </p>
              </div>
            </div>
          </div>

          <div class="grid grid-cols-2 gap-2 mt-3">
            <button onclick="window.QuestApp.exportICS()" class="btn-3d btn-3d-sky py-2 px-3 rounded-xl text-xs font-extrabold flex items-center justify-center gap-1.5">
              📤 Wochenplan (.ics)
            </button>
            <label class="btn-3d btn-3d-white py-2 px-3 rounded-xl text-xs font-extrabold flex items-center justify-center gap-1.5 cursor-pointer">
              📥 GCal (.ics) Import
              <input type="file" accept=".ics" class="hidden" onchange="window.QuestApp.importICSFile(event)" />
            </label>
          </div>
        </div>

        <!-- Day Timeline Schedule -->
        <div class="bg-white rounded-2xl p-3.5 border-2 border-slate-200 shadow-sm">
          <div class="flex items-center justify-between mb-3">
            <div>
              <h3 class="text-sm font-extrabold text-slate-800">
                🕒 Automatischer Zeitplan: ${info.fullDay}
              </h3>
              <p class="text-xs text-slate-500">
                Chronotyp: ${currentSchedule.chrono.emoji} ${currentSchedule.chrono.name}
              </p>
            </div>
            <button onclick="window.QuestApp.setTab('add')" class="px-2.5 py-1 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-700 text-xs font-extrabold">
              + Termin / Aufgabe
            </button>
          </div>

          <div class="space-y-2.5">
            ${
              day.nodes.length === 0
                ? `<p class="text-xs text-slate-500 py-6 text-center">Keine Einträge für diesen Tag.</p>`
                : day.nodes
                    .map((n) => {
                      const gcalUrl = window.QuestScheduler.createGoogleCalendarUrl(n);
                      const typeBadge =
                        n.type === 'boss'
                          ? '🏰 Tages-Boss'
                          : n.type === 'hard'
                          ? '⚔️ Schweres Level (Früh)'
                          : n.type === 'project'
                          ? '🌀 Bonuswelt-Session'
                          : n.type === 'campfire'
                          ? '🏕️ Auto-Pause'
                          : n.type === 'event'
                          ? '📅 Fester Termin'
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
                        <div class="p-2.5 rounded-xl border border-slate-200 ${borderCol} flex items-center justify-between gap-2">
                          <div onclick="window.QuestApp.openNodeModal('${n.id}')" class="cursor-pointer flex-1">
                            <div class="flex items-center gap-2 text-xs font-bold text-slate-600">
                              <span>${n.startTime} – ${n.endTime}</span>
                              <span class="px-1.5 py-0.2 rounded bg-white border border-slate-200 text-slate-700">${typeBadge}</span>
                            </div>
                            <div class="text-xs font-extrabold text-slate-800 mt-0.5 ${
                              n.completed ? 'line-through opacity-60' : ''
                            }">
                              ${escapeHtml(n.title)}
                            </div>
                          </div>
                          <a href="${gcalUrl}" target="_blank" rel="noopener" class="px-2 py-1 rounded-lg bg-white border border-slate-200 text-xs font-bold text-blue-600 hover:bg-blue-50 flex-shrink-0" title="Einzeln in Google Kalender öffnen">
                            GCal ↗
                          </a>
                        </div>
                      `;
                    })
                    .join('')
            }
          </div>

          <!-- Feierabend-Cut Indicator in Calendar -->
          <div class="mt-3 pt-2.5 border-t border-dashed border-emerald-300 flex items-center justify-between text-xs font-extrabold text-emerald-800">
            <span>🏁 Feierabend-Cut (${currentSchedule.ambition.emoji} ${currentSchedule.ambition.name})</span>
            <span>Ab ${currentSchedule.ambition.workEndHour}:00 Uhr aufgabenfrei</span>
          </div>
        </div>
      </div>
    `;
  }

  // TAB 3: ADD TASK OR FIXED APPOINTMENT
  function renderAddTab() {
    const defaultDeadline =
      currentSchedule.weekDays[state.selectedDayIndex]?.dateStr || state.todayStr;

    return `
      <div class="space-y-3 pb-6">
        <!-- Form Mode Switcher -->
        <div class="bg-white rounded-2xl p-3.5 border-2 border-slate-200 shadow-sm">
          <h3 class="text-sm font-extrabold text-slate-800 mb-1">
            ➕ Neue Aufgabe für den Auto-Planer
          </h3>
          <p class="text-xs text-slate-500 mb-3">
            Trage deine Aufgabe ein – die App plant sie automatisch nach Wichtigkeit, Deadline und deinem Biorhythmus in die Overworld ein!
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
              <label class="block text-xs font-extrabold text-slate-700 mb-1">Deadline (Bis wann spätestens?)</label>
              <input id="task-deadline" type="date" value="${defaultDeadline}" class="w-full px-3 py-2 rounded-xl border-2 border-slate-200 text-xs font-semibold bg-white" />
            </div>

            <button type="submit" class="w-full btn-3d btn-3d-emerald py-2.5 rounded-xl text-xs font-extrabold">
              🗺️ Automatisch in Kalender & Overworld einplanen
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
              <input id="ev-date" type="date" value="${defaultDeadline}" required class="px-2 py-2 rounded-xl border-2 border-slate-200 text-xs font-semibold" />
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

    return `
      <div class="space-y-3 pb-6">
        <!-- Bonus World & Project Philosophy Header -->
        <div class="bg-gradient-to-r from-purple-700 via-indigo-700 to-fuchsia-700 text-white rounded-2xl p-3.5 shadow-md border-2 border-purple-300/40">
          <div class="flex items-start justify-between gap-2">
            <div>
              <span class="text-xs font-extrabold uppercase tracking-wider px-2 py-0.5 rounded-full bg-white/20 text-purple-100">
                ${theme.icon} Aktuelle Bonuswelt: ${theme.name}
              </span>
              <h3 class="text-sm font-extrabold mt-1">
                🚀 Großprojekte & Mittelfristige Projekte (Max. ${maxActive} aktiv)
              </h3>
              <p class="text-xs text-purple-100 mt-0.5 leading-relaxed">
                Jeder Meilenstein (oder ein Projekt ohne Meilensteine) läuft als <strong>mittelfristiges Projekt (1–4 Wochen)</strong> in deiner durchgängigen <strong>Bonuswelt</strong>. Sobald eine Projekt-Session ansteht, öffnet sich in der Tages-Overworld ein <strong>Portal 🌀</strong>!
              </p>
            </div>
          </div>
          <div class="mt-2.5 pt-2 border-t border-white/20 flex items-center justify-between text-xs">
            <span>Erledigte Bonuswelt-Stationen: <strong>${(state.bonusLog || []).length}</strong></span>
            <button onclick="window.QuestApp.setTab('overworld'); window.QuestApp.setWorldView('bonus');" class="px-2.5 py-1 rounded-xl bg-amber-400 text-amber-950 font-extrabold shadow-xs">
              🌀 Bonuswelt ansehen →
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

        <!-- Collapsible Management Accordions: Tasks & Calendar Events -->
        <div class="space-y-2.5 pt-1">
          <!-- Einklappbare Liste: Alle Aufgaben -->
          <details class="bg-white rounded-2xl border-2 border-slate-200 shadow-sm group">
            <summary class="p-3.5 cursor-pointer list-none flex items-center justify-between text-xs font-extrabold text-slate-800 select-none">
              <div class="flex items-center gap-2">
                <span>📋</span>
                <span>Alle Aufgaben verwalten (${(state.tasks || []).length})</span>
              </div>
              <span class="text-slate-400 group-open:rotate-180 transition-transform">▼</span>
            </summary>
            <div class="px-3.5 pb-3.5 pt-1 border-t border-slate-100 space-y-2">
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
                              <span>• 📅 bis ${t.deadline || state.todayStr}</span>
                              ${
                                t.completed
                                  ? `<span class="px-1.5 py-0.2 rounded bg-emerald-100 text-emerald-800 font-bold">Erledigt</span>`
                                  : isPostponed
                                  ? `<span class="px-1.5 py-0.2 rounded bg-amber-100 text-amber-800 font-bold">Verschoben bis ${t.postponedUntil}</span>`
                                  : ''
                              }
                            </div>
                          </div>
                          <button onclick="window.QuestApp.deleteTask('${t.id}')" class="px-2.5 py-1.5 rounded-xl bg-rose-50 hover:bg-rose-100 border border-rose-200 text-rose-700 font-extrabold flex-shrink-0" title="Aufgabe endgültig löschen">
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
                  <button onclick="window.QuestApp.clearCompletedTasks()" class="w-full py-1.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-bold">
                    🧹 Alle erledigten Aufgaben entfernen
                  </button>
                `
                    : ''
                }
              `
              }
            </div>
          </details>

          <!-- Einklappbare Liste: Alle Kalendereinträge / Termine -->
          <details class="bg-white rounded-2xl border-2 border-slate-200 shadow-sm group">
            <summary class="p-3.5 cursor-pointer list-none flex items-center justify-between text-xs font-extrabold text-slate-800 select-none">
              <div class="flex items-center gap-2">
                <span>📅</span>
                <span>Alle Kalendereinträge verwalten (${(state.events || []).length})</span>
              </div>
              <span class="text-slate-400 group-open:rotate-180 transition-transform">▼</span>
            </summary>
            <div class="px-3.5 pb-3.5 pt-1 border-t border-slate-100 space-y-2">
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
                          <button onclick="window.QuestApp.deleteEvent('${ev.id}')" class="px-2.5 py-1.5 rounded-xl bg-rose-50 hover:bg-rose-100 border border-rose-200 text-rose-700 font-extrabold flex-shrink-0" title="Termin löschen">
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
          </details>
        </div>
      </div>
    `;
  }

  // TAB 5: AMBITION SLIDER, BIORHYTHM, WEEKLY FEEDBACK & TOAD-BASAR REWARDS
  function renderSettingsTab() {
    const capPct = Math.round((state.capacityMultiplier || 1.0) * 100);

    return `
      <div class="space-y-3 pb-6">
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
            <span class="text-xs font-bold px-2 py-0.5 rounded-full bg-amber-100 text-amber-900">
              Tempo-Faktor: ${capPct}%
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

        <!-- Custom Real-Life Rewards Pool for Toads Basar -->
        <div class="bg-white rounded-2xl p-3.5 border-2 border-amber-300 shadow-sm space-y-2.5">
          <div>
            <h3 class="text-sm font-extrabold text-slate-800">
              🍄 Eigene Echte-Welt-Belohnungen für Toads Basar
            </h3>
            <p class="text-xs text-slate-500 mt-0.5">
              Jeden Tag wählt Toads Basar zufällig 3 Items aus den Spiel-Power-ups und deinen persönlichen Belohnungen aus (jedes max. 2× kaufbar):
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
                  <span class="font-extrabold text-amber-800">${r.cost} 🪙</span>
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

    const tabs = [
      { id: 'overworld', icon: '🗺️', label: 'Overworld' },
      { id: 'calendar', icon: '📅', label: 'Kalender' },
      { id: 'add', icon: '➕', label: 'Eintragen' },
      { id: 'projects', icon: '🚀', label: 'Projekte' },
      { id: 'settings', icon: '🎛️', label: 'Ambition' }
    ];

    nav.innerHTML = tabs
      .map((t) => {
        const active = state.activeTab === t.id;
        return `
          <button onclick="window.QuestApp.setTab('${t.id}')" class="flex-1 py-2 flex flex-col items-center justify-center rounded-2xl transition-all ${
          active
            ? 'text-emerald-700 font-extrabold bg-emerald-50 border border-emerald-200 shadow-sm -translate-y-0.5'
            : 'text-slate-500 font-semibold hover:text-slate-800'
        }">
            <span class="text-base leading-none">${t.icon}</span>
            <span class="text-xs mt-1">${t.label}</span>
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

    // 1. TOAD-BASAR MODAL (3 Random Items per Day, max 2 purchases each)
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

      modalRoot.innerHTML = `
        <div class="fixed inset-0 bg-slate-900/60 backdrop-blur-xs z-50 flex items-end sm:items-center justify-center p-3">
          <div class="bg-white w-full max-w-md rounded-3xl p-4 border-3 border-amber-400 shadow-2xl space-y-3">
            <div class="flex items-center justify-between">
              <span class="px-2.5 py-0.5 rounded-full text-xs font-extrabold bg-amber-100 text-amber-900">
                🍄 TOADS TAGES-BASAR (${dateStr})
              </span>
              <button onclick="window.QuestApp.closeModal()" class="w-8 h-8 rounded-full bg-slate-100 text-slate-600 font-bold text-xs">✕</button>
            </div>

            <div class="flex items-center justify-between bg-gradient-to-r from-red-500 to-amber-500 text-white p-3 rounded-2xl">
              <div>
                <h3 class="text-sm font-extrabold">Willkommen in Toads Basar!</h3>
                <p class="text-xs text-amber-100 mt-0.5">
                  Heute im Sortiment: 3 zufällige Schätze (jedes Item max. ${maxPerItem}× auf Lager)
                </p>
              </div>
              <div class="px-2.5 py-1.5 rounded-xl bg-black/25 font-extrabold text-xs flex-shrink-0">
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
      saveState();
      render();
    },

    setTab(tabId) {
      state.activeTab = tabId;
      saveState();
      render();
    },

    setWorldView(viewMode) {
      state.worldView = viewMode === 'bonus' ? 'bonus' : 'day';
      saveState();
      SoundFX.coin();
      render();
    },

    enterBonusPortal(projectId) {
      state.activeTab = 'overworld';
      state.worldView = 'bonus';
      saveState();
      SoundFX.bossDefeat();
      showToast('🌀 Portal durchschritten! Willkommen in der Projekt-Bonuswelt.');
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

    rerollChallenge() {
      if (!state.dailyChallengeState || state.dailyChallengeState.rerollsLeft <= 0) return;
      state.dailyChallengeState.challengeIndex =
        (state.dailyChallengeState.challengeIndex + 1) %
        window.QUESTDAY_DATA.dailyChallenges.length;
      state.dailyChallengeState.rerollsLeft -= 1;
      saveState();
      SoundFX.coin();
      showToast('🎲 Neue Tages-Challenge ausgewürfelt!');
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
          state.dailyChallengeState = state.dailyChallengeState || {
            date: state.todayStr,
            challengeIndex: 0,
            completed: false,
            rerollsLeft: 1
          };
          state.dailyChallengeState.rerollsLeft =
            (state.dailyChallengeState.rerollsLeft || 0) + 2;
          state.dailyChallengeState.completed = false;
          state.dailyChallengeState.challengeIndex =
            (state.dailyChallengeState.challengeIndex + 1) %
            window.QUESTDAY_DATA.dailyChallenges.length;
          showToast('🎲 Challenge-Würfel eingesetzt! Neue Challenge + 2 Würfe.');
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
        }
      }

      SoundFX.bossHit();
      awardRewards(25, 35, '⚔️ Boss-Etappe (-30 HP) getroffen!');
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
            projectTitle: proj.title,
            milestoneTitle: msTitle,
            label: `${msTitle} (Session ${ms ? ms.completedSessions : 1}/${
              ms ? ms.totalSessions : 1
            })`,
            date: state.todayStr,
            weekKey: window.QuestScheduler.weekKey(node.dateStr || state.todayStr),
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
      const durationMinutes = parseInt(
        document.getElementById('task-duration').value,
        10
      );
      const importance = document.getElementById('task-importance').value;
      const timeAvailability = document.getElementById('task-tightness').value;
      const deadline = document.getElementById('task-deadline').value || state.todayStr;

      state.tasks.push({
        id: 't-' + Date.now(),
        title,
        category,
        importance,
        timeAvailability,
        deadline,
        durationMinutes,
        hpTotal: durationMinutes,
        hpRemaining: durationMinutes,
        completed: false
      });

      state.activeTab = 'overworld';
      saveState();
      SoundFX.coin();
      showToast(`🗺️ „${title}“ automatisch in die Overworld eingeplant!`);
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

      state.activeTab = 'overworld';
      saveState();
      SoundFX.coin();
      showToast(`📅 Termin „${title}“ inkl. Puffer eingetragen!`);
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
      localStorage.removeItem(STORAGE_KEY);
      state = createStarterState();
      saveState();
      showToast('🔄 App auf sauberen Startzustand zurückgesetzt!');
      render();
    },

    loadDemoData() {
      state = createDemoState();
      state.activeTab = 'overworld';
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
