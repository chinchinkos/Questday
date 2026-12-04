// QuestDay – Intelligent Auto-Scheduler, Biorhythm Engine, Project Sessions & iCal/Google Calendar Sync

window.QuestScheduler = (function () {
  function pad(n) {
    return n < 10 ? '0' + n : '' + n;
  }

  function toDateStr(dateObj) {
    return (
      dateObj.getFullYear() +
      '-' +
      pad(dateObj.getMonth() + 1) +
      '-' +
      pad(dateObj.getDate())
    );
  }

  function addDays(dateStr, days) {
    const [y, m, d] = dateStr.split('-').map(Number);
    const dt = new Date(y, m - 1, d + days);
    return toDateStr(dt);
  }

  function daysBetween(startStr, endStr) {
    const [y1, m1, d1] = startStr.split('-').map(Number);
    const [y2, m2, d2] = endStr.split('-').map(Number);
    const t1 = new Date(y1, m1 - 1, d1).getTime();
    const t2 = new Date(y2, m2 - 1, d2).getTime();
    return Math.round((t2 - t1) / (1000 * 60 * 60 * 24));
  }

  // Monday of the calendar week (used as key for weekly session quotas)
  function weekKey(dateStr) {
    const [y, m, d] = dateStr.split('-').map(Number);
    const dt = new Date(y, m - 1, d);
    const mondayOffset = (dt.getDay() + 6) % 7; // Mo=0 ... So=6
    dt.setDate(dt.getDate() - mondayOffset);
    return toDateStr(dt);
  }

  function timeToMin(hhmm) {
    const [h, m] = hhmm.split(':').map(Number);
    return h * 60 + (m || 0);
  }

  function minToTime(mins) {
    const clamped = Math.max(0, Math.min(23 * 60 + 59, Math.round(mins)));
    const h = Math.floor(clamped / 60);
    const m = clamped % 60;
    return pad(h) + ':' + pad(m);
  }

  // Compute priority score for sorting tasks (Eisenhower + Deadline + Time Tightness)
  function computeTaskPriority(task, todayStr) {
    let score = 0;

    // 1. Importance weight
    if (task.importance === 'critical') score += 100;
    else if (task.importance === 'high') score += 60;
    else score += 25;

    // 2. Time tightness ("Wenig Zeit dafür / Dringend")
    if (task.timeAvailability === 'tight') score += 45;

    // 3. Deadline proximity
    if (task.deadline) {
      const diff = daysBetween(todayStr, task.deadline);
      if (diff <= 0) score += 120; // Due today or overdue!
      else if (diff === 1) score += 90;
      else if (diff <= 3) score += 65;
      else if (diff <= 6) score += 35;
      else score += Math.max(5, 25 - diff);
    } else {
      score += 15;
    }

    // 4. Hard / Long learning tasks get scheduling precedence so they secure early morning slots!
    if (isBossTask(task)) {
      score += 30;
    }
    if (task.category === 'study') {
      score += 25;
    }

    return score;
  }

  function isBossTask(task) {
    return (
      task.durationMinutes >= 60 ||
      task.importance === 'critical' ||
      (task.category === 'study' && task.durationMinutes >= 45) ||
      Boolean(task.isProjectStage)
    );
  }

  // ---------- Project helpers (Großprojekte & mittelfristige Projekte) ----------

  function projectTotals(proj) {
    let total = 0;
    let done = 0;
    (proj.milestones || []).forEach((ms) => {
      total += ms.totalSessions;
      done += Math.min(ms.totalSessions, ms.completedSessions);
    });
    return { total, done, remaining: Math.max(0, total - done) };
  }

  function activeMilestone(proj) {
    return (proj.milestones || []).find((ms) => ms.completedSessions < ms.totalSessions) || null;
  }

  // Forecast: at the chosen sessions/week, will each milestone make its deadline?
  function projectForecast(proj, todayStr) {
    const perWeek = Math.max(1, proj.sessionsPerWeek || 1);
    let cumulative = 0;
    let recommendedPerWeek = perWeek;
    const milestones = [];

    (proj.milestones || []).forEach((ms) => {
      const remaining = Math.max(0, ms.totalSessions - ms.completedSessions);
      if (remaining === 0) {
        milestones.push({ id: ms.id, done: true });
        return;
      }
      cumulative += remaining;
      const projectedDate = addDays(todayStr, Math.ceil((cumulative / perWeek) * 7) - 1);
      const daysLeft = ms.deadline ? daysBetween(todayStr, ms.deadline) + 1 : 9999;
      const weeksLeft = Math.max(1, daysLeft / 7);
      const neededPerWeek = Math.ceil(cumulative / weeksLeft);
      recommendedPerWeek = Math.max(recommendedPerWeek, neededPerWeek);
      milestones.push({
        id: ms.id,
        done: false,
        projectedDate,
        atRisk: Boolean(ms.deadline) && projectedDate > ms.deadline,
        overdue: Boolean(ms.deadline) && daysLeft <= 0
      });
    });

    return { milestones, recommendedPerWeek: Math.min(14, recommendedPerWeek) };
  }

  // Main Weekly Auto-Scheduler
  function buildWeeklySchedule(state) {
    const todayStr = state.todayStr;
    const ambition =
      window.QUESTDAY_DATA.ambitionModes[state.ambitionMode] ||
      window.QUESTDAY_DATA.ambitionModes.medium;
    const chrono =
      window.QUESTDAY_DATA.chronotypes[state.chronotype] ||
      window.QUESTDAY_DATA.chronotypes.balanced;
    const projectCfg = window.QUESTDAY_DATA.projectConfig;
    const bonusLog = state.bonusLog || [];

    const capacityFactor = state.capacityMultiplier || 1.0;
    const effectiveMaxTaskMins = Math.round(
      ambition.maxTaskMinutesPerDay * capacityFactor
    );

    // Build 7-day calendar array
    const weekDays = [];
    for (let i = 0; i < 7; i++) {
      const dateStr = addDays(todayStr, i);
      const isShielded = Boolean(state.shieldedDays && state.shieldedDays[dateStr]);
      weekDays.push({
        dayIndex: i,
        dateStr,
        weekKey: weekKey(dateStr),
        isShielded,
        occupiedIntervals: [], // { start, end, type, ref }
        nodes: [],
        scheduledTaskMinutes: 0,
        bossStagesCount: 0,
        projectSessions: {}, // projectId -> sessions placed on this day
        projectLastEnd: {}, // projectId -> end minute (incl. rest) of last session
        campfireMinutes:
          ambition.campfireMinutes + ((state.breakBoosts && state.breakBoosts[dateStr]) || 0),
        maxTaskMinutes: isShielded ? 0 : effectiveMaxTaskMins
      });
    }

    // Group the 7 rolling days into calendar weeks (max. 2 groups) for weekly session quotas
    const weekGroups = [];
    weekDays.forEach((d, i) => {
      const g = weekGroups.find((x) => x.key === d.weekKey);
      if (g) g.maxIdx = i;
      else weekGroups.push({ key: d.weekKey, minIdx: i, maxIdx: i });
    });

    // 1. Place fixed appointments (Google Calendar + Local Termine) & add Transition Buffers
    const events = state.events || [];
    weekDays.forEach((day) => {
      const dayEvents = events
        .filter((e) => e.date === day.dateStr)
        .sort((a, b) => timeToMin(a.startTime) - timeToMin(b.startTime));

      dayEvents.forEach((ev) => {
        const start = timeToMin(ev.startTime);
        const rawEnd = timeToMin(ev.endTime);
        const end = rawEnd > start ? rawEnd : start + 30;
        const bufferEnd = end + ambition.eventBufferMinutes;

        day.occupiedIntervals.push({
          start,
          end: bufferEnd,
          coreEnd: end,
          type: 'event',
          event: ev
        });

        day.nodes.push({
          id: 'node-ev-' + ev.id,
          eventId: ev.id,
          type: 'event',
          title: ev.title,
          category: ev.category || 'work',
          dateStr: day.dateStr,
          startTime: minToTime(start),
          endTime: minToTime(end),
          durationMinutes: Math.max(15, end - start),
          bufferAfter: ambition.eventBufferMinutes,
          source: ev.source || 'local',
          location: ev.location || '',
          completed: Boolean(ev.completed)
        });
      });

      // Reserve a natural lunch island (12:30 - 13:15) if no fixed appointment overlaps it
      const lunchStart = 12 * 60 + 30;
      const lunchEnd = 13 * 60 + 15;
      const overlapsLunch = day.occupiedIntervals.some(
        (iv) => iv.start < lunchEnd && iv.end > lunchStart
      );
      if (!overlapsLunch) {
        day.occupiedIntervals.push({
          start: lunchStart,
          end: lunchEnd,
          type: 'lunch_guard'
        });
      }
    });

    // 2. Project sessions: each project has sessions/week; sessions are pulled from its milestones in order
    const projectStageTasks = [];
    const projectShortfall = {}; // projectId -> sessions that did not fit this week (no deadline risk)

    (state.projects || [])
      .filter((p) => !p.completed)
      .forEach((proj) => {
        const queue = [];
        (proj.milestones || []).forEach((ms) => {
          for (let n = ms.completedSessions + 1; n <= ms.totalSessions; n++) {
            queue.push({ ms, num: n });
          }
        });
        let ptr = 0;

        weekGroups.forEach((g) => {
          if (proj.pausedWeek === g.key || (proj.pausedWeeks && proj.pausedWeeks[g.key])) return;
          const doneInWeek = bonusLog.filter(
            (e) => e.type === 'session' && e.projectId === proj.id && e.weekKey === g.key
          ).length;
          const quota = Math.max(0, (proj.sessionsPerWeek || 2) - doneInWeek);

          for (let k = 0; k < quota && ptr < queue.length; k++, ptr++) {
            const q = queue[ptr];
            const isBig = proj.kind === 'big';
            projectStageTasks.push({
              id: `ps-${proj.id}-${q.ms.id}-${q.num}`,
              projectId: proj.id,
              milestoneId: q.ms.id,
              isProjectStage: true,
              projectTitle: proj.title,
              milestoneTitle: q.ms.title,
              sessionNum: q.num,
              sessionTotal: q.ms.totalSessions,
              title: isBig
                ? `${q.ms.title} (Session ${q.num}/${q.ms.totalSessions})`
                : `${proj.title} (Session ${q.num}/${q.ms.totalSessions})`,
              category: 'project',
              importance: 'high',
              timeAvailability: 'flexible',
              deadline: q.ms.deadline,
              durationMinutes: proj.sessionMinutes || 60,
              allowedDays: [g.minIdx, g.maxIdx],
              completed: false
            });
          }
        });
      });

    // 3. Gather all candidate tasks (postponed tasks via "Verschiebe-Bombe" are hidden until their date)
    const regularTasks = (state.tasks || []).filter(
      (t) => !t.archived && !(t.postponedUntil && t.postponedUntil > todayStr)
    );

    const completedTodayTasks = regularTasks.filter(
      (t) => t.completed && (!t.completedDate || t.completedDate === todayStr)
    );

    const openRegularTasks = regularTasks.filter((t) => !t.completed);
    const fixedTimeTasks = [];
    const autoRegularTasks = [];
    openRegularTasks.forEach((t) => {
      const targetDate = t.fixedDate || t.deadline || todayStr;
      if (t.fixedStartTime && targetDate >= todayStr) {
        fixedTimeTasks.push({ task: t, targetDate });
      } else {
        autoRegularTasks.push(t);
      }
    });

    const openTasks = [...autoRegularTasks, ...projectStageTasks].sort(
      (a, b) => computeTaskPriority(b, todayStr) - computeTaskPriority(a, todayStr)
    );

    const todayObj = weekDays[0];

    // Helper: check if an interval overlaps any real occupied block (ignoring soft lunch_guard when placing completed/fixed items)
    function collidesWithOccupied(day, start, end, includeLunchGuard) {
      return day.occupiedIntervals.some((iv) => {
        if (!includeLunchGuard && iv.type === 'lunch_guard') return false;
        const ivEnd = iv.coreEnd != null ? iv.coreEnd : iv.end;
        return start < ivEnd && end > iv.start;
      });
    }

    // Helper: find a non-overlapping slot on a day for completed tasks / completed Bonuswelt sessions
    function findCollisionFreeDoneSlot(day, preferredStart, duration) {
      const dur = Math.max(15, duration || 30);
      if (
        typeof preferredStart === 'number' &&
        !collidesWithOccupied(day, preferredStart, preferredStart + dur, false)
      ) {
        return { start: preferredStart, end: preferredStart + dur };
      }
      const scanStart = ambition.workStartHour * 60;
      const scanEnd = 22 * 60;
      for (let s = scanStart; s + dur <= scanEnd; s += 15) {
        if (!collidesWithOccupied(day, s, s + dur, false)) {
          return { start: s, end: s + dur };
        }
      }
      const fallback = typeof preferredStart === 'number' ? preferredStart : scanStart;
      return { start: fallback, end: fallback + dur };
    }

    // 3a. Place tasks with an explicit user-chosen time FIRST so completed fallback & auto-scheduled items never overlap them
    fixedTimeTasks.forEach(({ task, targetDate }) => {
      const day = weekDays.find((d) => d.dateStr === targetDate);
      if (!day) return; // Target date is outside the current 7-day rolling window

      const start = timeToMin(task.fixedStartTime);
      const explicitEnd = task.fixedEndTime ? timeToMin(task.fixedEndTime) : null;
      const duration =
        explicitEnd && explicitEnd > start
          ? explicitEnd - start
          : Math.max(15, task.durationMinutes || 30);
      const end = start + duration;
      const boss = isBossTask({ ...task, durationMinutes: duration });

      // Reserve the exact task window first
      day.occupiedIntervals.push({
        start,
        end,
        coreEnd: end,
        type: boss ? 'hard' : 'task'
      });
      day.scheduledTaskMinutes += duration;
      if (boss) {
        day.bossStagesCount += Math.max(1, Math.ceil(duration / 45));
      }

      const hpTotal = task.hpTotal || duration;
      const hpRem = typeof task.hpRemaining === 'number' ? task.hpRemaining : hpTotal;

      day.nodes.push({
        id: 'node-task-' + task.id,
        taskId: task.id,
        projectId: null,
        milestoneId: null,
        projectTitle: null,
        milestoneTitle: null,
        sessionNum: null,
        sessionTotal: null,
        isProjectStage: false,
        isFixedTime: true,
        type: boss ? 'hard' : 'task',
        isHard: boss,
        isBoss: boss,
        title: task.title,
        category: task.category || 'work',
        importance: task.importance || 'normal',
        timeAvailability: task.timeAvailability || 'flexible',
        deadline: task.deadline || targetDate,
        pastDeadlineWarning: false,
        dateStr: day.dateStr,
        startTime: minToTime(start),
        endTime: minToTime(end),
        durationMinutes: duration,
        energyMatch: 'normal',
        hpTotal,
        hpRemaining: hpRem,
        completed: false
      });

      // Only add campfire break after a fixed-time boss task if it does NOT collide with another appointment/task
      if (
        boss &&
        end + day.campfireMinutes <= ambition.workEndHour * 60 &&
        !collidesWithOccupied(day, end, end + day.campfireMinutes, false)
      ) {
        const campId = 'node-camp-' + task.id;
        day.occupiedIntervals.push({
          start: end,
          end: end + day.campfireMinutes,
          coreEnd: end + day.campfireMinutes,
          type: 'campfire'
        });
        day.nodes.push({
          id: campId,
          type: 'campfire',
          title: 'Lagerfeuer-Rast & Durchatmen',
          dateStr: day.dateStr,
          startTime: minToTime(end),
          endTime: minToTime(end + day.campfireMinutes),
          durationMinutes: day.campfireMinutes,
          completed: Boolean(state.completedCampfires && state.completedCampfires[campId]),
          linkedTaskId: task.id,
          linkedProjectId: null
        });
      }
    });

    // 3b. Place completed tasks onto Today's Overworld (without ever colliding with events or fixed tasks)
    completedTodayTasks.forEach((t, idx) => {
      const boss = isBossTask(t);
      const dur = Math.max(15, t.durationMinutes || 30);
      const explicitStart = t.scheduledStart || t.fixedStartTime;
      const prefStart = explicitStart
        ? timeToMin(explicitStart)
        : (ambition.workStartHour + idx) * 60;
      const slot = findCollisionFreeDoneSlot(todayObj, prefStart, dur);
      const startTime = minToTime(slot.start);
      const endTime = minToTime(slot.end);

      todayObj.occupiedIntervals.push({
        start: slot.start,
        end: slot.end,
        coreEnd: slot.end,
        type: 'done'
      });
      todayObj.scheduledTaskMinutes += dur;
      todayObj.nodes.push({
        id: 'node-task-' + t.id,
        taskId: t.id,
        type: boss ? 'hard' : 'task',
        isHard: boss,
        isBoss: boss,
        isFixedTime: Boolean(t.fixedStartTime),
        title: t.title,
        category: t.category || 'work',
        importance: t.importance || 'normal',
        timeAvailability: t.timeAvailability || 'flexible',
        deadline: t.deadline || null,
        dateStr: todayStr,
        startTime,
        endTime,
        durationMinutes: dur,
        hpTotal: t.hpTotal || dur,
        hpRemaining: 0,
        completed: true
      });
    });

    // 3c. Project sessions finished today (from the Bonus-World log) stay visible without overlapping any appointment or task
    bonusLog
      .filter((e) => e.type === 'session' && e.date === todayStr)
      .forEach((e) => {
        const dur = Math.max(15, e.minutes || 60);
        const prefStart = e.startTime ? timeToMin(e.startTime) : null;
        const slot = findCollisionFreeDoneSlot(todayObj, prefStart, dur);
        todayObj.occupiedIntervals.push({
          start: slot.start,
          end: slot.end,
          coreEnd: slot.end,
          type: 'done_project'
        });
        todayObj.scheduledTaskMinutes += dur;
        todayObj.projectSessions[e.projectId] = (todayObj.projectSessions[e.projectId] || 0) + 1;
        todayObj.projectLastEnd[e.projectId] = slot.end;
        todayObj.nodes.push({
          id: 'node-logsess-' + e.id,
          type: 'project',
          isProjectStage: true,
          projectId: e.projectId,
          milestoneId: e.milestoneId,
          projectTitle: e.projectTitle,
          milestoneTitle: e.milestoneTitle,
          title: e.label,
          category: 'project',
          dateStr: todayStr,
          startTime: minToTime(slot.start),
          endTime: minToTime(slot.end),
          durationMinutes: dur,
          completed: true
        });
      });

    // Helper: Find best time slot on a given day for a task
    function findBestSlotOnDay(day, durationMins, opts) {
      if (day.isShielded) return null;
      if (day.scheduledTaskMinutes + durationMins > day.maxTaskMinutes) return null;

      const bossStagesNeeded = opts.countsAsBoss ? Math.max(1, Math.ceil(durationMins / 45)) : 0;
      if (opts.countsAsBoss && day.bossStagesCount + bossStagesNeeded > ambition.maxBossStagesPerDay) {
        return null;
      }

      const workStart = ambition.workStartHour * 60;
      const workEnd = ambition.workEndHour * 60;
      const totalBlockNeeded = durationMins + opts.breakAfter;

      let bestCandidate = null;
      let bestScore = -9999;

      // Scan in 15-minute increments
      for (let start = workStart; start + durationMins <= workEnd; start += 15) {
        const end = start + durationMins;
        const endWithBreak = Math.min(workEnd, start + totalBlockNeeded);

        // Check collision with existing intervals
        const collides = day.occupiedIntervals.some(
          (iv) => start < iv.end && endWithBreak > iv.start
        );
        if (collides) continue;

        // Score this slot based on Biorhythm & "Long Learning Tasks Early in the Day" rule
        const startHour = Math.floor(start / 60);
        const isPeak = chrono.peakHours.includes(startHour);
        const isLow = chrono.lowHours.includes(startHour);

        let slotScore = 100;

        if (opts.prefersEarly) {
          // Strongly prefer early morning / forenoon slots for long learning, hard tasks & project sessions
          slotScore += (workEnd - start) * 0.25;
          if (startHour <= 12) slotScore += 45;
          if (isPeak) slotScore += 35;
          if (isLow) slotScore -= 30;
        } else {
          // Lighter tasks prefer afternoon / later slots so a lighter task can be the End-of-Day Boss!
          slotScore += (start - workStart) * 0.12;
          if (isLow) slotScore += 25;
          if (isPeak && startHour <= 11) slotScore -= 25; // Keep early morning free for hard learning tasks
        }

        // Project sessions of the same project should form one block (= one portal trip)
        if (typeof opts.preferStart === 'number') {
          const gap = Math.abs(start - opts.preferStart);
          if (gap === 0) slotScore += 90;
          else if (gap <= 15) slotScore += 45;
        }

        if (slotScore > bestScore) {
          bestScore = slotScore;
          bestCandidate = { start, end, endWithBreak, isPeak, isLow };
        }
      }

      return bestCandidate;
    }

    const overflowTasks = [];
    const unscheduledProjectSessions = [];

    // 4. Schedule each open task across the 7-day week
    openTasks.forEach((task) => {
      const catMultiplier =
        (state.categoryMultipliers && state.categoryMultipliers[task.category]) || 1.0;
      const isSession = Boolean(task.isProjectStage);
      const duration = isSession
        ? task.durationMinutes
        : Math.round((task.durationMinutes || 30) * catMultiplier);
      const boss = isBossTask(task);

      // Determine day search order
      const daySearchOrder = [];
      if (isSession) {
        for (let d = task.allowedDays[0]; d <= task.allowedDays[1]; d++) daySearchOrder.push(d);
      } else {
        let maxDayIdx = 6;
        if (task.deadline) {
          const diff = daysBetween(todayStr, task.deadline);
          if (diff >= 0 && diff < 7) {
            maxDayIdx = diff;
          }
        }
        // Respect the deadline first; if nothing fits, try the remaining days of the week
        for (let d = 0; d <= maxDayIdx; d++) daySearchOrder.push(d);
        for (let d = maxDayIdx + 1; d < 7; d++) daySearchOrder.push(d);
      }

      let placed = false;

      for (const dIdx of daySearchOrder) {
        const day = weekDays[dIdx];
        if (isSession && (day.projectSessions[task.projectId] || 0) >= projectCfg.maxSessionsPerDay) {
          continue;
        }
        const breakAfter = boss ? day.campfireMinutes : ambition.routineBreakMinutes;
        const slot = findBestSlotOnDay(day, duration, {
          countsAsBoss: boss && !isSession,
          prefersEarly: boss || isSession || task.category === 'study',
          breakAfter,
          preferStart: isSession ? day.projectLastEnd[task.projectId] : undefined
        });
        if (!slot) continue;

        const pastDeadline = task.deadline && daysBetween(day.dateStr, task.deadline) < 0;

        day.occupiedIntervals.push({
          start: slot.start,
          end: slot.endWithBreak,
          type: isSession ? 'project' : boss ? 'hard' : 'task'
        });
        day.scheduledTaskMinutes += duration;
        if (boss && !isSession) {
          day.bossStagesCount += Math.max(1, Math.ceil(duration / 45));
        }
        if (isSession) {
          day.projectSessions[task.projectId] = (day.projectSessions[task.projectId] || 0) + 1;
          day.projectLastEnd[task.projectId] = slot.endWithBreak;
        }

        const hpTotal = task.hpTotal || duration;
        const hpRem = typeof task.hpRemaining === 'number' ? task.hpRemaining : hpTotal;

        day.nodes.push({
          id: 'node-task-' + task.id,
          taskId: task.id,
          projectId: task.projectId || null,
          milestoneId: task.milestoneId || null,
          projectTitle: task.projectTitle || null,
          milestoneTitle: task.milestoneTitle || null,
          sessionNum: task.sessionNum || null,
          sessionTotal: task.sessionTotal || null,
          isProjectStage: isSession,
          type: isSession ? 'project' : boss ? 'hard' : 'task',
          isHard: boss && !isSession,
          isBoss: boss && !isSession,
          title: task.title,
          category: task.category || 'work',
          importance: task.importance || 'normal',
          timeAvailability: task.timeAvailability || 'flexible',
          deadline: task.deadline || null,
          pastDeadlineWarning: Boolean(pastDeadline),
          dateStr: day.dateStr,
          startTime: minToTime(slot.start),
          endTime: minToTime(slot.end),
          durationMinutes: duration,
          energyMatch: slot.isPeak ? 'peak' : slot.isLow ? 'low' : 'normal',
          hpTotal,
          hpRemaining: hpRem,
          completed: false
        });

        // Visible "Lagerfeuer-Rast" after hard tasks & project sessions (within Feierabend-Cut)
        if (boss && slot.end + day.campfireMinutes <= ambition.workEndHour * 60) {
          const campId = 'node-camp-' + task.id;
          day.nodes.push({
            id: campId,
            type: 'campfire',
            title: 'Lagerfeuer-Rast & Durchatmen',
            dateStr: day.dateStr,
            startTime: minToTime(slot.end),
            endTime: minToTime(slot.end + day.campfireMinutes),
            durationMinutes: day.campfireMinutes,
            completed: Boolean(state.completedCampfires && state.completedCampfires[campId]),
            linkedTaskId: task.id,
            linkedProjectId: isSession ? task.projectId : null
          });
        }

        placed = true;
        break;
      }

      if (!placed) {
        const deadlineInWindow =
          task.deadline && daysBetween(todayStr, task.deadline) <= 6;
        if (isSession && !deadlineInWindow) {
          // Weekly target not reachable, but no deadline at risk -> gentle hint instead of overflow alarm
          projectShortfall[task.projectId] = (projectShortfall[task.projectId] || 0) + 1;
          unscheduledProjectSessions.push({
            ...task,
            effectiveDuration: duration
          });
        } else {
          overflowTasks.push({
            ...task,
            effectiveDuration: duration,
            priorityScore: computeTaskPriority(task, todayStr)
          });
        }
      }
    });

    // 5. Sort each day's nodes chronologically, detect any manual fixed-time overlaps,
    // mark early hard tasks as Red Levels ('hard'), and crown the final regular task as the End-of-Day Boss!
    // Project sessions ('project') live in the Bonus World and are never the day boss.
    weekDays.forEach((day, dIdx) => {
      day.nodes.sort((a, b) => timeToMin(a.startTime) - timeToMin(b.startTime));

      // Detect any remaining time overlap (only possible if two manual fixed events/tasks share a time slot)
      for (let i = 0; i < day.nodes.length; i++) {
        const a = day.nodes[i];
        const aStart = timeToMin(a.startTime);
        const aEnd = timeToMin(a.endTime);
        for (let j = i + 1; j < day.nodes.length; j++) {
          const b = day.nodes[j];
          const bStart = timeToMin(b.startTime);
          const bEnd = timeToMin(b.endTime);
          if (aStart < bEnd && bStart < aEnd) {
            a.hasOverlapWarning = true;
            b.hasOverlapWarning = true;
          }
        }
      }

      const taskNodesOnDay = day.nodes.filter(
        (n) => n.type === 'task' || n.type === 'hard' || n.type === 'boss'
      );

      taskNodesOnDay.forEach((n, idx) => {
        const isLastTaskOfDay = idx === taskNodesOnDay.length - 1;
        if (isLastTaskOfDay) {
          n.type = 'boss';
          n.isDayBoss = true;
          n.hpTotal = n.hpTotal || n.durationMinutes || 30;
          if (typeof n.hpRemaining !== 'number') {
            n.hpRemaining = n.completed ? 0 : n.hpTotal;
          }
        } else if (n.isHard || n.isBoss) {
          n.type = 'hard';
          n.isDayBoss = false;
        } else {
          n.type = 'task';
          n.isDayBoss = false;
        }
      });

      let levelCounter = 1;
      let foundActive = false;

      day.nodes.forEach((node) => {
        const isLevel = node.type === 'task' || node.type === 'hard' || node.type === 'boss';
        if (isLevel) node.levelCode = `${dIdx + 1}-${levelCounter++}`;
        if (isLevel || node.type === 'project') {
          if (!node.completed && !foundActive) {
            node.isActiveNext = true;
            foundActive = true;
          } else {
            node.isActiveNext = false;
          }
        }
      });
    });

    return {
      weekDays,
      weekGroups,
      overflowTasks,
      projectShortfall,
      unscheduledProjectSessions,
      ambition,
      chrono,
      effectiveMaxTaskMins
    };
  }

  function nodePrefix(node, short) {
    if (node.type === 'boss') return short ? '🏰 BOSS: ' : '🏰 [BOSS] ';
    if (node.type === 'hard') return short ? '⚔️ Fokus: ' : '⚔️ [Fokus] ';
    if (node.type === 'campfire') return short ? '🏕️ Rast: ' : '🏕️ [PAUSE] ';
    if (node.type === 'project') return short ? '🌀 Projekt: ' : '🌀 [Projekt] ';
    return short ? '⭐ Level: ' : '⭐ [QuestDay] ';
  }

  // Generate Google Calendar Quick-Add URL for a single node
  function createGoogleCalendarUrl(node) {
    const cleanDate = node.dateStr.replace(/-/g, '');
    const cleanStart = node.startTime.replace(':', '') + '00';
    const cleanEnd = node.endTime.replace(':', '') + '00';
    const dates = `${cleanDate}T${cleanStart}/${cleanDate}T${cleanEnd}`;
    const details = `Automatisch geplant von QuestDay (${node.durationMinutes} Min).`;
    return (
      'https://calendar.google.com/calendar/render?action=TEMPLATE' +
      '&text=' +
      encodeURIComponent(nodePrefix(node, false) + node.title) +
      '&dates=' +
      encodeURIComponent(dates) +
      '&details=' +
      encodeURIComponent(details)
    );
  }

  // Generate downloadable .ics file content for the entire scheduled week
  function exportWeekToICS(weekDays) {
    const lines = [
      'BEGIN:VCALENDAR',
      'VERSION:2.0',
      'PRODID:-//QuestDay//Alltags-Overworld//DE',
      'CALSCALE:GREGORIAN',
      'METHOD:PUBLISH'
    ];

    weekDays.forEach((day) => {
      day.nodes.forEach((node) => {
        if (node.type === 'event' && node.source === 'gcal') return; // don't duplicate imported gcal events
        const dClean = node.dateStr.replace(/-/g, '');
        const sClean = node.startTime.replace(':', '') + '00';
        const eClean = node.endTime.replace(':', '') + '00';

        lines.push('BEGIN:VEVENT');
        lines.push(`UID:${node.id}-${dClean}@questday.app`);
        lines.push(`DTSTART:${dClean}T${sClean}`);
        lines.push(`DTEND:${dClean}T${eClean}`);
        lines.push(`SUMMARY:${nodePrefix(node, true)}${node.title}`);
        lines.push(`DESCRIPTION:Geplant mit QuestDay (${node.durationMinutes} Min)`);
        lines.push('END:VEVENT');
      });
    });

    lines.push('END:VCALENDAR');
    return lines.join('\r\n');
  }

  // Parse an imported .ics file (from Google Calendar / Apple Calendar) into fixed events
  function parseICS(icsText) {
    const imported = [];
    const blocks = icsText.split('BEGIN:VEVENT').slice(1);
    blocks.forEach((block, i) => {
      const summaryMatch = block.match(/SUMMARY[^:]*:(.*)/i);
      const dtStartMatch = block.match(/DTSTART[^:]*:(\d{8})T(\d{4})/i);
      const dtEndMatch = block.match(/DTEND[^:]*:(\d{8})T(\d{4})/i);

      if (summaryMatch && dtStartMatch) {
        const rawDate = dtStartMatch[1];
        const rawStart = dtStartMatch[2];
        const rawEnd = dtEndMatch ? dtEndMatch[2] : rawStart;

        const dateStr = `${rawDate.slice(0, 4)}-${rawDate.slice(4, 6)}-${rawDate.slice(6, 8)}`;
        const startTime = `${rawStart.slice(0, 2)}:${rawStart.slice(2, 4)}`;
        let endTime = `${rawEnd.slice(0, 2)}:${rawEnd.slice(2, 4)}`;
        if (endTime <= startTime) {
          endTime = minToTime(timeToMin(startTime) + 45);
        }

        imported.push({
          id: 'gcal-imp-' + Date.now() + '-' + i,
          title: summaryMatch[1].trim(),
          date: dateStr,
          startTime,
          endTime,
          source: 'gcal',
          category: 'work'
        });
      }
    });
    return imported;
  }

  return {
    toDateStr,
    addDays,
    daysBetween,
    weekKey,
    timeToMin,
    minToTime,
    isBossTask,
    computeTaskPriority,
    projectTotals,
    activeMilestone,
    projectForecast,
    buildWeeklySchedule,
    createGoogleCalendarUrl,
    exportWeekToICS,
    parseICS
  };
})();
