(function (global) {
  'use strict';

  const LEVEL_LABELS = ['空地', '旅舍', '民宿', '飯店', '地標'];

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
    islands: {
      id: 'islands',
      name: '澎金馬',
      color: '#9b66b5',
      counties: ['penghu', 'kinmen', 'lienchiang'],
    },
  };

  const MAIN_RING = [
    'start',
    'keelung',
    'chance_1',
    'yilan',
    'hualien',
    'fate_1',
    'taitung',
    'chance_2',
    'pingtung',
    'rest',
    'kaohsiung',
    'tainan',
    'fate_2',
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
  ];

  const NODES = {
    // Special nodes (10)
    start: { id: 'start', name: '起點', type: 'start' },
    chance_1: { id: 'chance_1', name: '機會', type: 'chance' },
    fate_1: { id: 'fate_1', name: '命運', type: 'fate' },
    chance_2: { id: 'chance_2', name: '機會', type: 'chance' },
    rest: { id: 'rest', name: '墾丁休憩站', type: 'rest' },
    fate_2: { id: 'fate_2', name: '命運', type: 'fate' },
    tax_1: { id: 'tax_1', name: '綜合所得稅', type: 'tax', taxAmount: 1000 },
    chance_3: { id: 'chance_3', name: '機會', type: 'chance' },
    fate_3: { id: 'fate_3', name: '命運', type: 'fate' },
    jail: { id: 'jail', name: '留置所', type: 'jail' },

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

    // 澎金馬離島 (3)
    penghu: {
      id: 'penghu',
      name: '澎湖縣',
      type: 'property',
      region: 'islands',
      price: 1400,
      upgradeCost: 800,
      rents: [260, 680, 1300, 2100, 3100],
      isIsland: true,
    },
    kinmen: {
      id: 'kinmen',
      name: '金門縣',
      type: 'property',
      region: 'islands',
      price: 1300,
      upgradeCost: 750,
      rents: [240, 640, 1220, 1950, 2900],
      isIsland: true,
    },
    lienchiang: {
      id: 'lienchiang',
      name: '連江縣',
      type: 'property',
      region: 'islands',
      price: 1200,
      upgradeCost: 700,
      rents: [220, 600, 1150, 1850, 2750],
      isIsland: true,
    },
  };

  // Build directed/selectable edges from MAIN_RING plus inland branch and offshore sea/air links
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

  // Offshore sea/air routes (paid entry, free return)
  EDGES.kaohsiung.push({
    to: 'penghu',
    cost: 200,
    label: '搭船/機往澎湖縣',
    kind: 'sea',
  });
  EDGES.chiayi_county.push({
    to: 'penghu',
    cost: 200,
    label: '搭船/機往澎湖縣',
    kind: 'sea',
  });
  EDGES.taichung.push({
    to: 'kinmen',
    cost: 300,
    label: '搭機往金門縣',
    kind: 'sea',
  });
  EDGES.new_taipei.push({
    to: 'lienchiang',
    cost: 300,
    label: '搭船/機往連江縣',
    kind: 'sea',
  });

  EDGES.penghu = [
    { to: 'kaohsiung', cost: 0, label: '返回高雄市', kind: 'sea' },
    { to: 'chiayi_county', cost: 0, label: '返回嘉義縣', kind: 'sea' },
  ];
  EDGES.kinmen = [
    { to: 'taichung', cost: 0, label: '返回台中市', kind: 'sea' },
  ];
  EDGES.lienchiang = [
    { to: 'new_taipei', cost: 0, label: '返回新北市', kind: 'sea' },
  ];

  const BOARD = {
    REGIONS,
    NODES,
    MAIN_RING,
    EDGES,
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
