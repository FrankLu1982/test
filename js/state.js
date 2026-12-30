(function (global) {
  'use strict';

  const hasWindow = typeof window !== 'undefined';
  const BOARD =
    (hasWindow && window.TaiwanMonopoly && window.TaiwanMonopoly.BOARD) ||
    (typeof require === 'function' ? require('../data/board.js') : null);
  const CARDS =
    (hasWindow && window.TaiwanMonopoly && window.TaiwanMonopoly.CARDS) ||
    (typeof require === 'function' ? require('../data/cards.js') : null);

  if (!BOARD || !CARDS) {
    throw new Error('BOARD and CARDS data must be loaded before js/state.js');
  }

  const CONFIG = {
    startCash: 15000,
    startSalary: 2000,
    taxAmount: 1000,
    bailCost: 500,
    monopolyMultiplier: 1.5,
    sellRatio: 0.7,
    maxLevel: 3,
  };

  function shuffleArray(items, rng) {
    const arr = items.slice();
    const rand = typeof rng === 'function' ? rng : Math.random;
    for (let i = arr.length - 1; i > 0; i--) {
      const j = Math.floor(rand() * (i + 1));
      const tmp = arr[i];
      arr[i] = arr[j];
      arr[j] = tmp;
    }
    return arr;
  }

  function createGameState(playerConfigs, options) {
    if (
      !Array.isArray(playerConfigs) ||
      playerConfigs.length < 2 ||
      playerConfigs.length > 4
    ) {
      throw new Error('playerConfigs must be an array of 2 to 4 players');
    }

    const opts = options || {};
    const startCash =
      typeof opts.startCash === 'number' ? opts.startCash : CONFIG.startCash;
    const shouldShuffle = opts.shuffleDecks !== false;
    const rng = opts.rng;

    const players = playerConfigs.map((cfg, index) => ({
      id: cfg.id || `p${index + 1}`,
      name: cfg.name || `玩家${index + 1}`,
      color: cfg.color || '#e05a47',
      token: cfg.token || `token_${index + 1}`,
      isCpu: Boolean(cfg.isCpu),
      cash: startCash,
      nodeId: 'start',
      prevNodeId: null,
      inJail: false,
      jailTurns: 0,
      islandStay: null,
      doubleDiceTurns: 0,
      items: {
        chooseDice: 0,
        roadblock: 0,
      },
      bankrupt: false,
    }));

    const properties = {};
    const nodeIds = Object.keys(BOARD.NODES);
    for (let i = 0; i < nodeIds.length; i++) {
      const node = BOARD.NODES[nodeIds[i]];
      if (node.type === 'property') {
        properties[node.id] = { ownerId: null, level: 0 };
      }
    }

    const chanceCards = shouldShuffle
      ? shuffleArray(CARDS.chance, rng)
      : CARDS.chance.slice();
    const fateCards = shouldShuffle
      ? shuffleArray(CARDS.fate, rng)
      : CARDS.fate.slice();

    return {
      config: { ...CONFIG },
      phase: 'READY',
      turnNumber: 1,
      activePlayerIndex: 0,
      activePlayerId: players[0].id,
      stepsRemaining: 0,
      lastDice: null,
      turnStartNodeId: null,
      pendingDebt: null,
      winnerId: null,
      players,
      properties,
      roadblocks: {},
      decks: {
        chance: { draw: chanceCards, discard: [] },
        fate: { draw: fateCards, discard: [] },
      },
      log: [],
    };
  }

  function hasRegionMonopoly(state, playerId, regionId) {
    if (!state || !playerId || !regionId) return false;
    const region = BOARD.REGIONS[regionId];
    if (!region || !Array.isArray(region.counties) || region.counties.length === 0) {
      return false;
    }
    for (let i = 0; i < region.counties.length; i++) {
      const prop = state.properties[region.counties[i]];
      if (!prop || prop.ownerId !== playerId) {
        return false;
      }
    }
    return true;
  }

  function calcRent(state, nodeId) {
    const node = BOARD.NODES[nodeId];
    const prop = state && state.properties ? state.properties[nodeId] : null;
    if (!node || node.type !== 'property' || !prop || !prop.ownerId) {
      return 0;
    }
    const level = Math.max(0, Math.min(CONFIG.maxLevel, prop.level || 0));
    const baseRent = node.rents[level];
    if (hasRegionMonopoly(state, prop.ownerId, node.region)) {
      return Math.round(baseRent * CONFIG.monopolyMultiplier);
    }
    return baseRent;
  }

  function calcPropertyInvested(nodeId, level) {
    const node = BOARD.NODES[nodeId];
    if (!node || node.type !== 'property') {
      return 0;
    }
    const lvl = Math.max(0, Math.min(CONFIG.maxLevel, level || 0));
    return node.price + lvl * node.upgradeCost;
  }

  function calcSellValue(nodeId, level) {
    return Math.round(calcPropertyInvested(nodeId, level) * CONFIG.sellRatio);
  }

  function calcPlayerNetWorth(state, playerId) {
    if (!state || !playerId) return 0;
    const player = state.players.find((p) => p.id === playerId);
    if (!player || player.bankrupt) return 0;
    let total = player.cash;
    const propIds = Object.keys(state.properties);
    for (let i = 0; i < propIds.length; i++) {
      const nodeId = propIds[i];
      const prop = state.properties[nodeId];
      if (prop.ownerId === playerId) {
        total += calcPropertyInvested(nodeId, prop.level);
      }
    }
    return total;
  }

  function getAvailableNextEdges(state, playerId) {
    if (!state || !playerId) return [];
    const player = state.players.find((p) => p.id === playerId);
    if (!player) return [];
    const allEdges = BOARD.EDGES[player.nodeId] || [];
    if (allEdges.length === 0) return [];

    // Single-exit islands (e.g., kinmen, lienchiang) must allow returning to prevNodeId
    let candidates = allEdges;
    if (allEdges.length > 1 && player.prevNodeId) {
      const filtered = allEdges.filter((edge) => edge.to !== player.prevNodeId);
      if (filtered.length > 0) {
        candidates = filtered;
      }
    }

    // Zhongheng branch can only be entered when starting the turn stopped at taichung or hualien
    if (player.nodeId === 'taichung' || player.nodeId === 'hualien') {
      const canEnterBranch = Boolean(
        state.lastDice &&
          state.stepsRemaining === state.lastDice.total &&
          state.turnStartNodeId === player.nodeId
      );
      if (!canEnterBranch) {
        const nonBranch = candidates.filter((edge) => edge.kind !== 'branch');
        if (nonBranch.length > 0) {
          candidates = nonBranch;
        }
      }
    }

    return candidates.map((edge) => ({
      to: edge.to,
      cost: edge.cost,
      label: edge.label,
      kind: edge.kind,
      affordable: player.cash >= edge.cost,
    }));
  }

  const State = {
    CONFIG,
    createGameState,
    hasRegionMonopoly,
    calcRent,
    calcPropertyInvested,
    calcSellValue,
    calcPlayerNetWorth,
    getAvailableNextEdges,
  };

  if (hasWindow) {
    window.TaiwanMonopoly = window.TaiwanMonopoly || {};
    window.TaiwanMonopoly.State = State;
  }
  if (typeof module !== 'undefined' && module.exports) {
    module.exports = State;
  }
})(typeof window !== 'undefined' ? window : globalThis);
