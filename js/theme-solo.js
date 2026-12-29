// QuestDay – Theme 3 Renderer: Solo Leveling (The System)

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
