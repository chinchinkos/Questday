// QuestDay – Public Controller Actions (window.QuestApp) & Bootstrap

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
