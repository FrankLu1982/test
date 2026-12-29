(function (global) {
  'use strict';

  const LEVEL_LABELS = ['空地', '旅舍', '民宿', '飯店', '地標'];

  // 6 mainland regions (19 purchasable counties/cities).
  // Offshore islands (penghu, kinmen, lienchiang) are wheel-game zones with no purchasable land.
  const REGIONS = {
    north: {
      id: 'north',
      name: '北北基',
      color: '#e05a47',
      counties: ['taipei', 'new_taipei', 'keelung'],
    },
    taozhumiao: {
      id: 'taozhumiao',
      name: '桃竹苗',
      color: '#e59a3d',
      counties: ['taoyuan', 'hsinchu_county', 'hsinchu_city', 'miaoli'],
    },
    central: {
      id: 'central',
      name: '中彰投雲',
      color: '#d8b638',
      counties: ['taichung', 'changhua', 'nantou', 'yunlin'],
    },
    chianan: {
      id: 'chianan',
      name: '嘉南',
      color: '#5ca35f',
      counties: ['chiayi_county', 'chiayi_city', 'tainan'],
    },
    kaoping: {
      id: 'kaoping',
      name: '高屏',
      color: '#3f8fb8',
      counties: ['kaohsiung', 'pingtung'],
    },
    east: {
      id: 'east',
      name: '宜花東',
      color: '#6c78c9',
      counties: ['yilan', 'hualien', 'taitung'],
    },
  };

  // 32 main-ring nodes (clockwise from start)
  const MAIN_RING = [
    'start',
    'keelung',
    'keelung_port',
    'chance_1',
    'yilan',
    'hualien',
    'fate_1',
    'taitung',
    'chance_2',
    'pingtung',
    'rest',
    'kaohsiung',
    'kaohsiung_airport',
    'tainan',
    'fate_2',
    'chiayi_port',
    'chiayi_county',
    'chiayi_city',
    'yunlin',
    'tax_1',
    'changhua',
    'taichung',
    'chance_3',
    'miaoli',
    'hsinchu_city',
    'hsinchu_county',
    'fate_3',
    'taoyuan',
    'jail',
    'new_taipei',
    'taipei',
    'taipei_airport',
  ];

  const NODES = {
    // Special nodes (14)
    start: { id: 'start', name: '起點', type: 'start' },
    keelung_port: {
      id: 'keelung_port',
      name: '基隆港',
      type: 'port',
      destinations: ['kinmen', 'lienchiang'],
    },
    chance_1: { id: 'chance_1', name: '機會', type: 'chance' },
    fate_1: { id: 'fate_1', name: '命運', type: 'fate' },
    chance_2: { id: 'chance_2', name: '機會', type: 'chance' },
    rest: { id: 'rest', name: '墾丁休憩站', type: 'rest' },
    kaohsiung_airport: {
      id: 'kaohsiung_airport',
      name: '高雄機場',
      type: 'airport',
      flyTo: 'taipei_airport',
    },
    fate_2: { id: 'fate_2', name: '命運', type: 'fate' },
    chiayi_port: {
      id: 'chiayi_port',
      name: '嘉義港',
      type: 'port',
      destinations: ['penghu'],
    },
    tax_1: { id: 'tax_1', name: '綜合所得稅', type: 'tax', taxAmount: 1000 },
    chance_3: { id: 'chance_3', name: '機會', type: 'chance' },
    fate_3: { id: 'fate_3', name: '命運', type: 'fate' },
    jail: { id: 'jail', name: '留置所', type: 'jail' },
    taipei_airport: {
      id: 'taipei_airport',
      name: '台北機場',
      type: 'airport',
      flyTo: 'kaohsiung_airport',
    },

    // 北北基 (3)
    taipei: {
      id: 'taipei',
      name: '台北市',
      type: 'property',
      region: 'north',
      price: 3600,
      upgradeCost: 1800,
      rents: [450, 1100, 2100, 3400, 5000],
    },
    new_taipei: {
      id: 'new_taipei',
      name: '新北市',
      type: 'property',
      region: 'north',
      price: 3000,
      upgradeCost: 1500,
      rents: [360, 900, 1700, 2700, 4000],
    },
    keelung: {
      id: 'keelung',
      name: '基隆市',
      type: 'property',
      region: 'north',
      price: 1800,
      upgradeCost: 900,
      rents: [200, 520, 1000, 1650, 2500],
    },

    // 桃竹苗 (4)
    taoyuan: {
      id: 'taoyuan',
      name: '桃園市',
      type: 'property',
      region: 'taozhumiao',
      price: 2600,
      upgradeCost: 1300,
      rents: [300, 760, 1450, 2300, 3400],
    },
    hsinchu_county: {
      id: 'hsinchu_county',
      name: '新竹縣',
      type: 'property',
      region: 'taozhumiao',
      price: 2000,
      upgradeCost: 1000,
      rents: [220, 580, 1100, 1800, 2700],
    },
    hsinchu_city: {
      id: 'hsinchu_city',
      name: '新竹市',
      type: 'property',
      region: 'taozhumiao',
      price: 2400,
      upgradeCost: 1200,
      rents: [280, 700, 1350, 2150, 3200],
    },
    miaoli: {
      id: 'miaoli',
      name: '苗栗縣',
      type: 'property',
      region: 'taozhumiao',
      price: 1600,
      upgradeCost: 800,
      rents: [180, 460, 900, 1450, 2200],
    },

    // 中彰投雲 (4)
    taichung: {
      id: 'taichung',
      name: '台中市',
      type: 'property',
      region: 'central',
      price: 2800,
      upgradeCost: 1400,
      rents: [340, 840, 1600, 2550, 3800],
    },
    changhua: {
      id: 'changhua',
      name: '彰化縣',
      type: 'property',
      region: 'central',
      price: 1800,
      upgradeCost: 900,
      rents: [200, 520, 1000, 1650, 2500],
    },
    nantou: {
      id: 'nantou',
      name: '南投縣',
      type: 'property',
      region: 'central',
      price: 1700,
      upgradeCost: 850,
      rents: [190, 500, 960, 1550, 2350],
    },
    yunlin: {
      id: 'yunlin',
      name: '雲林縣',
      type: 'property',
      region: 'central',
      price: 1500,
      upgradeCost: 750,
      rents: [160, 420, 820, 1350, 2000],
    },

    // 嘉南 (3)
    chiayi_county: {
      id: 'chiayi_county',
      name: '嘉義縣',
      type: 'property',
      region: 'chianan',
      price: 1600,
      upgradeCost: 800,
      rents: [180, 460, 900, 1450, 2200],
    },
    chiayi_city: {
      id: 'chiayi_city',
      name: '嘉義市',
      type: 'property',
      region: 'chianan',
      price: 1700,
      upgradeCost: 850,
      rents: [190, 500, 960, 1550, 2350],
    },
    tainan: {
      id: 'tainan',
      name: '台南市',
      type: 'property',
      region: 'chianan',
      price: 2500,
      upgradeCost: 1250,
      rents: [290, 730, 1400, 2250, 3300],
    },

    // 高屏 (2)
    kaohsiung: {
      id: 'kaohsiung',
      name: '高雄市',
      type: 'property',
      region: 'kaoping',
      price: 2900,
      upgradeCost: 1450,
      rents: [350, 860, 1650, 2650, 3900],
    },
    pingtung: {
      id: 'pingtung',
      name: '屏東縣',
      type: 'property',
      region: 'kaoping',
      price: 1800,
      upgradeCost: 900,
      rents: [200, 520, 1000, 1650, 2500],
    },

    // 宜花東 (3)
    yilan: {
      id: 'yilan',
      name: '宜蘭縣',
      type: 'property',
      region: 'east',
      price: 2000,
      upgradeCost: 1000,
      rents: [220, 580, 1100, 1800, 2700],
    },
    hualien: {
      id: 'hualien',
      name: '花蓮縣',
      type: 'property',
      region: 'east',
      price: 2100,
      upgradeCost: 1050,
      rents: [240, 620, 1180, 1900, 2850],
    },
    taitung: {
      id: 'taitung',
      name: '台東縣',
      type: 'property',
      region: 'east',
      price: 1900,
      upgradeCost: 950,
      rents: [210, 550, 1050, 1700, 2600],
    },

    // Offshore wheel-game islands (3, NO purchasable land)
    penghu: {
      id: 'penghu',
      name: '澎湖',
      type: 'island',
      isIsland: true,
      returnTo: 'chiayi_port',
      grandPrizeLabel: '自由選擇骰子點數道具',
    },
    kinmen: {
      id: 'kinmen',
      name: '金門',
      type: 'island',
      isIsland: true,
      returnTo: 'keelung_port',
      grandPrizeLabel: '擋路柵欄道具',
    },
    lienchiang: {
      id: 'lienchiang',
      name: '馬祖',
      type: 'island',
      isIsland: true,
      returnTo: 'keelung_port',
      grandPrizeLabel: '雙骰子持續五回合',
    },
  };

  // Walking edges (MAIN_RING + inland Nantou branch).
  // Port/airport travel ONLY triggers when landing directly on those nodes (see TRAVEL_ROUTES).
  const EDGES = {};
  for (let i = 0; i < MAIN_RING.length; i++) {
    const from = MAIN_RING[i];
    const to = MAIN_RING[(i + 1) % MAIN_RING.length];
    EDGES[from] = [
      {
        to,
        cost: 0,
        label: `環島往${NODES[to].name}`,
        kind: 'main',
      },
    ];
  }

  // Inland branch: hualien <-> nantou <-> taichung
  EDGES.hualien.push({
    to: 'nantou',
    cost: 0,
    label: '中橫往南投縣',
    kind: 'branch',
  });
  EDGES.taichung.push({
    to: 'nantou',
    cost: 0,
    label: '中橫往南投縣',
    kind: 'branch',
  });
  EDGES.nantou = [
    { to: 'taichung', cost: 0, label: '往台中市', kind: 'branch' },
    { to: 'hualien', cost: 0, label: '往花蓮縣', kind: 'branch' },
  ];

  // Island return edges (used after spinning the wheel and finishing the 1-turn stay)
  EDGES.penghu = [
    { to: 'chiayi_port', cost: 0, label: '返回嘉義港', kind: 'sea' },
  ];
  EDGES.kinmen = [
    { to: 'keelung_port', cost: 0, label: '返回基隆港', kind: 'sea' },
  ];
  EDGES.lienchiang = [
    { to: 'keelung_port', cost: 0, label: '返回基隆港', kind: 'sea' },
  ];

  // Visual & landing-triggered sea/air routes
  const TRAVEL_ROUTES = [
    { from: 'chiayi_port', to: 'penghu', kind: 'sea', cost: 0, label: '搭船前往澎湖（停留一回合轉轉盤）' },
    { from: 'keelung_port', to: 'kinmen', kind: 'sea', cost: 0, label: '搭船前往金門（停留一回合轉轉盤）' },
    { from: 'keelung_port', to: 'lienchiang', kind: 'sea', cost: 0, label: '搭船前往馬祖（停留一回合轉轉盤）' },
    { from: 'taipei_airport', to: 'kaohsiung_airport', kind: 'air', cost: 0, label: '搭機飛往高雄機場' },
    { from: 'kaohsiung_airport', to: 'taipei_airport', kind: 'air', cost: 0, label: '搭機飛往台北機場' },
  ];

  // Build 8 interleaved wheel segments: 3 grand prizes + 1 stay turn + (+2000, +1000, -1000, -500)
  function buildIslandWheelSegments(grandBase) {
    return [
      { ...grandBase, id: `${grandBase.id}_1` },
      {
        id: 'plus_2000',
        label: '+$2,000',
        short: '+$2000',
        kind: 'cash',
        amount: 2000,
        color: '#10b981',
        desc: '離島觀光大豐收，獲得獎金 $2,000！',
      },
      {
        id: 'minus_500',
        label: '-$500',
        short: '-$500',
        kind: 'cash',
        amount: -500,
        color: '#d97706',
        desc: '海風吹壞裝備，支出 $500。',
      },
      { ...grandBase, id: `${grandBase.id}_2` },
      {
        id: 'stay_1',
        label: '留下觀光一回合',
        short: '🏖️觀光',
        kind: 'stay',
        color: '#0284c7',
        desc: '離島風光太美，留下觀光一回合！下回合可再轉一次轉盤。',
      },
      {
        id: 'plus_1000',
        label: '+$1,000',
        short: '+$1000',
        kind: 'cash',
        amount: 1000,
        color: '#2b9c7e',
        desc: '獲得觀光補助 $1,000！',
      },
      { ...grandBase, id: `${grandBase.id}_3` },
      {
        id: 'minus_1000',
        label: '-$1,000',
        short: '-$1000',
        kind: 'cash',
        amount: -1000,
        color: '#dc2626',
        desc: '船班延誤改簽，損失 $1,000。',
      },
    ];
  }

  const ISLAND_WHEELS = {
    penghu: {
      islandId: 'penghu',
      name: '澎湖幸運轉盤',
      segments: buildIslandWheelSegments({
        id: 'grand_choose_dice',
        label: '自選點數道具',
        short: '🎯大獎',
        kind: 'item',
        item: 'chooseDice',
        isGrand: true,
        color: '#f59e0b',
        desc: '抽中澎湖大獎！獲得「自由選擇骰子點數」道具 ×1。',
      }),
    },
    kinmen: {
      islandId: 'kinmen',
      name: '金門幸運轉盤',
      segments: buildIslandWheelSegments({
        id: 'grand_roadblock',
        label: '擋路柵欄道具',
        short: '🚧大獎',
        kind: 'item',
        item: 'roadblock',
        isGrand: true,
        color: '#e05a47',
        desc: '抽中金門大獎！獲得「擋路柵欄」道具 ×1。',
      }),
    },
    lienchiang: {
      islandId: 'lienchiang',
      name: '馬祖幸運轉盤',
      segments: buildIslandWheelSegments({
        id: 'grand_double_dice',
        label: '雙骰子五回合',
        short: '🎲大獎',
        kind: 'buff',
        buff: 'doubleDice',
        turns: 5,
        isGrand: true,
        color: '#7c3aed',
        desc: '抽中馬祖大獎！獲得「雙骰子」效果持續 5 回合。',
      }),
    },
  };

  const BOARD = {
    REGIONS,
    NODES,
    MAIN_RING,
    EDGES,
    TRAVEL_ROUTES,
    ISLAND_WHEELS,
    LEVEL_LABELS,
  };

  if (typeof window !== 'undefined') {
    window.TaiwanMonopoly = window.TaiwanMonopoly || {};
    window.TaiwanMonopoly.BOARD = BOARD;
  }
  if (typeof module !== 'undefined' && module.exports) {
    module.exports = BOARD;
  }
})(typeof window !== 'undefined' ? window : globalThis);
