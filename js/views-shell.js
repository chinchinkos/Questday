// QuestDay – App Shell Renderer (Main Render Loop, Top HUD, Overworld Tab & Bottom Nav)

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
