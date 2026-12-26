(function (global) {
  'use strict';

  const chance = [
    {
      id: 'chance_01',
      deck: 'chance',
      title: '夜市擺攤大賺',
      text: '在士林夜市試賣鹽酥雞大排長龍，淨賺 $1,500！',
      effect: { type: 'cash', amount: 1500 },
    },
    {
      id: 'chance_02',
      deck: 'chance',
      title: '統一發票中獎',
      text: '超商買茶葉蛋竟然對中三獎，獲得 $1,000！',
      effect: { type: 'cash', amount: 1000 },
    },
    {
      id: 'chance_03',
      deck: 'chance',
      title: '政府觀光補助',
      text: '推廣在地旅遊有成，每擁有 1 個縣市領取補助 $300！',
      effect: { type: 'per_property', amount: 300 },
    },
    {
      id: 'chance_04',
      deck: 'chance',
      title: '高鐵直達台北',
      text: '搭乘高鐵北上談生意，直達台北市並可領取經過起點獎金。',
      effect: { type: 'move_to', targetId: 'taipei', passStartBonus: true },
    },
    {
      id: 'chance_05',
      deck: 'chance',
      title: '生日快樂',
      text: '今天是你的生日！每位朋友包紅包 $300 給你。',
      effect: { type: 'all_players', amount: 300 },
    },
    {
      id: 'chance_06',
      deck: 'chance',
      title: '熱氣球嘉年華',
      text: '搭上鹿野高台熱氣球飛越花東縱谷，前往台東縣。',
      effect: { type: 'move_to', targetId: 'taitung', passStartBonus: false },
    },
    {
      id: 'chance_07',
      deck: 'chance',
      title: '台南小吃探險',
      text: '突然好想吃牛肉湯與碗粿，立刻前往台南市！',
      effect: { type: 'move_to', targetId: 'tainan', passStartBonus: false },
    },
    {
      id: 'chance_08',
      deck: 'chance',
      title: '金門高粱熱賣',
      text: '代購金門高粱大受歡迎，獲利 $800！',
      effect: { type: 'cash', amount: 800 },
    },
    {
      id: 'chance_09',
      deck: 'chance',
      title: '離島跳島券',
      text: '抽中澎湖花火節免費機票，直飛澎湖縣！',
      effect: { type: 'move_to', targetId: 'penghu', passStartBonus: false },
    },
    {
      id: 'chance_10',
      deck: 'chance',
      title: '竹科年終分紅',
      text: '投資科技股迎來大豐收，領取現金 $1,200！',
      effect: { type: 'cash', amount: 1200 },
    },
    {
      id: 'chance_11',
      deck: 'chance',
      title: '大甲媽祖繞境',
      text: '參加祈福行程順風順水，獲得平安發財金 $600！',
      effect: { type: 'cash', amount: 600 },
    },
    {
      id: 'chance_12',
      deck: 'chance',
      title: '環島出發領獎金',
      text: '受邀擔任觀光大使，立刻回到起點！',
      effect: { type: 'move_to', targetId: 'start', passStartBonus: true },
    },
    {
      id: 'chance_13',
      deck: 'chance',
      title: '日月潭賞景',
      text: '趁天氣晴朗走中橫賞景，直接前往南投縣。',
      effect: { type: 'move_to', targetId: 'nantou', passStartBonus: false },
    },
    {
      id: 'chance_14',
      deck: 'chance',
      title: '廟口美食節',
      text: '舉辦基隆廟口特色市集大成功，進帳 $900！',
      effect: { type: 'cash', amount: 900 },
    },
    {
      id: 'chance_15',
      deck: 'chance',
      title: '國旅券加碼',
      text: '幸運抽中觀光加碼券，獲得 $500 旅遊金！',
      effect: { type: 'cash', amount: 500 },
    },
  ];

  const fate = [
    {
      id: 'fate_01',
      deck: 'fate',
      title: '超速照相罰單',
      text: '在國道忘記減速被拍了一張，繳交罰鍰 $500。',
      effect: { type: 'cash', amount: -500 },
    },
    {
      id: 'fate_02',
      deck: 'fate',
      title: '請大家喝珍奶',
      text: '下午茶心情大好，請每位朋友喝一杯手搖珍奶（每人 $300）。',
      effect: { type: 'all_players', amount: -300 },
    },
    {
      id: 'fate_03',
      deck: 'fate',
      title: '防震修繕費',
      text: '加強建築耐震結構，每擁有 1 個縣市支付 $250。',
      effect: { type: 'per_property', amount: -250 },
    },
    {
      id: 'fate_04',
      deck: 'fate',
      title: '颱風停班停課',
      text: '強颱來襲需配合防災管制，送入留置所休息 1 回合。',
      effect: { type: 'jail' },
    },
    {
      id: 'fate_05',
      deck: 'fate',
      title: '健保補充保費',
      text: '收到額外股利通知，補繳健保補充保費 $800。',
      effect: { type: 'cash', amount: -800 },
    },
    {
      id: 'fate_06',
      deck: 'fate',
      title: '墾丁度假放鬆',
      text: '陽光沙灘呼喚著你，前往墾丁休憩站休息一下。',
      effect: { type: 'move_to', targetId: 'rest', passStartBonus: false },
    },
    {
      id: 'fate_07',
      deck: 'fate',
      title: '強風吹回花蓮',
      text: '東北季風與落山風太強，意外被吹回花蓮縣！',
      effect: { type: 'move_to', targetId: 'hualien', passStartBonus: false },
    },
    {
      id: 'fate_08',
      deck: 'fate',
      title: '機車拖吊費',
      text: '巷口紅線臨停被拖吊，支付拖吊與保管費 $600。',
      effect: { type: 'cash', amount: -600 },
    },
    {
      id: 'fate_09',
      deck: 'fate',
      title: '夏季電費暴增',
      text: '冷氣開一整個月，收到驚人電費帳單 $700。',
      effect: { type: 'cash', amount: -700 },
    },
    {
      id: 'fate_10',
      deck: 'fate',
      title: '紅白包炸彈',
      text: '朋友們同時辦喜事，包給銀行禮金 $1,000。',
      effect: { type: 'cash', amount: -1000 },
    },
    {
      id: 'fate_11',
      deck: 'fate',
      title: '雪隧大塞車',
      text: '週末收假堵在雪山隧道，改道前往宜蘭縣。',
      effect: { type: 'move_to', targetId: 'yilan', passStartBonus: false },
    },
    {
      id: 'fate_12',
      deck: 'fate',
      title: '房屋稅開徵',
      text: '五月報稅季來臨，每擁有 1 個縣市繳納 $200。',
      effect: { type: 'per_property', amount: -200 },
    },
    {
      id: 'fate_13',
      deck: 'fate',
      title: '手機螢幕摔裂',
      text: '邊逛夜市邊滑手機失手掉落，維修費 $400。',
      effect: { type: 'cash', amount: -400 },
    },
    {
      id: 'fate_14',
      deck: 'fate',
      title: '意外中獎刮刮樂',
      text: '路邊買張刮刮樂居然回本還倒賺，獲得 $700！',
      effect: { type: 'cash', amount: 700 },
    },
    {
      id: 'fate_15',
      deck: 'fate',
      title: '直航馬祖藍眼淚',
      text: '聽說今晚有藍眼淚大爆發，立刻飛往連江縣！',
      effect: { type: 'move_to', targetId: 'lienchiang', passStartBonus: false },
    },
  ];

  const CARDS = {
    chance,
    fate,
  };

  if (typeof window !== 'undefined') {
    window.TaiwanMonopoly = window.TaiwanMonopoly || {};
    window.TaiwanMonopoly.CARDS = CARDS;
  }
  if (typeof module !== 'undefined' && module.exports) {
    module.exports = CARDS;
  }
})(typeof window !== 'undefined' ? window : globalThis);
