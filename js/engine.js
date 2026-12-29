(function (global) {
  'use strict';

  const hasWindow = typeof window !== 'undefined';
  const BOARD =
    (hasWindow && window.TaiwanMonopoly && window.TaiwanMonopoly.BOARD) ||
    (typeof require === 'function' ? require('../data/board.js') : null);
  const State =
    (hasWindow && window.TaiwanMonopoly && window.TaiwanMonopoly.State) ||
    (typeof require === 'function' ? require('./state.js') : null);

  if (!BOARD || !State) {
    throw new Error('BOARD and State must be loaded before js/engine.js');
  }

  const { CONFIG } = State;

  function getActivePlayer(state) {
    if (!state || !Array.isArray(state.players)) return null;
    return state.players[state.activePlayerIndex] || null;
  }

  function getPlayerById(state, playerId) {
    if (!state || !playerId) return null;
    return state.players.find((p) => p.id === playerId) || null;
  }

  function rollOneDie(rng) {
    const rand = typeof rng === 'function' ? rng : Math.random;
    return Math.floor(rand() * 6) + 1;
  }

  function rollDice(state, rng, chosenValue) {
    const player = getActivePlayer(state);
    if (!player) return null;

    let die1;
    let die2 = null;
    let total;
    let usedDouble = false;
    let usedChoose = false;

    if (
      typeof chosenValue === 'number' &&
      chosenValue >= 1 &&
      chosenValue <= 6 &&
      player.items &&
      player.items.chooseDice > 0
    ) {
      player.items.chooseDice -= 1;
      die1 = Math.floor(chosenValue);
      total = die1;
      usedChoose = true;
    } else if (player.doubleDiceTurns > 0) {
      die1 = rollOneDie(rng);
      die2 = rollOneDie(rng);
      total = die1 + die2;
      player.doubleDiceTurns -= 1;
      usedDouble = true;
    } else {
      die1 = rollOneDie(rng);
      total = die1;
    }

    state.lastDice = { die1, die2, total, usedDouble, usedChoose };
    state.turnStartNodeId = player.nodeId;
    state.stepsRemaining = total;
    state.phase = 'MOVING';

    return { die1, die2, total, usedDouble, usedChoose };
  }

  function payBailAndRoll(state, rng, chosenValue) {
    const player = getActivePlayer(state);
    if (!player || !player.inJail) {
      return { ok: false };
    }
    if (player.cash < CONFIG.bailCost) {
      return { ok: false };
    }

    player.cash -= CONFIG.bailCost;
    player.inJail = false;
    player.jailTurns = 0;

    const rolled = rollDice(state, rng, chosenValue);
    return { ok: true, ...rolled };
  }

  function skipTurnInJail(state) {
    const player = getActivePlayer(state);
    if (!player) return;

    player.inJail = false;
    player.jailTurns = 0;
    state.stepsRemaining = 0;
    state.lastDice = null;
    state.phase = 'ACTION';
  }

  function stepOnce(state, targetNodeId) {
    const player = getActivePlayer(state);
    if (!player) {
      return { status: 'arrived', passedStart: false, farePaid: 0, hitRoadblock: false, passToll: null };
    }

    if (state.stepsRemaining <= 0) {
      state.phase = 'ACTION';
      return { status: 'arrived', passedStart: false, farePaid: 0, hitRoadblock: false, passToll: null };
    }

    const options = State.getAvailableNextEdges(state, player.id);
    if (options.length === 0) {
      state.stepsRemaining = 0;
      state.phase = 'ACTION';
      return { status: 'arrived', passedStart: false, farePaid: 0, hitRoadblock: false, passToll: null };
    }

    let chosenEdge = null;
    if (targetNodeId) {
      chosenEdge = options.find((opt) => opt.to === targetNodeId) || null;
      if (!chosenEdge || !chosenEdge.affordable) {
        state.phase = 'WAITING_CHOICE';
        return {
          status: 'choose',
          passedStart: false,
          farePaid: 0,
          hitRoadblock: false,
          passToll: null,
          options,
        };
      }
    } else if (options.length > 1) {
      state.phase = 'WAITING_CHOICE';
      return {
        status: 'choose',
        passedStart: false,
        farePaid: 0,
        hitRoadblock: false,
        passToll: null,
        options,
      };
    } else {
      chosenEdge = options[0];
      if (!chosenEdge.affordable) {
        state.phase = 'WAITING_CHOICE';
        return {
          status: 'choose',
          passedStart: false,
          farePaid: 0,
          hitRoadblock: false,
          passToll: null,
          options,
        };
      }
    }

    const farePaid = chosenEdge.cost || 0;
    if (farePaid > 0) {
      player.cash -= farePaid;
    }

    player.prevNodeId = player.nodeId;
    player.nodeId = chosenEdge.to;
    state.stepsRemaining -= 1;

    let passedStart = false;
    if (chosenEdge.to === 'start') {
      player.cash += CONFIG.startSalary;
      passedStart = true;
    }

    // Roadblock stops any player entering this node
    if (state.roadblocks && state.roadblocks[chosenEdge.to]) {
      const blockedBy = state.roadblocks[chosenEdge.to];
      delete state.roadblocks[chosenEdge.to];
      state.stepsRemaining = 0;
      state.phase = 'ACTION';
      return {
        status: 'arrived',
        passedStart,
        farePaid,
        hitRoadblock: true,
        blockedBy,
        passToll: null,
      };
    }

    if (state.stepsRemaining === 0) {
      state.phase = 'ACTION';
      return { status: 'arrived', passedStart, farePaid, hitRoadblock: false, passToll: null };
    }

    // Nantou charges rent on pass-through (only when continuing past it; landing charges in resolveLanding)
    let passToll = null;
    if (chosenEdge.to === 'nantou') {
      const nantouProp = state.properties && state.properties.nantou;
      if (nantouProp && nantouProp.ownerId && nantouProp.ownerId !== player.id) {
        const rent = State.calcRent(state, 'nantou');
        const owner = getPlayerById(state, nantouProp.ownerId);
        const settlement = settleDebtOrBankrupt(state, rent, nantouProp.ownerId);
        passToll = {
          nodeId: 'nantou',
          name: BOARD.NODES.nantou ? BOARD.NODES.nantou.name : '南投縣',
          ownerId: nantouProp.ownerId,
          ownerName: owner ? owner.name : null,
          rent,
          ok: settlement.ok,
          pendingDebt: settlement.pendingDebt || null,
        };
        if (!settlement.ok) {
          return {
            status: 'debt',
            passedStart,
            farePaid,
            hitRoadblock: false,
            passToll,
          };
        }
      }
    }

    state.phase = 'MOVING';
    return { status: 'moved', passedStart, farePaid, hitRoadblock: false, passToll };
  }

  function travelToIsland(state, islandId) {
    const player = getActivePlayer(state);
    const islandNode = BOARD.NODES[islandId];
    if (!player || !islandNode || islandNode.type !== 'island') {
      return { ok: false };
    }
    player.prevNodeId = null;
    player.nodeId = islandId;
    player.islandStay = islandId;
    state.stepsRemaining = 0;
    state.phase = 'ACTION';
    return { ok: true, islandId };
  }

  function flyBetweenAirports(state) {
    const player = getActivePlayer(state);
    if (!player) return { ok: false };
    const node = BOARD.NODES[player.nodeId];
    if (!node || node.type !== 'airport' || !node.flyTo) {
      return { ok: false };
    }
    const targetId = node.flyTo;
    player.prevNodeId = null;
    player.nodeId = targetId;
    state.stepsRemaining = 0;
    state.phase = 'ACTION';
    return { ok: true, targetId };
  }

  function spinIslandWheel(state, islandId, rng) {
    const wheel = BOARD.ISLAND_WHEELS && BOARD.ISLAND_WHEELS[islandId];
    if (!wheel || !Array.isArray(wheel.segments) || wheel.segments.length === 0) {
      throw new Error(`Unknown island wheel: ${islandId}`);
    }
    const rand = typeof rng === 'function' ? rng : Math.random;
    const segmentIndex = Math.floor(rand() * wheel.segments.length);
    return {
      segmentIndex,
      segment: wheel.segments[segmentIndex],
    };
  }

  function applyWheelResult(state, islandId, segment) {
    const player = getActivePlayer(state);
    if (!player || !segment) return { ok: false };

    let ok = true;
    let pendingDebt = null;
    let sentToJail = false;
    let stayedOnIsland = false;

    if (segment.kind === 'cash') {
      if (segment.amount >= 0) {
        player.cash += segment.amount;
      } else {
        const settlement = settleDebtOrBankrupt(state, -segment.amount, null);
        ok = settlement.ok;
        pendingDebt = settlement.pendingDebt || null;
      }
    } else if (segment.kind === 'stay') {
      stayedOnIsland = true;
      player.prevNodeId = null;
      player.nodeId = islandId;
      player.islandStay = islandId;
    } else if (segment.kind === 'jail') {
      player.prevNodeId = null;
      player.nodeId = 'jail';
      player.inJail = true;
      player.jailTurns = 1;
      sentToJail = true;
    } else if (segment.kind === 'item') {
      if (!player.items) {
        player.items = { chooseDice: 0, roadblock: 0 };
      }
      if (segment.item === 'chooseDice') {
        player.items.chooseDice += 1;
      } else if (segment.item === 'roadblock') {
        player.items.roadblock += 1;
      }
    } else if (segment.kind === 'buff' && segment.buff === 'doubleDice') {
      const turns = typeof segment.turns === 'number' ? segment.turns : 5;
      player.doubleDiceTurns = (player.doubleDiceTurns || 0) + turns;
    }

    // Finish the stay and return to departure port unless staying another turn or detained
    let returnedTo = null;
    if (!stayedOnIsland) {
      player.islandStay = null;
      if (!sentToJail) {
        const islandNode = BOARD.NODES[islandId];
        if (islandNode && islandNode.returnTo) {
          player.prevNodeId = null;
          player.nodeId = islandNode.returnTo;
          returnedTo = islandNode.returnTo;
        }
      }
    }

    return {
      ok,
      pendingDebt,
      sentToJail,
      stayedOnIsland,
      returnedTo,
      desc: segment.desc || segment.label,
    };
  }

  function placeRoadblock(state, nodeId) {
    const player = getActivePlayer(state);
    const node = BOARD.NODES[nodeId];
    if (!player || !node || node.type === 'island') {
      return { ok: false };
    }
    if (!player.items || player.items.roadblock <= 0) {
      return { ok: false };
    }
    if (!state.roadblocks) {
      state.roadblocks = {};
    }
    if (state.roadblocks[nodeId]) {
      return { ok: false };
    }

    player.items.roadblock -= 1;
    state.roadblocks[nodeId] = player.id;
    return { ok: true, nodeId };
  }

  function settleDebtOrBankrupt(state, amount, creditorId, recipients) {
    const player = getActivePlayer(state);
    if (!player) return { ok: false };
    if (amount <= 0) return { ok: true };

    const validRecipients =
      Array.isArray(recipients) && recipients.length > 0
        ? recipients.filter((r) => r && r.playerId && r.amount > 0)
        : null;

    if (player.cash >= amount) {
      player.cash -= amount;
      if (validRecipients) {
        for (let i = 0; i < validRecipients.length; i++) {
          const rec = getPlayerById(state, validRecipients[i].playerId);
          if (rec && !rec.bankrupt) {
            rec.cash += validRecipients[i].amount;
          }
        }
      } else if (creditorId) {
        const creditor = getPlayerById(state, creditorId);
        if (creditor && !creditor.bankrupt) {
          creditor.cash += amount;
        }
      }
      if (state.pendingDebt && state.pendingDebt.playerId === player.id) {
        state.pendingDebt = null;
      }
      return { ok: true };
    }

    const pendingDebt = {
      playerId: player.id,
      amount,
      creditorId: creditorId || null,
      recipients: validRecipients || null,
    };
    state.pendingDebt = pendingDebt;
    state.phase = 'DEBT';
    return { ok: false, pendingDebt };
  }

  function resolveLanding(state) {
    const player = getActivePlayer(state);
    const node = BOARD.NODES[player.nodeId];

    if (node.type === 'start') {
      return { type: 'start', nodeId: node.id, name: node.name };
    }
    if (node.type === 'rest') {
      return { type: 'rest', nodeId: node.id, name: node.name };
    }
    if (node.type === 'port') {
      return {
        type: 'port',
        nodeId: node.id,
        name: node.name,
        destinations: (node.destinations || []).slice(),
      };
    }
    if (node.type === 'airport') {
      const target = BOARD.NODES[node.flyTo];
      return {
        type: 'airport',
        nodeId: node.id,
        name: node.name,
        flyTo: node.flyTo,
        flyToName: target ? target.name : node.flyTo,
      };
    }
    if (node.type === 'island') {
      return { type: 'island', nodeId: node.id, name: node.name };
    }
    if (node.type === 'jail') {
      return {
        type: 'jail',
        nodeId: node.id,
        name: node.name,
        justVisiting: !player.inJail,
      };
    }
    if (node.type === 'tax') {
      const amount =
        typeof node.taxAmount === 'number' ? node.taxAmount : CONFIG.taxAmount;
      const settlement = settleDebtOrBankrupt(state, amount, null);
      return {
        type: 'tax',
        nodeId: node.id,
        name: node.name,
        amount,
        ok: settlement.ok,
        pendingDebt: settlement.pendingDebt || null,
      };
    }
    if (node.type === 'chance' || node.type === 'fate') {
      return { type: node.type, nodeId: node.id, name: node.name };
    }

    // Property
    const prop = state.properties[node.id];
    if (!prop.ownerId) {
      return {
        type: 'unowned_property',
        nodeId: node.id,
        name: node.name,
        price: node.price,
        canAfford: player.cash >= node.price,
      };
    }
    if (prop.ownerId === player.id) {
      return {
        type: 'own_property',
        nodeId: node.id,
        name: node.name,
        level: prop.level,
        upgradeCost: node.upgradeCost,
        canUpgrade: prop.level < CONFIG.maxLevel && player.cash >= node.upgradeCost,
      };
    }

    const rent = State.calcRent(state, node.id);
    const owner = getPlayerById(state, prop.ownerId);
    const settlement = settleDebtOrBankrupt(state, rent, prop.ownerId);
    return {
      type: 'rent',
      nodeId: node.id,
      name: node.name,
      ownerId: prop.ownerId,
      ownerName: owner ? owner.name : null,
      rent,
      ok: settlement.ok,
      pendingDebt: settlement.pendingDebt || null,
    };
  }

  function buyProperty(state, nodeId) {
    const player = getActivePlayer(state);
    const node = BOARD.NODES[nodeId];
    const prop = state.properties[nodeId];

    if (!player || !node || node.type !== 'property' || !prop || prop.ownerId) {
      return { ok: false };
    }
    if (player.cash < node.price) {
      return { ok: false };
    }

    player.cash -= node.price;
    prop.ownerId = player.id;
    prop.level = 0;
    return { ok: true };
  }

  function upgradeProperty(state, nodeId) {
    const player = getActivePlayer(state);
    const node = BOARD.NODES[nodeId];
    const prop = state.properties[nodeId];

    if (
      !player ||
      !node ||
      node.type !== 'property' ||
      !prop ||
      prop.ownerId !== player.id
    ) {
      return { ok: false };
    }
    if (prop.level >= CONFIG.maxLevel) {
      return { ok: false };
    }
    if (player.cash < node.upgradeCost) {
      return { ok: false };
    }

    player.cash -= node.upgradeCost;
    prop.level += 1;
    return { ok: true, level: prop.level };
  }

  function drawCard(state, deckName, rng) {
    const deck = state.decks && state.decks[deckName];
    if (!deck) {
      throw new Error(`Unknown deck: ${deckName}`);
    }
    if (deck.draw.length === 0) {
      if (deck.discard.length === 0) {
        return null;
      }
      const rand = typeof rng === 'function' ? rng : Math.random;
      const reshuffled = deck.discard.slice();
      for (let i = reshuffled.length - 1; i > 0; i--) {
        const j = Math.floor(rand() * (i + 1));
        const tmp = reshuffled[i];
        reshuffled[i] = reshuffled[j];
        reshuffled[j] = tmp;
      }
      deck.draw = reshuffled;
      deck.discard = [];
    }

    const card = deck.draw.shift();
    deck.discard.push(card);
    return card;
  }

  function applyCard(state, card) {
    const player = getActivePlayer(state);
    if (!player || !card || !card.effect) {
      return { message: '' };
    }

    const { effect } = card;

    if (effect.type === 'cash') {
      if (effect.amount >= 0) {
        player.cash += effect.amount;
        return { message: card.text, ok: true };
      }
      const settlement = settleDebtOrBankrupt(state, -effect.amount, null);
      return {
        message: card.text,
        ok: settlement.ok,
        pendingDebt: settlement.pendingDebt || null,
      };
    }

    if (effect.type === 'all_players') {
      const others = state.players.filter((p) => p.id !== player.id && !p.bankrupt);
      if (effect.amount >= 0) {
        for (let i = 0; i < others.length; i++) {
          const transfer = Math.min(others[i].cash, effect.amount);
          others[i].cash -= transfer;
          player.cash += transfer;
        }
        return { message: card.text, ok: true };
      }
      const perPlayer = -effect.amount;
      const total = perPlayer * others.length;
      if (player.cash >= total) {
        player.cash -= total;
        for (let i = 0; i < others.length; i++) {
          others[i].cash += perPlayer;
        }
        return { message: card.text, ok: true };
      }
      const recipients = others.map((p) => ({ playerId: p.id, amount: perPlayer }));
      const settlement = settleDebtOrBankrupt(state, total, null, recipients);
      return {
        message: card.text,
        ok: settlement.ok,
        pendingDebt: settlement.pendingDebt || null,
      };
    }

    if (effect.type === 'per_property') {
      const ownedCount = Object.keys(state.properties).filter(
        (id) => state.properties[id].ownerId === player.id
      ).length;
      const total = ownedCount * effect.amount;
      if (total >= 0) {
        player.cash += total;
        return { message: card.text, ok: true };
      }
      const settlement = settleDebtOrBankrupt(state, -total, null);
      return {
        message: card.text,
        ok: settlement.ok,
        pendingDebt: settlement.pendingDebt || null,
      };
    }

    if (effect.type === 'move_to') {
      const targetId = effect.targetId;
      let passedStart = false;
      if (effect.passStartBonus === true) {
        player.cash += CONFIG.startSalary;
        passedStart = true;
      }
      player.prevNodeId = null;
      player.nodeId = targetId;
      const targetNode = BOARD.NODES[targetId];
      if (targetNode && targetNode.type === 'island') {
        player.islandStay = targetId;
      }
      state.stepsRemaining = 0;
      return {
        message: card.text,
        movedTo: targetId,
        passedStart,
        ok: true,
      };
    }

    if (effect.type === 'jail') {
      player.prevNodeId = null;
      player.nodeId = 'jail';
      player.inJail = true;
      player.jailTurns = 1;
      player.islandStay = null;
      state.stepsRemaining = 0;
      return { message: card.text, movedTo: 'jail', ok: true };
    }

    return { message: card.text || '', ok: true };
  }

  function sellProperty(state, nodeId) {
    const player = getActivePlayer(state);
    const node = BOARD.NODES[nodeId];
    const prop = state.properties[nodeId];

    if (
      !player ||
      !node ||
      node.type !== 'property' ||
      !prop ||
      prop.ownerId !== player.id
    ) {
      return { ok: false, refunded: 0 };
    }

    const refunded = State.calcSellValue(nodeId, prop.level);
    player.cash += refunded;
    prop.ownerId = null;
    prop.level = 0;
    return { ok: true, refunded };
  }

  function declareBankruptcy(state, creditorId) {
    const player = getActivePlayer(state);
    if (!player || player.bankrupt) {
      return { winnerId: state.winnerId || null };
    }

    const remainingCash = Math.max(0, player.cash);
    const creditor = creditorId ? getPlayerById(state, creditorId) : null;
    const validCreditor =
      creditor && !creditor.bankrupt && creditor.id !== player.id
        ? creditor
        : null;
    const multiRecipients =
      !validCreditor &&
      state.pendingDebt &&
      state.pendingDebt.playerId === player.id &&
      Array.isArray(state.pendingDebt.recipients)
        ? state.pendingDebt.recipients
            .map((r) => getPlayerById(state, r.playerId))
            .filter((p) => p && !p.bankrupt && p.id !== player.id)
        : [];

    const propIds = Object.keys(state.properties);
    for (let i = 0; i < propIds.length; i++) {
      const prop = state.properties[propIds[i]];
      if (prop.ownerId === player.id) {
        if (validCreditor) {
          prop.ownerId = validCreditor.id;
        } else {
          prop.ownerId = null;
          prop.level = 0;
        }
      }
    }

    if (validCreditor) {
      validCreditor.cash += remainingCash;
    } else if (multiRecipients.length > 0 && remainingCash > 0) {
      const share = Math.floor(remainingCash / multiRecipients.length);
      let remainder = remainingCash % multiRecipients.length;
      for (let i = 0; i < multiRecipients.length; i++) {
        multiRecipients[i].cash += share + (remainder > 0 ? 1 : 0);
        if (remainder > 0) remainder -= 1;
      }
    }

    player.cash = 0;
    player.bankrupt = true;
    player.inJail = false;
    player.jailTurns = 0;
    player.islandStay = null;
    state.pendingDebt = null;

    const activePlayers = state.players.filter((p) => !p.bankrupt);
    if (activePlayers.length === 1) {
      state.winnerId = activePlayers[0].id;
      state.phase = 'GAME_OVER';
      return { winnerId: state.winnerId };
    }

    return { winnerId: null };
  }

  function nextTurn(state) {
    if (state.phase === 'GAME_OVER') {
      return { activePlayerId: state.winnerId };
    }

    const count = state.players.length;
    let nextIndex = state.activePlayerIndex;
    for (let i = 0; i < count; i++) {
      nextIndex = (nextIndex + 1) % count;
      if (!state.players[nextIndex].bankrupt) {
        break;
      }
    }

    if (nextIndex <= state.activePlayerIndex) {
      state.turnNumber += 1;
    }

    state.activePlayerIndex = nextIndex;
    state.activePlayerId = state.players[nextIndex].id;
    state.stepsRemaining = 0;
    state.lastDice = null;
    state.turnStartNodeId = null;
    state.pendingDebt = null;
    state.phase = 'READY';

    return { activePlayerId: state.activePlayerId };
  }

  function rollTurnOrder(participants, rng) {
    if (!Array.isArray(participants) || participants.length === 0) {
      return { entries: [], orderedConfigs: [] };
    }
    if (participants.length > 6) {
      throw new Error('rollTurnOrder supports at most 6 participants');
    }

    const rand = typeof rng === 'function' ? rng : Math.random;
    const pool = [1, 2, 3, 4, 5, 6];
    for (let i = pool.length - 1; i > 0; i--) {
      const j = Math.floor(rand() * (i + 1));
      const tmp = pool[i];
      pool[i] = pool[j];
      pool[j] = tmp;
    }

    const entries = participants.map((cfg, idx) => ({
      ...cfg,
      orderRoll: pool[idx],
      rank: 0,
    }));

    const sortedIndices = entries
      .map((_, idx) => idx)
      .sort((a, b) => entries[b].orderRoll - entries[a].orderRoll);

    const orderedConfigs = sortedIndices.map((entryIdx, rankIdx) => {
      const rank = rankIdx + 1;
      entries[entryIdx].rank = rank;
      return {
        ...entries[entryIdx],
        id: `p${rank}`,
      };
    });

    return { entries, orderedConfigs };
  }

  function chooseCpuTurnStartAction(state) {
    const player = getActivePlayer(state);
    if (!player) return 'roll';
    if (player.islandStay) return 'spin-wheel';
    if (player.inJail) return 'skip-jail';
    return 'roll';
  }

  function chooseCpuEdge(state, options) {
    if (!Array.isArray(options) || options.length === 0) return null;
    const affordable = options.filter((opt) => opt && opt.affordable);
    if (affordable.length === 0) return null;
    const mainEdge = affordable.find((opt) => opt.kind === 'main');
    return mainEdge ? mainEdge.to : affordable[0].to;
  }

  function chooseCpuLandingDecision(state, landing) {
    if (!landing || !landing.type) return null;
    if (landing.type === 'unowned_property') {
      return landing.canAfford ? 'buy' : 'skip';
    }
    if (landing.type === 'own_property') {
      if (landing.level >= CONFIG.maxLevel) return 'ok';
      return landing.canUpgrade ? 'upgrade' : 'skip';
    }
    if (landing.type === 'port' || landing.type === 'airport') {
      return 'stay';
    }
    if (landing.type === 'rent' || landing.type === 'tax') {
      return landing.ok === false ? null : 'ok';
    }
    if (landing.type === 'chance' || landing.type === 'fate') {
      return 'confirm';
    }
    return null;
  }

  function chooseCpuDebtAction(state) {
    const player = getActivePlayer(state);
    if (!player || !state || !state.properties) {
      return { action: 'bankrupt', nodeId: null };
    }

    const ownedIds = Object.keys(state.properties).filter(
      (id) => state.properties[id].ownerId === player.id
    );
    if (ownedIds.length === 0) {
      return { action: 'bankrupt', nodeId: null };
    }

    let cheapestId = ownedIds[0];
    let cheapestVal = State.calcSellValue(cheapestId, state.properties[cheapestId].level);
    for (let i = 1; i < ownedIds.length; i++) {
      const id = ownedIds[i];
      const val = State.calcSellValue(id, state.properties[id].level);
      if (val < cheapestVal) {
        cheapestVal = val;
        cheapestId = id;
      }
    }

    return { action: 'sell', nodeId: cheapestId };
  }

  const Engine = {
    rollTurnOrder,
    chooseCpuTurnStartAction,
    chooseCpuEdge,
    chooseCpuLandingDecision,
    chooseCpuDebtAction,
    rollDice,
    payBailAndRoll,
    skipTurnInJail,
    stepOnce,
    travelToIsland,
    flyBetweenAirports,
    spinIslandWheel,
    applyWheelResult,
    placeRoadblock,
    resolveLanding,
    buyProperty,
    upgradeProperty,
    drawCard,
    applyCard,
    settleDebtOrBankrupt,
    sellProperty,
    declareBankruptcy,
    nextTurn,
  };

  if (hasWindow) {
    window.TaiwanMonopoly = window.TaiwanMonopoly || {};
    window.TaiwanMonopoly.Engine = Engine;
  }
  if (typeof module !== 'undefined' && module.exports) {
    module.exports = Engine;
  }
})(typeof window !== 'undefined' ? window : globalThis);
