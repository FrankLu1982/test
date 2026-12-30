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

  const SAVE_STORAGE_KEY = 'taiwan_monopoly_saves_v1';
  const SAVE_SLOT_COUNT = 5;
  const MAX_SAVED_LOG_ENTRIES = 60;
  let memorySaveSlots = new Array(SAVE_SLOT_COUNT).fill(null);
  const unwritableStorages = typeof WeakSet === 'function' ? new WeakSet() : null;

  function pad2(n) {
    return String(n).padStart(2, '0');
  }

  function formatSaveTimestamp(dateOrMs) {
    const d = dateOrMs instanceof Date ? dateOrMs : new Date(dateOrMs || Date.now());
    if (Number.isNaN(d.getTime())) {
      return formatSaveTimestamp(new Date());
    }
    return `${d.getFullYear()}/${pad2(d.getMonth() + 1)}/${pad2(d.getDate())} ${pad2(d.getHours())}:${pad2(d.getMinutes())}`;
  }

  function isValidGameStateShape(state) {
    if (
      !state ||
      typeof state !== 'object' ||
      !Array.isArray(state.players) ||
      state.players.length < 2 ||
      state.players.length > 4
    ) {
      return false;
    }
    for (let i = 0; i < state.players.length; i++) {
      const p = state.players[i];
      if (
        !p ||
        typeof p !== 'object' ||
        typeof p.id !== 'string' ||
        typeof p.name !== 'string' ||
        typeof p.nodeId !== 'string' ||
        typeof p.cash !== 'number' ||
        !Number.isFinite(p.cash)
      ) {
        return false;
      }
    }
    if (
      typeof state.activePlayerIndex !== 'number' ||
      !Number.isInteger(state.activePlayerIndex) ||
      state.activePlayerIndex < 0 ||
      state.activePlayerIndex >= state.players.length
    ) {
      return false;
    }
    if (!state.properties || typeof state.properties !== 'object' || Array.isArray(state.properties)) {
      return false;
    }
    if (
      !state.decks ||
      typeof state.decks !== 'object' ||
      !state.decks.chance ||
      !Array.isArray(state.decks.chance.draw) ||
      !Array.isArray(state.decks.chance.discard) ||
      !state.decks.fate ||
      !Array.isArray(state.decks.fate.draw) ||
      !Array.isArray(state.decks.fate.discard)
    ) {
      return false;
    }
    return true;
  }

  function cloneGameState(state) {
    if (!isValidGameStateShape(state)) {
      throw new Error('Invalid game state: players, activePlayerIndex, properties, or decks invalid');
    }

    const cloned = JSON.parse(JSON.stringify(state));
    cloned.config = Object.assign({}, CONFIG, cloned.config || {});

    if (cloned.phase === 'ACTION') {
      cloned.phase = 'READY';
    }

    if (!cloned.properties || typeof cloned.properties !== 'object') {
      cloned.properties = {};
    }
    const nodeIds = Object.keys(BOARD.NODES);
    for (let i = 0; i < nodeIds.length; i++) {
      const node = BOARD.NODES[nodeIds[i]];
      if (node && node.type === 'property' && !cloned.properties[node.id]) {
        cloned.properties[node.id] = { ownerId: null, level: 0 };
      }
    }

    if (!cloned.roadblocks || typeof cloned.roadblocks !== 'object') {
      cloned.roadblocks = {};
    }

    if (Array.isArray(cloned.log)) {
      if (cloned.log.length > MAX_SAVED_LOG_ENTRIES) {
        cloned.log = cloned.log.slice(-MAX_SAVED_LOG_ENTRIES);
      }
    } else {
      cloned.log = [];
    }

    return cloned;
  }

  function buildSaveSummary(state) {
    const turnNumber = typeof state.turnNumber === 'number' ? state.turnNumber : 1;
    const activePlayer =
      Array.isArray(state.players) && state.players[state.activePlayerIndex]
        ? state.players[state.activePlayerIndex]
        : state.players && state.players[0];
    const activePlayerName = activePlayer ? activePlayer.name : '未知玩家';
    const activeNode = activePlayer && BOARD.NODES[activePlayer.nodeId];
    const activeLocationName = activeNode ? activeNode.name : '未知地點';
    const headline = `第 ${turnNumber} 回合 • 輪到：${activePlayerName}（${activeLocationName}）`;

    const propIds = Object.keys(state.properties || {});
    const players = (state.players || []).map((p) => {
      let ownedCount = 0;
      for (let i = 0; i < propIds.length; i++) {
        const prop = state.properties[propIds[i]];
        if (prop && prop.ownerId === p.id) {
          ownedCount += 1;
        }
      }
      const netWorth = calcPlayerNetWorth(state, p.id);
      return {
        id: p.id,
        name: p.name,
        color: p.color,
        token: p.token,
        isCpu: Boolean(p.isCpu),
        bankrupt: Boolean(p.bankrupt),
        cash: p.cash,
        ownedCount,
        netWorth,
      };
    });

    const playersLine = players
      .map((p) =>
        p.bankrupt
          ? `${p.name}（已破產）`
          : `${p.name} $${Number(p.netWorth || 0).toLocaleString('en-US')}(${p.ownedCount}地)`
      )
      .join(' • ');

    return {
      turnNumber,
      activePlayerName,
      activeLocationName,
      headline,
      playersLine,
      players,
    };
  }

  function resolveStorage(storage) {
    if (storage && typeof storage.getItem === 'function' && typeof storage.setItem === 'function') {
      return storage;
    }
    if (hasWindow) {
      try {
        if (
          window.localStorage &&
          typeof window.localStorage.getItem === 'function' &&
          typeof window.localStorage.setItem === 'function'
        ) {
          return window.localStorage;
        }
      } catch (_err) {
        return null;
      }
    }
    return null;
  }

  function isValidSlotRecord(entry) {
    return Boolean(
      entry &&
        typeof entry === 'object' &&
        typeof entry.slotIndex === 'number' &&
        typeof entry.savedAt === 'number' &&
        typeof entry.savedAtText === 'string' &&
        entry.summary &&
        typeof entry.summary === 'object' &&
        isValidGameStateShape(entry.state)
    );
  }

  function normalizeSlotsArray(raw) {
    const slots = new Array(SAVE_SLOT_COUNT).fill(null);
    if (!Array.isArray(raw)) return slots;
    for (let i = 0; i < SAVE_SLOT_COUNT; i++) {
      const entry = raw[i];
      if (isValidSlotRecord(entry)) {
        slots[i] = JSON.parse(JSON.stringify(entry));
        slots[i].slotIndex = i;
      }
    }
    return slots;
  }

  function readRawSlots(storage) {
    const target = resolveStorage(storage);
    if (!target || (unwritableStorages && unwritableStorages.has(target))) {
      return normalizeSlotsArray(memorySaveSlots);
    }
    let raw;
    try {
      raw = target.getItem(SAVE_STORAGE_KEY);
    } catch (_err) {
      return normalizeSlotsArray(memorySaveSlots);
    }
    if (!raw) {
      return new Array(SAVE_SLOT_COUNT).fill(null);
    }
    try {
      const parsed = JSON.parse(raw);
      return normalizeSlotsArray(parsed);
    } catch (_err) {
      return new Array(SAVE_SLOT_COUNT).fill(null);
    }
  }

  function writeRawSlots(slots, storage) {
    const normalized = normalizeSlotsArray(slots);
    const target = resolveStorage(storage);
    if (target && !(unwritableStorages && unwritableStorages.has(target))) {
      try {
        target.setItem(SAVE_STORAGE_KEY, JSON.stringify(normalized));
        return normalized;
      } catch (_err) {
        if (unwritableStorages) unwritableStorages.add(target);
      }
    }
    memorySaveSlots = normalized.map((entry) =>
      entry ? JSON.parse(JSON.stringify(entry)) : null
    );
    return normalized;
  }

  function listSaveSlots(storage) {
    return readRawSlots(storage);
  }

  function findFirstEmptySlot(slots) {
    if (!Array.isArray(slots)) return 0;
    for (let i = 0; i < SAVE_SLOT_COUNT; i++) {
      if (!slots[i]) return i;
    }
    return -1;
  }

  function saveToSlot(state, options) {
    const opts = options || {};
    const slots = readRawSlots(opts.storage);

    let normalizedState;
    try {
      normalizedState = cloneGameState(state);
    } catch (_err) {
      return { ok: false, reason: 'INVALID_STATE', slots };
    }

    let targetIndex;
    if (opts.slotIndex !== undefined && opts.slotIndex !== null) {
      if (
        typeof opts.slotIndex !== 'number' ||
        !Number.isInteger(opts.slotIndex) ||
        opts.slotIndex < 0 ||
        opts.slotIndex >= SAVE_SLOT_COUNT
      ) {
        return { ok: false, reason: 'INVALID_SLOT', slots };
      }
      targetIndex = opts.slotIndex;
    } else {
      targetIndex = findFirstEmptySlot(slots);
      if (targetIndex === -1) {
        return { ok: false, reason: 'FULL', slots };
      }
    }

    const nowDate = opts.now instanceof Date ? opts.now : new Date(opts.now || Date.now());
    const savedAt = nowDate.getTime();
    const record = {
      slotIndex: targetIndex,
      savedAt,
      savedAtText: formatSaveTimestamp(nowDate),
      summary: buildSaveSummary(normalizedState),
      state: normalizedState,
    };

    const nextSlots = slots.slice();
    nextSlots[targetIndex] = record;
    const persisted = writeRawSlots(nextSlots, opts.storage);
    return {
      ok: true,
      slotIndex: targetIndex,
      record: persisted[targetIndex],
      slots: persisted,
    };
  }

  function loadFromSlot(slotIndex, storage) {
    if (
      typeof slotIndex !== 'number' ||
      !Number.isInteger(slotIndex) ||
      slotIndex < 0 ||
      slotIndex >= SAVE_SLOT_COUNT
    ) {
      return { ok: false, reason: 'INVALID_SLOT' };
    }
    const slots = readRawSlots(storage);
    const record = slots[slotIndex];
    if (!record) {
      return { ok: false, reason: 'EMPTY' };
    }
    return {
      ok: true,
      slotIndex,
      record,
      state: cloneGameState(record.state),
    };
  }

  function clearSaveSlot(slotIndex, storage) {
    const slots = readRawSlots(storage);
    if (
      typeof slotIndex !== 'number' ||
      !Number.isInteger(slotIndex) ||
      slotIndex < 0 ||
      slotIndex >= SAVE_SLOT_COUNT
    ) {
      return { ok: false, reason: 'INVALID_SLOT', slots };
    }
    const nextSlots = slots.slice();
    nextSlots[slotIndex] = null;
    const persisted = writeRawSlots(nextSlots, storage);
    return {
      ok: true,
      slotIndex,
      slots: persisted,
    };
  }

  const State = {
    CONFIG,
    SAVE_STORAGE_KEY,
    SAVE_SLOT_COUNT,
    createGameState,
    cloneGameState,
    formatSaveTimestamp,
    buildSaveSummary,
    listSaveSlots,
    findFirstEmptySlot,
    saveToSlot,
    loadFromSlot,
    clearSaveSlot,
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
