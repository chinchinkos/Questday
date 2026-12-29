// QuestDay – Projects Tab (Grossprojekte & Bonuswelt) and Settings Tab (Themes, Ambition, Shop)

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
