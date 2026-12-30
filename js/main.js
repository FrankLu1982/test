(function () {
  'use strict';

  const STEP_MS = 1000;
  const ROLL_ANIM_MS = 780;
  const ORDER_ROLL_ANIM_MS = 950;
  const FLICKER_MS = 85;
  const CPU_THINK_MS = 1000;
  const CPU_CLICK_HIGHLIGHT_MS = 520;

  let state = null;
  let stepTimer = null;
  let rollTimer = null;
  let rollFlickerTimer = null;
  let orderRollTimer = null;
  let orderFlickerTimer = null;
  let cpuThinkTimer = null;
  let cpuClickTimer = null;
  let rollingDie1 = null;
  let rollingDie2 = null;
  let isRolling = false;
  let pendingJunctionOptions = null;
  let selectedTotalCount = 2;
  let selectedHumanCount = 1;

  function getNS() {
    return window.TaiwanMonopoly || {};
  }

  function clearCpuHighlight() {
    const active = document.querySelectorAll('.is-cpu-clicking');
    for (let i = 0; i < active.length; i++) {
      active[i].classList.remove('is-cpu-clicking');
    }
  }

  function clearCpuTimers() {
    if (cpuThinkTimer) {
      clearTimeout(cpuThinkTimer);
      cpuThinkTimer = null;
    }
    if (cpuClickTimer) {
      clearTimeout(cpuClickTimer);
      cpuClickTimer = null;
    }
    clearCpuHighlight();
  }

  function clearOrderTimers() {
    if (orderRollTimer) {
      clearTimeout(orderRollTimer);
      orderRollTimer = null;
    }
    if (orderFlickerTimer) {
      clearInterval(orderFlickerTimer);
      orderFlickerTimer = null;
    }
  }

  function clearTimers() {
    if (stepTimer) {
      clearTimeout(stepTimer);
      stepTimer = null;
    }
    if (rollTimer) {
      clearTimeout(rollTimer);
      rollTimer = null;
    }
    if (rollFlickerTimer) {
      clearInterval(rollFlickerTimer);
      rollFlickerTimer = null;
    }
    clearOrderTimers();
    clearCpuTimers();
    rollingDie1 = null;
    rollingDie2 = null;
    isRolling = false;
  }

  function getActivePlayer() {
    if (!state) return null;
    return state.players[state.activePlayerIndex] || null;
  }

  function addLog(message) {
    if (!state) return;
    state.log.push(message);
  }

  function isCpuActive() {
    const player = getActivePlayer();
    return Boolean(state && player && player.isCpu && state.phase !== 'GAME_OVER');
  }

  function scheduleCpuAction(buttonSelector, fallbackAction) {
    clearCpuTimers();
    if (!isCpuActive()) return;

    const actingPlayerId = getActivePlayer().id;
    cpuThinkTimer = setTimeout(() => {
      cpuThinkTimer = null;
      const cur = getActivePlayer();
      if (!state || !cur || !cur.isCpu || cur.id !== actingPlayerId || state.phase === 'GAME_OVER') {
        return;
      }

      const btn = buttonSelector ? document.querySelector(buttonSelector) : null;
      if (!btn || btn.disabled) {
        if (typeof fallbackAction === 'function') fallbackAction();
        return;
      }

      btn.classList.add('is-cpu-clicking');
      cpuClickTimer = setTimeout(() => {
        cpuClickTimer = null;
        btn.classList.remove('is-cpu-clicking');
        const latest = getActivePlayer();
        if (
          !state ||
          !latest ||
          !latest.isCpu ||
          latest.id !== actingPlayerId ||
          state.phase === 'GAME_OVER'
        ) {
          return;
        }
        if (btn.isConnected && !btn.disabled) {
          btn.click();
        } else if (typeof fallbackAction === 'function') {
          fallbackAction();
        }
      }, CPU_CLICK_HIGHLIGHT_MS);
    }, CPU_THINK_MS);
  }

  function maybeScheduleCpuTurnStart() {
    const { Engine } = getNS();
    if (!isCpuActive() || state.phase !== 'READY' || !Engine) return;
    const action = Engine.chooseCpuTurnStartAction(state);
    scheduleCpuAction(`#turn-panel [data-action="${action}"]`);
  }

  function canSaveNow() {
    const { UI } = getNS();
    const player = getActivePlayer();
    return Boolean(
      state &&
        player &&
        !player.isCpu &&
        state.phase === 'READY' &&
        !isRolling &&
        !(UI && typeof UI.isModalOpen === 'function' && UI.isModalOpen())
    );
  }

  function canLoadNow() {
    const { UI } = getNS();
    if (!state) return true;
    const player = getActivePlayer();
    const modalOpen = Boolean(UI && typeof UI.isModalOpen === 'function' && UI.isModalOpen());
    if (modalOpen) return false;
    if (state.phase === 'GAME_OVER') return true;
    return Boolean(player && !player.isCpu && state.phase === 'READY' && !isRolling);
  }

  function syncTopBar() {
    const { UI } = getNS();
    if (UI && typeof UI.syncTopUtilityBar === 'function') {
      UI.syncTopUtilityBar({
        canSave: canSaveNow(),
        canLoad: canLoadNow(),
      });
    }
  }

  function advanceToNextTurn() {
    const { Engine, BOARD, UI } = getNS();
    if (!state || state.phase === 'GAME_OVER' || !Engine) return;

    clearCpuTimers();
    Engine.nextTurn(state);
    const nextPlayer = getActivePlayer();
    if (nextPlayer) {
      addLog(`—— 第 ${state.turnNumber} 回合：輪到 ${nextPlayer.name} ——`);
      if (nextPlayer.islandStay) {
        const islandName = BOARD.NODES[nextPlayer.islandStay]
          ? BOARD.NODES[nextPlayer.islandStay].name
          : nextPlayer.islandStay;
        UI.showToast(`輪到 ${nextPlayer.name} 轉動${islandName}轉盤！`);
      } else {
        UI.showToast(
          nextPlayer.isCpu
            ? `輪到 ${nextPlayer.name}（電腦）擲骰子！`
            : `輪到 ${nextPlayer.name} 擲骰子！`
        );
      }
    }
    renderAll();
    maybeScheduleCpuTurnStart();
  }

  function getSidebarCallbacks() {
    return {
      onRoll: () => handleRoll(),
      onSpinWheel: handleSpinWheel,
      onUseChooseDice: handleUseChooseDice,
      onUseRoadblock: handleUseRoadblock,
      onPayBail: handlePayBail,
      onSkipJail: handleSkipJail,
      onOpenChoice: openJunctionIfPending,
      onOpenDebt: openDebtIfPending,
      onViewProperties: handleViewProperties,
      onRestart: handleRestart,
    };
  }

  function renderAll(mapOptions) {
    const { UI } = getNS();
    if (!state || !UI) return;

    const opts = Object.assign(
      {
        onNodeClick: handleNodeClick,
      },
      mapOptions || {}
    );

    if (
      state.phase === 'WAITING_CHOICE' &&
      Array.isArray(pendingJunctionOptions) &&
      !opts.highlightEdges
    ) {
      const player = getActivePlayer();
      if (player) {
        opts.highlightEdges = pendingJunctionOptions.map(
          (o) => `${player.nodeId}->${o.to}`
        );
      }
    }

    UI.renderMap(state, opts);
    UI.renderSidebar(state, getSidebarCallbacks(), {
      isRolling,
      rollingDie1,
      rollingDie2,
      isBusy: isRolling || state.phase === 'MOVING',
    });
    syncTopBar();
  }

  function handleNodeClick(nodeId) {
    const { UI } = getNS();
    if (!state || !UI) return;
    if (isCpuActive()) return;
    // Do not interrupt blocking decision modals
    if (UI.isModalOpen()) return;
    if (state.phase === 'WAITING_CHOICE' || state.phase === 'DEBT' || state.phase === 'GAME_OVER') {
      return;
    }
    UI.showNodeDetailModal(state, nodeId, syncTopBar);
    syncTopBar();
  }

  function handleViewProperties() {
    const { UI } = getNS();
    const player = getActivePlayer();
    if (!state || !UI || !player) return;
    if (isCpuActive()) return;
    if (state.phase === 'DEBT') return;
    UI.showPropertyDrawer(state, player, syncTopBar);
    syncTopBar();
  }

  function handleRestart() {
    const { UI } = getNS();
    clearTimers();
    pendingJunctionOptions = null;
    state = null;
    if (UI) {
      UI.closeModal();
      UI.hideOrderModal();
      UI.showSetup();
    }
    syncTopBar();
  }

  function startGame(orderedConfigs) {
    const { State, UI } = getNS();
    clearTimers();
    pendingJunctionOptions = null;

    const configs = Array.isArray(orderedConfigs) && orderedConfigs.length >= 2
      ? orderedConfigs
      : UI.buildSetupParticipants(selectedTotalCount, UI.readSetupConfigs());
    state = State.createGameState(configs);

    const hasOrder = configs.every((c) => typeof c.orderRoll === 'number');
    if (hasOrder) {
      const summary = configs
        .map((c, idx) => `${idx + 1}.${c.name}（${c.orderRoll}點）`)
        .join('、');
      addLog(`順序決定：${summary}。`);
    }
    addLog(`遊戲開始！共 ${configs.length} 位玩家從起點出發。`);

    UI.closeModal();
    UI.showGameApp();
    renderAll();

    const first = getActivePlayer();
    if (first) {
      UI.showToast(
        first.isCpu
          ? `輪到 ${first.name}（電腦）擲骰子！`
          : `輪到 ${first.name} 擲骰子！`
      );
    }
    maybeScheduleCpuTurnStart();
  }

  function formatRollLog(playerName, rolled) {
    if (rolled.usedChoose) {
      return `${playerName} 使用「自選點數」道具，指定前進 ${rolled.total} 點。`;
    }
    if (rolled.usedDouble) {
      return `${playerName}（雙骰子）擲出 ${rolled.die1} + ${rolled.die2} = ${rolled.total} 點。`;
    }
    return `${playerName} 擲出 ${rolled.die1} 點。`;
  }

  function startRollAnimation(rolled, onDone) {
    const { UI } = getNS();
    rollingDie1 = Math.floor(Math.random() * 6) + 1;
    rollingDie2 = rolled.usedDouble ? Math.floor(Math.random() * 6) + 1 : null;
    isRolling = true;
    renderAll();

    rollFlickerTimer = setInterval(() => {
      rollingDie1 = Math.floor(Math.random() * 6) + 1;
      rollingDie2 = rolled.usedDouble ? Math.floor(Math.random() * 6) + 1 : null;
      const faces = document.querySelectorAll('#turn-panel .die-face');
      if (faces[0] && UI && typeof UI.updateDieFace === 'function') {
        UI.updateDieFace(faces[0], rollingDie1, { rolling: true });
      }
      if (faces[1] && rollingDie2 != null && UI && typeof UI.updateDieFace === 'function') {
        UI.updateDieFace(faces[1], rollingDie2, { rolling: true });
      }
    }, FLICKER_MS);

    rollTimer = setTimeout(() => {
      if (rollFlickerTimer) {
        clearInterval(rollFlickerTimer);
        rollFlickerTimer = null;
      }
      rollTimer = null;
      rollingDie1 = null;
      rollingDie2 = null;
      isRolling = false;
      onDone();
    }, ROLL_ANIM_MS);
  }

  function handleRoll(chosenValue) {
    const { Engine } = getNS();
    if (!state || isRolling || state.phase !== 'READY') return;

    const player = getActivePlayer();
    if (!player || player.inJail || player.islandStay) return;

    clearCpuTimers();
    const rolled = Engine.rollDice(state, undefined, chosenValue);
    startRollAnimation(rolled, () => {
      addLog(formatRollLog(player.name, rolled));
      renderAll();
      runNextStep();
    });
  }

  function handleUseChooseDice() {
    const { UI } = getNS();
    if (!state || isRolling || state.phase !== 'READY') return;
    if (isCpuActive()) return;
    const player = getActivePlayer();
    if (
      !player ||
      player.inJail ||
      player.islandStay ||
      !player.items ||
      player.items.chooseDice <= 0
    ) {
      return;
    }
    UI.showChooseDiceModal(
      (val) => {
        syncTopBar();
        handleRoll(val);
      },
      syncTopBar
    );
    syncTopBar();
  }

  function handleUseRoadblock() {
    const { Engine, BOARD, UI } = getNS();
    if (!state || isRolling) return;
    if (isCpuActive()) return;
    if (state.phase !== 'READY') return;
    const player = getActivePlayer();
    if (!player || !player.items || player.items.roadblock <= 0) return;

    UI.showRoadblockModal(
      state,
      (nodeId) => {
        const res = Engine.placeRoadblock(state, nodeId);
        if (res.ok) {
          const name = BOARD.NODES[nodeId] ? BOARD.NODES[nodeId].name : nodeId;
          UI.showToast(`已在「${name}」放置擋路柵欄！`, 'gain');
          addLog(`${player.name} 在「${name}」放置了擋路柵欄 🚧。`);
          renderAll();
        } else {
          syncTopBar();
        }
      },
      syncTopBar
    );
    syncTopBar();
  }

  function handleSpinWheel() {
    const { Engine, BOARD, UI } = getNS();
    if (!state || isRolling || state.phase !== 'READY') return;
    const player = getActivePlayer();
    if (!player || !player.islandStay) return;

    clearCpuTimers();
    const islandId = player.islandStay;
    const islandNode = BOARD.NODES[islandId];
    const islandName = islandNode ? islandNode.name : islandId;

    UI.showWheelModal(
      state,
      islandId,
      () => Engine.spinIslandWheel(state, islandId),
      (segment) => {
        const result = Engine.applyWheelResult(state, islandId, segment);
        addLog(`${player.name} 在${islandName}轉盤抽中「${segment.label}」：${result.desc}`);
        if (segment.kind === 'cash') {
          UI.showToast(
            `${segment.label}`,
            segment.amount >= 0 ? 'gain' : 'loss'
          );
        } else {
          UI.showToast(`抽中：${segment.label}`, segment.kind === 'jail' ? 'loss' : 'gain');
        }

        if (result.stayedOnIsland) {
          addLog(`${player.name} 留在${islandName}觀光一回合，下回合可再轉一次轉盤！`);
        } else if (result.returnedTo) {
          const portName = BOARD.NODES[result.returnedTo]
            ? BOARD.NODES[result.returnedTo].name
            : result.returnedTo;
          addLog(`${player.name} 結束離島停留，返回${portName}。`);
        } else if (result.sentToJail) {
          addLog(`${player.name} 被送往留置所拘留 1 回合。`);
        }

        if (!result.ok && result.pendingDebt) {
          renderAll();
          openDebtIfPending();
          return;
        }

        state.phase = 'ACTION';
        advanceToNextTurn();
      },
      () => {
        if (player.isCpu) {
          scheduleCpuAction('#action-modal [data-action="confirm"]');
        }
      }
    );

    if (player.isCpu) {
      scheduleCpuAction('#action-modal [data-action="spin"]');
    }
  }

  function handlePayBail() {
    const { Engine, State, UI } = getNS();
    if (!state || isRolling || state.phase !== 'READY') return;

    const player = getActivePlayer();
    if (!player || !player.inJail) return;

    clearCpuTimers();
    const result = Engine.payBailAndRoll(state);
    if (!result.ok) {
      UI.showToast('現金不足，無法保釋！', 'loss');
      renderAll();
      return;
    }

    UI.showToast(`支付保釋金 -${UI.formatMoney(State.CONFIG.bailCost)}`, 'loss');
    addLog(`${player.name} 支付保釋金 ${UI.formatMoney(State.CONFIG.bailCost)} 離開留置所。`);
    startRollAnimation(result, () => {
      addLog(formatRollLog(player.name, result));
      renderAll();
      runNextStep();
    });
  }

  function handleSkipJail() {
    const { Engine, UI } = getNS();
    if (!state || isRolling || state.phase !== 'READY') return;

    const player = getActivePlayer();
    if (!player || !player.inJail) return;

    clearCpuTimers();
    Engine.skipTurnInJail(state);
    addLog(`${player.name} 在留置所休息一回合。`);
    UI.showToast(`${player.name} 留置休息一回合。`);
    advanceToNextTurn();
  }

  function runNextStep(chosenNodeId) {
    const { Engine, BOARD, State, UI } = getNS();
    if (!state || state.phase === 'GAME_OVER') return;

    const player = getActivePlayer();
    if (!player) return;

    const res = Engine.stepOnce(state, chosenNodeId);

    if (res.status === 'choose') {
      pendingJunctionOptions = res.options || [];
      renderAll();
      openJunctionIfPending();
      return;
    }

    pendingJunctionOptions = null;

    if (res.farePaid > 0) {
      UI.showToast(`交通票價 -${UI.formatMoney(res.farePaid)}`, 'loss');
      addLog(`${player.name} 支付船／機票價 ${UI.formatMoney(res.farePaid)}。`);
    }

    if (res.passedStart) {
      UI.showToast(
        `經過起點！領取 ${UI.formatMoney(State.CONFIG.startSalary)}`,
        'gain'
      );
      addLog(
        `${player.name} 經過起點，領取獎金 ${UI.formatMoney(State.CONFIG.startSalary)}。`
      );
    }

    if (res.hitRoadblock) {
      const blockedNode = BOARD.NODES[player.nodeId];
      const blockedName = blockedNode ? blockedNode.name : player.nodeId;
      UI.showToast(`🚧 撞上擋路柵欄！停在「${blockedName}」`, 'loss');
      addLog(`${player.name} 在「${blockedName}」被擋路柵欄攔下！`);
    }

    if (res.passToll) {
      if (res.passToll.ok) {
        UI.showToast(
          `路過${res.passToll.name}，支付過路費 -${UI.formatMoney(res.passToll.rent)} 給 ${res.passToll.ownerName}`,
          'loss'
        );
        addLog(
          `${player.name} 路過${res.passToll.name}，支付過路費 ${UI.formatMoney(res.passToll.rent)} 給 ${res.passToll.ownerName}。`
        );
      } else if (res.status === 'debt') {
        addLog(
          `${player.name} 路過${res.passToll.name}，欠 ${res.passToll.ownerName} 過路費 ${UI.formatMoney(res.passToll.rent)}，需籌措現金。`
        );
        renderAll({ movingPlayerId: player.id });
        openDebtIfPending();
        return;
      }
    }

    renderAll({ movingPlayerId: player.id });

    if (res.status === 'moved') {
      stepTimer = setTimeout(() => {
        stepTimer = null;
        runNextStep();
      }, STEP_MS);
      return;
    }

    // Arrived at destination
    const arrivedNode = BOARD.NODES[player.nodeId];
    addLog(`${player.name} 抵達「${arrivedNode ? arrivedNode.name : player.nodeId}」。`);
    stepTimer = setTimeout(() => {
      stepTimer = null;
      renderAll();
      resolveCurrentLanding();
    }, STEP_MS);
  }

  function openJunctionIfPending() {
    const { Engine, UI } = getNS();
    if (!state || state.phase !== 'WAITING_CHOICE' || !pendingJunctionOptions) {
      return;
    }
    const player = getActivePlayer();
    const anyAffordable = pendingJunctionOptions.some((o) => o.affordable);
    if (!anyAffordable) {
      state.stepsRemaining = 0;
      state.phase = 'ACTION';
      pendingJunctionOptions = null;
      addLog('所有路線現金不足，結束本回合移動。');
      advanceToNextTurn();
      return;
    }
    const optionsSnapshot = pendingJunctionOptions;
    UI.showJunctionModal(state, optionsSnapshot, (targetId) => {
      pendingJunctionOptions = null;
      runNextStep(targetId);
    });

    if (player && player.isCpu && Engine) {
      const targetId = Engine.chooseCpuEdge(state, optionsSnapshot);
      if (targetId) {
        scheduleCpuAction(`#action-modal [data-choice="${targetId}"]`);
      }
    }
  }

  function openDebtIfPending() {
    const { Engine, BOARD, UI } = getNS();
    if (!state || state.phase !== 'DEBT' || !state.pendingDebt) return;

    const debt = state.pendingDebt;
    const player = getActivePlayer();
    if (!player) return;

    UI.showDebtModal(
      state,
      debt,
      (nodeId) => {
        const nodeName = BOARD.NODES[nodeId] ? BOARD.NODES[nodeId].name : nodeId;
        const sold = Engine.sellProperty(state, nodeId);
        if (sold.ok) {
          UI.showToast(`出售 ${nodeName} +${UI.formatMoney(sold.refunded)}`, 'gain');
          addLog(
            `${player.name} 出售 ${nodeName}，回收現金 ${UI.formatMoney(sold.refunded)}。`
          );
        }
        if (player.cash >= debt.amount) {
          const settled = Engine.settleDebtOrBankrupt(
            state,
            debt.amount,
            debt.creditorId,
            debt.recipients
          );
          if (settled.ok) {
            UI.closeModal();
            UI.showToast(`已清償債務 -${UI.formatMoney(debt.amount)}`, 'loss');
            addLog(`${player.name} 湊足資金，清償債務 ${UI.formatMoney(debt.amount)}。`);
            if (state.stepsRemaining > 0) {
              state.phase = 'MOVING';
              renderAll({ movingPlayerId: player.id });
              stepTimer = setTimeout(() => {
                stepTimer = null;
                runNextStep();
              }, STEP_MS);
            } else {
              state.phase = 'ACTION';
              advanceToNextTurn();
            }
            return;
          }
        }
        renderAll();
        openDebtIfPending();
      },
      () => {
        UI.closeModal();
        addLog(`${player.name} 宣告破產！`);
        const outcome = Engine.declareBankruptcy(state, debt.creditorId);
        renderAll();
        if (outcome.winnerId || state.phase === 'GAME_OVER') {
          UI.showVictoryModal(state, handleRestart);
        } else {
          Engine.nextTurn(state);
          const nextP = getActivePlayer();
          if (nextP) {
            addLog(`輪到 ${nextP.name}。`);
            UI.showToast(
              nextP.isCpu
                ? `輪到 ${nextP.name}（電腦）擲骰子！`
                : `輪到 ${nextP.name} 擲骰子！`
            );
          }
          renderAll();
          maybeScheduleCpuTurnStart();
        }
      }
    );

    if (player.isCpu && Engine) {
      const debtDecision = Engine.chooseCpuDebtAction(state);
      if (debtDecision && debtDecision.action === 'sell' && debtDecision.nodeId) {
        scheduleCpuAction(`#action-modal [data-sell="${debtDecision.nodeId}"]`);
      } else {
        scheduleCpuAction('#action-modal [data-action="bankrupt"]');
      }
    }
  }

  function resolveCurrentLanding() {
    const { Engine, BOARD, State, UI } = getNS();
    if (!state || state.phase === 'GAME_OVER') return;

    const player = getActivePlayer();
    if (!player) return;

    const landing = Engine.resolveLanding(state);
    const cpuDecision = player.isCpu ? Engine.chooseCpuLandingDecision(state, landing) : null;

    if (landing.type === 'unowned_property') {
      const node = BOARD.NODES[landing.nodeId];
      UI.showBuyModal(
        state,
        node,
        landing.canAfford,
        () => {
          const bought = Engine.buyProperty(state, node.id);
          if (bought.ok) {
            UI.showToast(`購入 ${node.name} -${UI.formatMoney(node.price)}`, 'loss');
            addLog(`${player.name} 購入 ${node.name}（${UI.formatMoney(node.price)}）。`);
            if (State.hasRegionMonopoly(state, player.id, node.region)) {
              const regionName = BOARD.REGIONS[node.region].name;
              UI.showToast(`👑 獨佔「${regionName}」區！過路費 1.5 倍！`, 'gain');
              addLog(`${player.name} 獨佔「${regionName}」區域，過路費提升為 1.5 倍！`);
            }
          }
          advanceToNextTurn();
        },
        () => {
          addLog(`${player.name} 放棄購買 ${node.name}。`);
          advanceToNextTurn();
        }
      );
      if (cpuDecision) {
        scheduleCpuAction(`#action-modal [data-action="${cpuDecision}"]`);
      }
      return;
    }

    if (landing.type === 'own_property') {
      const node = BOARD.NODES[landing.nodeId];
      const prop = state.properties[node.id];
      if (prop.level >= State.CONFIG.maxLevel) {
        UI.showInfoModal(
          `${node.name}（最高等級）`,
          `這裡已經是你建造的頂級地標（${BOARD.LEVEL_LABELS[prop.level]}），無須再升級！`,
          '確認',
          () => advanceToNextTurn()
        );
        if (cpuDecision) {
          scheduleCpuAction(`#action-modal [data-action="${cpuDecision}"]`);
        }
        return;
      }
      UI.showUpgradeModal(
        state,
        node,
        prop,
        landing.canUpgrade,
        () => {
          const upgraded = Engine.upgradeProperty(state, node.id);
          if (upgraded.ok) {
            UI.showToast(
              `升級 ${node.name} 至 Lv.${upgraded.level} -${UI.formatMoney(node.upgradeCost)}`,
              'loss'
            );
            addLog(
              `${player.name} 將 ${node.name} 升級為 Lv.${upgraded.level}（${BOARD.LEVEL_LABELS[upgraded.level]}）。`
            );
          }
          advanceToNextTurn();
        },
        () => {
          addLog(`${player.name} 維持 ${node.name} 目前等級。`);
          advanceToNextTurn();
        }
      );
      if (cpuDecision) {
        scheduleCpuAction(`#action-modal [data-action="${cpuDecision}"]`);
      }
      return;
    }

    if (landing.type === 'rent') {
      if (landing.ok) {
        UI.showToast(
          `支付過路費 -${UI.formatMoney(landing.rent)} 給 ${landing.ownerName}`,
          'loss'
        );
        addLog(
          `${player.name} 支付過路費 ${UI.formatMoney(landing.rent)} 給 ${landing.ownerName}。`
        );
        renderAll();
        UI.showInfoModal(
          `過路費：${landing.name}`,
          `此地屬於 ${landing.ownerName}，已自動支付過路費 ${UI.formatMoney(landing.rent)}。`,
          '確認',
          () => advanceToNextTurn()
        );
        if (cpuDecision) {
          scheduleCpuAction(`#action-modal [data-action="${cpuDecision}"]`);
        }
      } else {
        addLog(
          `${player.name} 欠 ${landing.ownerName} 過路費 ${UI.formatMoney(landing.rent)}，需籌措現金。`
        );
        renderAll();
        openDebtIfPending();
      }
      return;
    }

    if (landing.type === 'tax') {
      if (landing.ok) {
        UI.showToast(`繳交稅金 -${UI.formatMoney(landing.amount)}`, 'loss');
        addLog(`${player.name} 繳交${landing.name} ${UI.formatMoney(landing.amount)}。`);
        renderAll();
        UI.showInfoModal(
          landing.name,
          `已自動繳交稅金 ${UI.formatMoney(landing.amount)}。`,
          '確認',
          () => advanceToNextTurn()
        );
        if (cpuDecision) {
          scheduleCpuAction(`#action-modal [data-action="${cpuDecision}"]`);
        }
      } else {
        addLog(
          `${player.name} 欠${landing.name} ${UI.formatMoney(landing.amount)}，需籌措現金。`
        );
        renderAll();
        openDebtIfPending();
      }
      return;
    }

    if (landing.type === 'chance' || landing.type === 'fate') {
      const deckName = landing.type;
      const card = Engine.drawCard(state, deckName);
      const effectRes = Engine.applyCard(state, card);
      addLog(
        `${player.name} 抽中${deckName === 'fate' ? '命運' : '機會'}卡「${card.title}」：${card.text}`
      );
      renderAll();

      UI.showCardModal(deckName, card, () => {
        if (!effectRes.ok && effectRes.pendingDebt) {
          renderAll();
          openDebtIfPending();
          return;
        }
        if (effectRes.passedStart) {
          UI.showToast(
            `經過起點！領取 ${UI.formatMoney(State.CONFIG.startSalary)}`,
            'gain'
          );
          addLog(
            `${player.name} 領取經過起點獎金 ${UI.formatMoney(State.CONFIG.startSalary)}。`
          );
        }
        if (card.effect && card.effect.type === 'move_to') {
          renderAll();
          resolveCurrentLanding();
        } else {
          if (card.effect && card.effect.type === 'jail') {
            UI.showToast(`${player.name} 被送往留置所！`, 'loss');
          }
          advanceToNextTurn();
        }
      });
      if (cpuDecision) {
        scheduleCpuAction(`#action-modal [data-action="${cpuDecision}"]`);
      }
      return;
    }

    if (landing.type === 'port') {
      const portNode = BOARD.NODES[landing.nodeId];
      UI.showPortModal(
        state,
        portNode,
        landing.destinations || [],
        (destId) => {
          const res = Engine.travelToIsland(state, destId);
          if (res.ok) {
            const destName = BOARD.NODES[destId] ? BOARD.NODES[destId].name : destId;
            addLog(`${player.name} 從${landing.name}搭船前往${destName}，下回合停留轉動轉盤！`);
            UI.showToast(`已抵達${destName}！下回合轉動轉盤`);
          }
          advanceToNextTurn();
        },
        () => {
          addLog(`${player.name} 留在${landing.name}，未搭船。`);
          advanceToNextTurn();
        }
      );
      if (cpuDecision) {
        scheduleCpuAction(`#action-modal [data-action="${cpuDecision}"]`);
      }
      return;
    }

    if (landing.type === 'airport') {
      const airportNode = BOARD.NODES[landing.nodeId];
      const flyToNode = BOARD.NODES[landing.flyTo];
      UI.showAirportModal(
        state,
        airportNode,
        flyToNode,
        () => {
          const res = Engine.flyBetweenAirports(state);
          if (res.ok) {
            const destName = BOARD.NODES[res.targetId]
              ? BOARD.NODES[res.targetId].name
              : res.targetId;
            addLog(`${player.name} 從${landing.name}搭機直飛${destName}！`);
            UI.showToast(`✈️ 已飛抵${destName}！`);
          }
          advanceToNextTurn();
        },
        () => {
          addLog(`${player.name} 留在${landing.name}。`);
          advanceToNextTurn();
        }
      );
      if (cpuDecision) {
        scheduleCpuAction(`#action-modal [data-action="${cpuDecision}"]`);
      }
      return;
    }

    if (landing.type === 'island') {
      player.islandStay = landing.nodeId;
      addLog(`${player.name} 抵達${landing.name}，下回合停留並轉動幸運轉盤！`);
      UI.showToast(`已抵達${landing.name}！下回合轉動轉盤`);
      advanceToNextTurn();
      return;
    }

    if (landing.type === 'rest') {
      UI.showToast(`在${landing.name}悠閒休息！`);
      advanceToNextTurn();
      return;
    }

    if (landing.type === 'jail') {
      if (landing.justVisiting) {
        UI.showToast('只是探監參觀，平安無事。');
      }
      advanceToNextTurn();
      return;
    }

    // start or fallback
    advanceToNextTurn();
  }

  function handleSaveGame() {
    const { State, UI } = getNS();
    if (!State || !UI || !canSaveNow()) return;

    const res = State.saveToSlot(state);
    if (res.ok) {
      UI.showToast(`💾 已存入第 ${res.slotIndex + 1} 格！`, 'gain');
      syncTopBar();
      return;
    }

    if (res.reason === 'FULL') {
      UI.showSaveSlotsModal(res.slots, {
        mode: 'overwrite',
        onOverwriteSlot: (idx) => {
          const saved = State.saveToSlot(state, { slotIndex: idx });
          UI.closeModal();
          if (saved.ok) {
            UI.showToast(`💾 已清掉舊檔並存入第 ${idx + 1} 格！`, 'gain');
          }
          syncTopBar();
        },
        onClearSlot: (idx) => {
          const cleared = State.clearSaveSlot(idx);
          UI.showToast(`已清除第 ${idx + 1} 格存檔`);
          return cleared.slots;
        },
        onCancel: syncTopBar,
      });
      syncTopBar();
    }
  }

  function handleOpenLoadModal() {
    const { State, UI } = getNS();
    if (!State || !UI || !canLoadNow()) return;

    const slots = State.listSaveSlots();
    UI.showSaveSlotsModal(slots, {
      mode: 'load',
      onLoadSlot: (idx) => {
        const loaded = State.loadFromSlot(idx);
        if (!loaded.ok) {
          UI.showToast('此格尚無存檔', 'loss');
          return;
        }
        clearTimers();
        pendingJunctionOptions = null;
        state = loaded.state;
        UI.closeModal();
        UI.hideOrderModal();
        UI.showGameApp();
        renderAll();

        const active = getActivePlayer();
        if (active) {
          UI.showToast(
            `📂 已讀取第 ${idx + 1} 格存檔！輪到 ${active.name} 擲骰子！`,
            'gain'
          );
        }
        maybeScheduleCpuTurnStart();
      },
      onClearSlot: (idx) => {
        const cleared = State.clearSaveSlot(idx);
        UI.showToast(`已清除第 ${idx + 1} 格存檔`);
        return cleared.slots;
      },
      onCancel: syncTopBar,
    });
    syncTopBar();
  }

  function openTurnOrderScreen() {
    const { Engine, UI } = getNS();
    if (!Engine || !UI) return;

    clearOrderTimers();
    const humanConfigs = UI.readSetupConfigs();
    const participants = UI.buildSetupParticipants(selectedTotalCount, humanConfigs);
    let orderResult = null;

    UI.showOrderModal(participants, {
      onBack: () => {
        clearOrderTimers();
        orderResult = null;
        UI.showSetup();
      },
      onRollStart: () => {
        clearOrderTimers();
        orderResult = Engine.rollTurnOrder(participants);

        const diceEls = document.querySelectorAll('#order-modal .order-contender .die-face');
        for (let i = 0; i < diceEls.length; i++) {
          UI.updateDieFace(diceEls[i], Math.floor(Math.random() * 6) + 1, { rolling: true });
        }

        orderFlickerTimer = setInterval(() => {
          const curDice = document.querySelectorAll('#order-modal .order-contender .die-face');
          for (let i = 0; i < curDice.length; i++) {
            UI.updateDieFace(curDice[i], Math.floor(Math.random() * 6) + 1, { rolling: true });
          }
        }, FLICKER_MS);

        orderRollTimer = setTimeout(() => {
          clearOrderTimers();
          UI.revealOrderResults(orderResult);
        }, ORDER_ROLL_ANIM_MS);
      },
      onConfirmStart: () => {
        clearOrderTimers();
        if (!orderResult) return;
        startGame(orderResult.orderedConfigs);
      },
    });
  }

  function bindSetupEvents() {
    const { UI } = getNS();
    const totalGroup = document.getElementById('total-count-group');
    const humanGroup = document.getElementById('human-count-group');

    const syncTotalButtons = () => {
      if (!totalGroup) return;
      const btns = totalGroup.querySelectorAll('[data-total-count]');
      for (let i = 0; i < btns.length; i++) {
        const val = parseInt(btns[i].getAttribute('data-total-count'), 10);
        const isActive = val === selectedTotalCount;
        btns[i].classList.toggle('active', isActive);
        btns[i].setAttribute('aria-pressed', isActive ? 'true' : 'false');
      }
    };

    if (totalGroup) {
      totalGroup.addEventListener('click', (evt) => {
        const btn = evt.target.closest('[data-total-count]');
        if (!btn) return;
        selectedTotalCount = parseInt(btn.getAttribute('data-total-count'), 10);
        syncTotalButtons();
        selectedHumanCount = UI.renderHumanCountButtons(selectedTotalCount, selectedHumanCount);
        UI.renderSetupRows(selectedHumanCount);
      });
    }

    if (humanGroup) {
      humanGroup.addEventListener('click', (evt) => {
        const btn = evt.target.closest('[data-human-count]');
        if (!btn) return;
        const picked = parseInt(btn.getAttribute('data-human-count'), 10);
        selectedHumanCount = UI.renderHumanCountButtons(selectedTotalCount, picked);
        UI.renderSetupRows(selectedHumanCount);
      });
    }

    const startBtn = document.getElementById('start-game-btn');
    if (startBtn) {
      startBtn.addEventListener('click', openTurnOrderScreen);
    }

    const setupLoadBtn = document.getElementById('setup-load-btn');
    if (setupLoadBtn) {
      setupLoadBtn.addEventListener('click', handleOpenLoadModal);
    }

    const topSaveBtn = document.getElementById('top-save-btn');
    if (topSaveBtn) {
      topSaveBtn.addEventListener('click', handleSaveGame);
    }

    const topLoadBtn = document.getElementById('top-load-btn');
    if (topLoadBtn) {
      topLoadBtn.addEventListener('click', handleOpenLoadModal);
    }

    const topRestartBtn = document.getElementById('top-restart-btn');
    if (topRestartBtn) {
      topRestartBtn.addEventListener('click', handleRestart);
    }

    syncTotalButtons();
    selectedHumanCount = UI.renderHumanCountButtons(selectedTotalCount, selectedHumanCount);
    UI.renderSetupRows(selectedHumanCount);
    syncTopBar();
  }

  function bindCpuInputGuard() {
    document.addEventListener(
      'click',
      (evt) => {
        if (!evt.isTrusted || !isCpuActive()) return;
        const target = evt.target && evt.target.closest
          ? evt.target.closest('#turn-panel button, #action-modal button, #action-modal select')
          : null;
        if (!target) return;
        if (
          target.matches(
            '[data-action="restart"], [data-load-slot], [data-clear-slot], [data-overwrite-slot], [data-action="close-saves"]'
          )
        ) {
          return;
        }
        evt.preventDefault();
        evt.stopImmediatePropagation();
      },
      true
    );
  }

  document.addEventListener('DOMContentLoaded', () => {
    bindCpuInputGuard();
    bindSetupEvents();
  });
})();
