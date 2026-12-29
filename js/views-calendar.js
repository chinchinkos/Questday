// QuestDay – Calendar Tab (Day/Week View & Google/iCal Sync) and Add Task/Event Tab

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
