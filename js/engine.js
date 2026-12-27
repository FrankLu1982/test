(function (global) {
  'use strict';

  const hasWindow = typeof window !== 'undefined';
  const BOARD =
    (hasWindow && window.TaiwanMonopoly && window.TaiwanMonopoly.BOARD) ||
    (typeof require === 'function' ? require('../data/board.js') : null);
  const CARDS =
    (hasWindow && window.TaiwanMonopoly && window.TaiwanMonopoly.CARDS) ||
    (typeof require === 'function' ? require('../data/cards.js') : null);
  const State =
    (hasWindow && window.TaiwanMonopoly && window.TaiwanMonopoly.State) ||
    (typeof require === 'function' ? require('./state.js') : null);

  if (!BOARD || !CARDS || !State) {
    throw new Error('BOARD, CARDS, and State must be loaded before js/engine.js');
  }

  const { CONFIG } = State;

  function getActivePlayer(state) {
    return state.players[state.activePlayerIndex];
  }

  function getPlayerById(state, playerId) {
    return state.players.find((p) => p.id === playerId) || null;
  }

  function shuffleInPlace(arr, rng) {
    const rand = typeof rng === 'function' ? rng : Math.random;
    for (let i = arr.length - 1; i > 0; i--) {
      const j = Math.floor(rand() * (i + 1));
      const tmp = arr[i];
      arr[i] = arr[j];
      arr[j] = tmp;
    }
    return arr;
  }

  function rollDice(state, rng) {
    const rand = typeof rng === 'function' ? rng : Math.random;
    const die1 = Math.floor(rand() * 6) + 1;
    const die2 = Math.floor(rand() * 6) + 1;
    const total = die1 + die2;

    state.lastDice = { die1, die2, total };
    state.stepsRemaining = total;
    state.phase = 'MOVING';

    // Doubles do NOT grant an extra turn (1 roll per turn).
    return { die1, die2, total };
  }

  function payBailAndRoll(state, rng) {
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

    const rolled = rollDice(state, rng);
    return {
      ok: true,
      die1: rolled.die1,
      die2: rolled.die2,
      total: rolled.total,
    };
  }

  function skipTurnInJail(state) {
    const player = getActivePlayer(state);
    if (!player || !player.inJail) return;

    player.jailTurns = Math.max(0, (player.jailTurns || 1) - 1);
    if (player.jailTurns === 0) {
      player.inJail = false;
    }
    state.stepsRemaining = 0;
    state.phase = 'ACTION';
  }

  function stepOnce(state, targetNodeId) {
    const player = getActivePlayer(state);
    if (!player || state.stepsRemaining <= 0) {
      state.phase = 'ACTION';
      return { status: 'arrived', passedStart: false, farePaid: 0 };
    }

    const options = State.getAvailableNextEdges(state, player.id);
    if (options.length === 0) {
      state.stepsRemaining = 0;
      state.phase = 'ACTION';
      return { status: 'arrived', passedStart: false, farePaid: 0 };
    }

    let chosen = null;
    if (targetNodeId) {
      chosen = options.find((edge) => edge.to === targetNodeId) || null;
      if (!chosen || !chosen.affordable) {
        state.phase = 'WAITING_CHOICE';
        return { status: 'choose', passedStart: false, farePaid: 0, options };
      }
    } else if (options.length > 1) {
      state.phase = 'WAITING_CHOICE';
      return { status: 'choose', passedStart: false, farePaid: 0, options };
    } else {
      chosen = options[0];
      if (!chosen.affordable) {
        state.phase = 'WAITING_CHOICE';
        return { status: 'choose', passedStart: false, farePaid: 0, options };
      }
    }

    let farePaid = 0;
    if (chosen.cost > 0) {
      player.cash -= chosen.cost;
      farePaid = chosen.cost;
    }

    player.prevNodeId = player.nodeId;
    player.nodeId = chosen.to;
    state.stepsRemaining -= 1;

    let passedStart = false;
    if (chosen.to === 'start') {
      player.cash += CONFIG.startSalary;
      passedStart = true;
    }

    if (state.stepsRemaining === 0) {
      state.phase = 'ACTION';
      return { status: 'arrived', passedStart, farePaid };
    }

    state.phase = 'MOVING';
    return { status: 'moved', passedStart, farePaid };
  }

  function settleDebtOrBankrupt(state, amount, creditorId, recipients) {
    const player = getActivePlayer(state);
    if (!player) return { ok: false };
    if (amount <= 0) return { ok: true };

    const validRecipients = Array.isArray(recipients) && recipients.length > 0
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
      // Salary is already granted once when entering 'start' in stepOnce or applyCard.
      return { type: 'start', nodeId: node.id, name: node.name };
    }
    if (node.type === 'rest') {
      return { type: 'rest', nodeId: node.id, name: node.name };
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
        throw new Error(`Deck is empty: ${deckName}`);
      }
      deck.draw = shuffleInPlace(deck.discard.slice(), rng);
      deck.discard = [];
    }
    const card = deck.draw.shift();
    deck.discard.push(card);
    return card;
  }

  function applyCard(state, card) {
    const player = getActivePlayer(state);
    const effect = card.effect || {};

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
      state.stepsRemaining = 0;
      return {
        message: card.text,
        movedTo: targetId,
        passedStart,
        ok: true,
      };
    }

    if (effect.type === 'jail') {
      player.prevNodeId = player.nodeId;
      player.nodeId = 'jail';
      player.inJail = true;
      player.jailTurns = 1;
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
    state.pendingDebt = null;
    state.phase = 'READY';

    return { activePlayerId: state.activePlayerId };
  }

  const Engine = {
    rollDice,
    payBailAndRoll,
    skipTurnInJail,
    stepOnce,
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
