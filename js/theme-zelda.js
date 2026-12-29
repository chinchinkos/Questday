// QuestDay – Theme 2 Renderer: The Legend of Zelda (Sheikah Slate Map)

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
