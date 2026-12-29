// QuestDay – Interactive Modal Renderer (Basar, Backpack, Overflow & Quest/Boss/Project Nodes)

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
