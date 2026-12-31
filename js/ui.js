(function (global) {
  'use strict';

  const hasWindow = typeof window !== 'undefined';
  const SVG_NS = 'http://www.w3.org/2000/svg';

  const CHARACTERS = [
    {
      id: 'nezha',
      name: '哪吒',
      title: '三太子 • 混天綾風火輪',
      color: '#e05a47',
      bg: '#fff1ee',
      svgBody: [
        '<circle cx="32" cy="32" r="30" fill="#ffe6e0"/>',
        '<path d="M9 43 C5 31 12 20 19 25 C14 29 12 37 16 45 Z" fill="#ef4444" opacity="0.9"/>',
        '<path d="M55 43 C59 31 52 20 45 25 C50 29 52 37 48 45 Z" fill="#ef4444" opacity="0.9"/>',
        '<path d="M16 58 C18 47 46 47 48 58 Z" fill="#dc2626"/>',
        '<ellipse cx="32" cy="49" rx="11" ry="3.4" fill="none" stroke="#f59e0b" stroke-width="3"/>',
        '<circle cx="14" cy="18" r="7.5" fill="#1e293b"/>',
        '<circle cx="50" cy="18" r="7.5" fill="#1e293b"/>',
        '<path d="M9 22 Q14 26 19 22" fill="none" stroke="#ef4444" stroke-width="3" stroke-linecap="round"/>',
        '<path d="M45 22 Q50 26 55 22" fill="none" stroke="#ef4444" stroke-width="3" stroke-linecap="round"/>',
        '<path d="M13 24 L10 32 M51 24 L54 32" stroke="#ef4444" stroke-width="2.4" stroke-linecap="round"/>',
        '<circle cx="32" cy="34" r="16" fill="#ffe0c4"/>',
        '<path d="M17 29 C19 17 45 17 47 29 C42 23 36 23 32 26 C28 23 22 23 17 29 Z" fill="#1e293b"/>',
        '<path d="M32 23.5 C34.2 26.2 34.2 28.8 32 30.2 C29.8 28.8 29.8 26.2 32 23.5 Z" fill="#ef4444"/>',
        '<ellipse cx="25.5" cy="34.5" rx="2.7" ry="3.1" fill="#1e293b"/>',
        '<ellipse cx="38.5" cy="34.5" rx="2.7" ry="3.1" fill="#1e293b"/>',
        '<circle cx="24.7" cy="33.4" r="1" fill="#ffffff"/>',
        '<circle cx="37.7" cy="33.4" r="1" fill="#ffffff"/>',
        '<path d="M23 29.8 L28 31.2 M41 29.8 L36 31.2" stroke="#1e293b" stroke-width="1.8" stroke-linecap="round"/>',
        '<ellipse cx="21" cy="39" rx="3.2" ry="1.9" fill="#fca5a5" opacity="0.7"/>',
        '<ellipse cx="43" cy="39" rx="3.2" ry="1.9" fill="#fca5a5" opacity="0.7"/>',
        '<path d="M28.5 41.2 Q32 44.5 35.5 41.2" fill="none" stroke="#b91c1c" stroke-width="2.1" stroke-linecap="round"/>',
      ].join(''),
    },
    {
      id: 'wukong',
      name: '孫悟空',
      title: '齊天大聖 • 火眼金睛',
      color: '#d9822b',
      bg: '#fff7e6',
      svgBody: [
        '<circle cx="32" cy="32" r="30" fill="#fef3c7"/>',
        '<line x1="11" y1="53" x2="53" y2="15" stroke="#dc2626" stroke-width="4.5" stroke-linecap="round"/>',
        '<line x1="11" y1="53" x2="16" y2="48.5" stroke="#f59e0b" stroke-width="5.2" stroke-linecap="round"/>',
        '<line x1="48" y1="19.5" x2="53" y2="15" stroke="#f59e0b" stroke-width="5.2" stroke-linecap="round"/>',
        '<path d="M16 58 C18 47 46 47 48 58 Z" fill="#f59e0b"/>',
        '<path d="M22 49 L32 56 L42 49" fill="#dc2626"/>',
        '<circle cx="13.5" cy="34" r="5.5" fill="#b45309"/>',
        '<circle cx="13.5" cy="34" r="3" fill="#fde68a"/>',
        '<circle cx="50.5" cy="34" r="5.5" fill="#b45309"/>',
        '<circle cx="50.5" cy="34" r="3" fill="#fde68a"/>',
        '<circle cx="32" cy="33" r="17.5" fill="#b45309"/>',
        '<path d="M22 18 L25 13 L29 17 L32 12 L35 17 L39 13 L42 18" fill="#b45309"/>',
        '<path d="M32 25 C28.5 21 20 22.5 20 30.5 C20 35 22.5 37 21.5 40 C20.5 44.5 25.5 47.5 32 47.5 C38.5 47.5 43.5 44.5 42.5 40 C41.5 37 44 35 44 30.5 C44 22.5 35.5 21 32 25 Z" fill="#fde68a"/>',
        '<path d="M15.5 25 Q32 29 48.5 25" fill="none" stroke="#fbbf24" stroke-width="3.8" stroke-linecap="round"/>',
        '<path d="M28.5 24 C29.5 19.5 32 20 32 23.2 C32 20 34.5 19.5 35.5 24" fill="none" stroke="#f59e0b" stroke-width="2.6" stroke-linecap="round"/>',
        '<ellipse cx="26" cy="33.5" rx="3" ry="3.2" fill="#dc2626"/>',
        '<ellipse cx="38" cy="33.5" rx="3" ry="3.2" fill="#dc2626"/>',
        '<circle cx="26" cy="33.5" r="1.6" fill="#1e293b"/>',
        '<circle cx="38" cy="33.5" r="1.6" fill="#1e293b"/>',
        '<circle cx="25.2" cy="32.5" r="0.9" fill="#ffffff"/>',
        '<circle cx="37.2" cy="32.5" r="0.9" fill="#ffffff"/>',
        '<ellipse cx="32" cy="37.8" rx="1.8" ry="1.2" fill="#92400e"/>',
        '<path d="M27 41.5 Q32 45.2 37 41.5" fill="none" stroke="#78350f" stroke-width="2.1" stroke-linecap="round"/>',
      ].join(''),
    },
    {
      id: 'bull_king',
      name: '牛魔王',
      title: '平天大聖 • 大力牛魔',
      color: '#2b82c9',
      bg: '#ebf5ff',
      svgBody: [
        '<circle cx="32" cy="32" r="30" fill="#e0f2fe"/>',
        '<path d="M14 58 C17 46 47 46 50 58 Z" fill="#1e3a8a"/>',
        '<path d="M20 48 L32 55 L44 48" fill="#dc2626"/>',
        '<path d="M20 23 C10 20 7 10 14 7 C14 13 18 16 24 18 Z" fill="#fef3c7" stroke="#b45309" stroke-width="1.6" stroke-linejoin="round"/>',
        '<path d="M44 23 C54 20 57 10 50 7 C50 13 46 16 40 18 Z" fill="#fef3c7" stroke="#b45309" stroke-width="1.6" stroke-linejoin="round"/>',
        '<ellipse cx="14" cy="30" rx="5" ry="3.2" transform="rotate(-18 14 30)" fill="#573b26"/>',
        '<ellipse cx="50" cy="30" rx="5" ry="3.2" transform="rotate(18 50 30)" fill="#573b26"/>',
        '<rect x="16" y="17" width="32" height="30" rx="14" fill="#573b26"/>',
        '<circle cx="32" cy="19" r="3.2" fill="#f59e0b"/>',
        '<path d="M21 26.5 L28.5 29.5 M43 26.5 L35.5 29.5" stroke="#1c1917" stroke-width="2.6" stroke-linecap="round"/>',
        '<circle cx="25.5" cy="32" r="2.7" fill="#fef08a"/>',
        '<circle cx="38.5" cy="32" r="2.7" fill="#fef08a"/>',
        '<circle cx="25.5" cy="32" r="1.5" fill="#1c1917"/>',
        '<circle cx="38.5" cy="32" r="1.5" fill="#1c1917"/>',
        '<rect x="20" y="36" width="24" height="12" rx="6" fill="#8c5a3c"/>',
        '<circle cx="27" cy="41.2" r="2" fill="#291d18"/>',
        '<circle cx="37" cy="41.2" r="2" fill="#291d18"/>',
        '<circle cx="32" cy="46.5" r="4.3" fill="none" stroke="#fbbf24" stroke-width="2.6"/>',
      ].join(''),
    },
    {
      id: 'bajie',
      name: '豬八戒',
      title: '天蓬元帥 • 九齒釘耙',
      color: '#2f9e66',
      bg: '#ecfdf5',
      svgBody: [
        '<circle cx="32" cy="32" r="30" fill="#dcfce7"/>',
        '<path d="M15 58 C17 47 47 47 49 58 Z" fill="#1e293b"/>',
        '<path d="M26 48 L32 56 L38 48" fill="#fbcfe8"/>',
        '<path d="M18 25 C8 18 6 31 15 36 Z" fill="#f9a8d4" stroke="#ec4899" stroke-width="1.5" stroke-linejoin="round"/>',
        '<path d="M46 25 C56 18 58 31 49 36 Z" fill="#f9a8d4" stroke="#ec4899" stroke-width="1.5" stroke-linejoin="round"/>',
        '<circle cx="32" cy="35" r="16.5" fill="#fbcfe8"/>',
        '<path d="M17.5 25 C19 13.5 45 13.5 46.5 25 Z" fill="#1e293b"/>',
        '<rect x="17" y="23" width="30" height="3.6" rx="1.8" fill="#fbbf24"/>',
        '<ellipse cx="25" cy="32" rx="2.4" ry="2.7" fill="#1e293b"/>',
        '<ellipse cx="39" cy="32" rx="2.4" ry="2.7" fill="#1e293b"/>',
        '<circle cx="24.3" cy="31.1" r="0.9" fill="#ffffff"/>',
        '<circle cx="38.3" cy="31.1" r="0.9" fill="#ffffff"/>',
        '<ellipse cx="20" cy="37.5" rx="3.2" ry="2" fill="#f472b6" opacity="0.55"/>',
        '<ellipse cx="44" cy="37.5" rx="3.2" ry="2" fill="#f472b6" opacity="0.55"/>',
        '<ellipse cx="32" cy="38.5" rx="7.2" ry="5" fill="#f472b6"/>',
        '<ellipse cx="29.3" cy="38.5" rx="1.6" ry="2.1" fill="#9d174d"/>',
        '<ellipse cx="34.7" cy="38.5" rx="1.6" ry="2.1" fill="#9d174d"/>',
        '<path d="M27.5 45.5 Q32 48.5 36.5 45.5" fill="none" stroke="#9d174d" stroke-width="2" stroke-linecap="round"/>',
      ].join(''),
    },
  ];

  const CHARACTER_MAP = {};
  for (let i = 0; i < CHARACTERS.length; i++) {
    CHARACTER_MAP[CHARACTERS[i].id] = CHARACTERS[i];
  }

  const DEFAULT_PLAYERS = CHARACTERS.map((ch) => ({
    name: ch.name,
    color: ch.color,
    token: ch.id,
  }));

  function getCharacter(tokenId) {
    if (tokenId && CHARACTER_MAP[tokenId]) {
      return CHARACTER_MAP[tokenId];
    }
    return CHARACTERS[0];
  }

  function renderCharacterAvatar(tokenId, opts) {
    const ch = getCharacter(tokenId);
    const options = opts || {};
    const cls = options.className ? ` class="${escapeHtml(options.className)}"` : '';
    const sizeAttr =
      typeof options.size === 'number'
        ? ` width="${options.size}" height="${options.size}"`
        : '';
    return `<svg${cls}${sizeAttr} viewBox="0 0 64 64" aria-hidden="true" focusable="false">${ch.svgBody}</svg>`;
  }

  const SPECIAL_STYLE = {
    start: { fill: '#16a34a', text: '起', label: '起點' },
    chance: { fill: '#f59e0b', text: '機', label: '機會' },
    fate: { fill: '#2563eb', text: '命', label: '命運' },
    tax: { fill: '#dc2626', text: '稅', label: '所得稅' },
    rest: { fill: '#0891b2', text: '休', label: '休憩站' },
    jail: { fill: '#475569', text: '獄', label: '留置所' },
    port: { fill: '#0284c7', text: '港', label: null },
    airport: { fill: '#ea580c', text: '航', label: null },
    island: { fill: '#7c3aed', text: '輪', label: null },
  };

  // Manual label offsets (dx, dy) for crowded northern/central nodes to guarantee legibility
  const LABEL_OFFSETS = {
    start: { dx: 0, dy: -16 },
    keelung_port: { dx: 30, dy: 4 },
    taipei: { dx: 28, dy: 4 },
    taipei_airport: { dx: -30, dy: -14 },
    new_taipei: { dx: -24, dy: -14 },
    jail: { dx: -20, dy: -15 },
    taoyuan: { dx: -28, dy: -4 },
    fate_3: { dx: 0, dy: -14 },
    hsinchu_county: { dx: 30, dy: 4 },
    miaoli: { dx: -26, dy: 4 },
    chance_3: { dx: -20, dy: -12 },
    taichung: { dx: -28, dy: 2 },
    changhua: { dx: -28, dy: 4 },
    nantou: { dx: 0, dy: 20 },
    yunlin: { dx: -28, dy: 4 },
    tax_1: { dx: -22, dy: -4 },
    chiayi_county: { dx: -28, dy: 12 },
    chiayi_port: { dx: -30, dy: -6 },
    fate_2: { dx: -20, dy: 4 },
    tainan: { dx: -28, dy: 4 },
    kaohsiung_airport: { dx: -34, dy: -2 },
    kaohsiung: { dx: -28, dy: 12 },
    pingtung: { dx: 28, dy: 4 },
    rest: { dx: 0, dy: 20 },
    chance_2: { dx: 22, dy: 4 },
    taitung: { dx: 28, dy: 4 },
    fate_1: { dx: 22, dy: 4 },
    hualien: { dx: 28, dy: 4 },
    yilan: { dx: 28, dy: 4 },
    chance_1: { dx: 24, dy: 0 },
    lienchiang: { dx: 0, dy: 28 },
    kinmen: { dx: 0, dy: 28 },
    penghu: { dx: 0, dy: 34 },
  };

  function getDeps() {
    const ns = (hasWindow && window.TaiwanMonopoly) || {};
    return {
      TAIWAN_PATHS: ns.TAIWAN_PATHS,
      BOARD: ns.BOARD,
      State: ns.State,
    };
  }

  function formatMoney(amount) {
    const num = Math.round(Number(amount) || 0);
    return `$${num.toLocaleString('en-US')}`;
  }

  function escapeHtml(str) {
    return String(str == null ? '' : str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function svgEl(tag, attrs) {
    const el = document.createElementNS(SVG_NS, tag);
    if (attrs) {
      const keys = Object.keys(attrs);
      for (let i = 0; i < keys.length; i++) {
        const k = keys[i];
        if (attrs[k] != null) {
          el.setAttribute(k, String(attrs[k]));
        }
      }
    }
    return el;
  }

  function renderBuildingSvg(level, ownerColor) {
    const lvl = Math.floor(Number(level) || 0);
    if (lvl < 1) return '';
    const clamped = Math.min(3, lvl);
    const color =
      typeof ownerColor === 'string' && /^#[0-9a-fA-F]{3,8}$/.test(ownerColor.trim())
        ? ownerColor.trim()
        : '#0d7c92';

    if (clamped === 1) {
      return [
        '<g class="map-building map-building-lv1" data-building-level="1">',
        '<ellipse cx="0" cy="4.5" rx="10" ry="2.8" fill="rgba(16,42,60,0.26)"/>',
        '<g data-house-unit="1">',
        '<rect x="-7.5" y="-6.5" width="15" height="10.5" rx="1.2" fill="#fffaf0" stroke="#102a3c" stroke-width="1.3"/>',
        `<path d="M-10 -5.5 L0 -14.5 L10 -5.5 Z" fill="${color}" stroke="#102a3c" stroke-width="1.3" stroke-linejoin="round"/>`,
        '<rect x="4" y="-12.5" width="2.8" height="4.5" rx="0.5" fill="#d97706" stroke="#102a3c" stroke-width="1"/>',
        '<rect x="-2" y="-1.5" width="4" height="5.5" rx="0.6" fill="#7c4a2d"/>',
        '<rect x="-5.8" y="-4.5" width="2.6" height="2.4" rx="0.4" fill="#7dd3fc" stroke="#102a3c" stroke-width="0.6"/>',
        '<rect x="3.2" y="-4.5" width="2.6" height="2.4" rx="0.4" fill="#7dd3fc" stroke="#102a3c" stroke-width="0.6"/>',
        '</g>',
        '</g>',
      ].join('');
    }

    if (clamped === 2) {
      return [
        '<g class="map-building map-building-lv2" data-building-level="2">',
        '<ellipse cx="0" cy="4.8" rx="14" ry="3.2" fill="rgba(16,42,60,0.26)"/>',
        '<g data-house-unit="1" transform="translate(-5.6, -1.2) scale(0.84)">',
        '<rect x="-7.5" y="-6.5" width="15" height="10.5" rx="1.2" fill="#f5efe6" stroke="#102a3c" stroke-width="1.3"/>',
        `<path d="M-10 -5.5 L0 -14.5 L10 -5.5 Z" fill="${color}" stroke="#102a3c" stroke-width="1.3" stroke-linejoin="round"/>`,
        '<rect x="-1.8" y="-1.5" width="3.6" height="5.5" rx="0.5" fill="#7c4a2d"/>',
        '<rect x="-5.5" y="-4.5" width="2.4" height="2.2" rx="0.4" fill="#7dd3fc" stroke="#102a3c" stroke-width="0.6"/>',
        '</g>',
        '<g data-house-unit="2" transform="translate(5.6, 0.8) scale(0.86)">',
        '<rect x="-7.5" y="-6.5" width="15" height="10.5" rx="1.2" fill="#fffaf0" stroke="#102a3c" stroke-width="1.3"/>',
        `<path d="M-10 -5.5 L0 -14.5 L10 -5.5 Z" fill="${color}" stroke="#102a3c" stroke-width="1.3" stroke-linejoin="round"/>`,
        '<rect x="4" y="-12.5" width="2.8" height="4.5" rx="0.5" fill="#d97706" stroke="#102a3c" stroke-width="1"/>',
        '<rect x="-1.8" y="-1.5" width="3.6" height="5.5" rx="0.5" fill="#7c4a2d"/>',
        '<rect x="3" y="-4.5" width="2.4" height="2.2" rx="0.4" fill="#7dd3fc" stroke="#102a3c" stroke-width="0.6"/>',
        '</g>',
        '</g>',
      ].join('');
    }

    return [
      '<g class="map-building map-building-lv3" data-building-level="3" data-landmark="grand-hotel">',
      `<ellipse cx="0" cy="4.8" rx="16.5" ry="3.8" fill="${color}" fill-opacity="0.45" stroke="#102a3c" stroke-width="0.8" stroke-opacity="0.35"/>`,
      '<rect x="-12.5" y="-10" width="25" height="14" rx="1" fill="#c83228" stroke="#102a3c" stroke-width="1.2"/>',
      '<rect x="-12.8" y="-5.2" width="25.6" height="2.2" fill="#fff7ed" stroke="#102a3c" stroke-width="0.6"/>',
      '<rect x="-12.8" y="-0.6" width="25.6" height="2" fill="#fff7ed" stroke="#102a3c" stroke-width="0.6"/>',
      '<g fill="#7f1d1d">',
      '<rect x="-10" y="-9" width="2" height="3.2" rx="0.4"/>',
      '<rect x="-5.5" y="-9" width="2" height="3.2" rx="0.4"/>',
      '<rect x="-1" y="-9" width="2" height="3.2" rx="0.4"/>',
      '<rect x="3.5" y="-9" width="2" height="3.2" rx="0.4"/>',
      '<rect x="8" y="-9" width="2" height="3.2" rx="0.4"/>',
      '</g>',
      '<path d="M-16 -10 Q-12 -11.5 -10 -13.8 L10 -13.8 Q12 -11.5 16 -10 Q11 -8.8 0 -8.8 Q-11 -8.8 -16 -10 Z" fill="#f59e0b" stroke="#102a3c" stroke-width="1.1" stroke-linejoin="round"/>',
      '<rect x="-7.5" y="-17.5" width="15" height="4.2" fill="#b91c1c" stroke="#102a3c" stroke-width="1"/>',
      '<path d="M-11.5 -17.2 Q-7 -19 -4.5 -22.5 L0 -24.2 L4.5 -22.5 Q7 -19 11.5 -17.2 Q6 -16 0 -16 Q-6 -16 -11.5 -17.2 Z" fill="#fbbf24" stroke="#102a3c" stroke-width="1.1" stroke-linejoin="round"/>',
      '<circle cx="0" cy="-25" r="1.4" fill="#fde047" stroke="#102a3c" stroke-width="0.8"/>',
      '<path d="M-2.6 4 L-2.6 0.6 A2.6 2.6 0 0 1 2.6 0.6 L2.6 4 Z" fill="#451a03" stroke="#fde68a" stroke-width="0.7"/>',
      '</g>',
    ].join('');
  }

  function blendWithWhite(hex, ratio) {
    const clean = String(hex || '#eef6e8').replace('#', '');
    if (clean.length !== 6) return '#eef6e8';
    const r = parseInt(clean.slice(0, 2), 16);
    const g = parseInt(clean.slice(2, 4), 16);
    const b = parseInt(clean.slice(4, 6), 16);
    const nr = Math.round(r + (255 - r) * ratio);
    const ng = Math.round(g + (255 - g) * ratio);
    const nb = Math.round(b + (255 - b) * ratio);
    return `rgb(${nr}, ${ng}, ${nb})`;
  }

  function buildEdgePathD(fromCoord, toCoord, edge) {
    const x1 = fromCoord.x;
    const y1 = fromCoord.y;
    const x2 = toCoord.x;
    const y2 = toCoord.y;

    if (edge.kind === 'sea') {
      const mx = (x1 + x2) / 2;
      const my = (y1 + y2) / 2;
      const dx = x2 - x1;
      const dy = y2 - y1;
      const curveOffset = Math.min(48, Math.hypot(dx, dy) * 0.14);
      return `M${x1},${y1} Q${mx - curveOffset * 0.25},${my - curveOffset} ${x2},${y2}`;
    }

    if (edge.kind === 'branch') {
      const mx = (x1 + x2) / 2;
      const my = (y1 + y2) / 2;
      return `M${x1},${y1} Q${mx + 8},${my - 10} ${x2},${y2}`;
    }

    return `M${x1},${y1} L${x2},${y2}`;
  }

  function ensureSvgLayers(svg) {
    let insetsLayer = svg.querySelector('.layer-insets');
    if (insetsLayer) {
      return {
        insetsLayer,
        countiesLayer: svg.querySelector('.layer-counties'),
        routesLayer: svg.querySelector('.layer-routes'),
        nodesLayer: svg.querySelector('.layer-nodes'),
        tokensLayer: svg.querySelector('.layer-tokens'),
      };
    }

    const { TAIWAN_PATHS } = getDeps();
    if (TAIWAN_PATHS && TAIWAN_PATHS.viewBox) {
      svg.setAttribute('viewBox', TAIWAN_PATHS.viewBox);
    }

    svg.innerHTML = '';
    insetsLayer = svgEl('g', { class: 'layer-insets' });
    const countiesLayer = svgEl('g', { class: 'layer-counties' });
    const routesLayer = svgEl('g', { class: 'layer-routes' });
    const nodesLayer = svgEl('g', { class: 'layer-nodes' });
    const tokensLayer = svgEl('g', { class: 'layer-tokens' });

    // Static offshore inset boxes
    const insets = (TAIWAN_PATHS && TAIWAN_PATHS.insets) || [];
    for (let i = 0; i < insets.length; i++) {
      const box = insets[i];
      insetsLayer.appendChild(
        svgEl('rect', {
          class: 'island-inset',
          x: box.x,
          y: box.y,
          width: box.w,
          height: box.h,
          rx: 12,
          ry: 12,
        })
      );
      const label = svgEl('text', {
        class: 'island-inset-label',
        x: box.x + 12,
        y: box.y + 20,
      });
      label.textContent = box.label;
      insetsLayer.appendChild(label);
    }

    // Static county polygons (updated dynamically for fills/classes)
    const counties = (TAIWAN_PATHS && TAIWAN_PATHS.counties) || {};
    const countyIds = Object.keys(counties);
    for (let i = 0; i < countyIds.length; i++) {
      const cid = countyIds[i];
      const county = counties[cid];
      const path = svgEl('path', {
        class: 'county-shape',
        d: county.d,
        'data-node-id': cid,
      });
      const title = svgEl('title');
      title.textContent = county.name;
      path.appendChild(title);
      countiesLayer.appendChild(path);
    }

    svg.appendChild(insetsLayer);
    svg.appendChild(countiesLayer);
    svg.appendChild(routesLayer);
    svg.appendChild(nodesLayer);
    svg.appendChild(tokensLayer);

    return {
      insetsLayer,
      countiesLayer,
      routesLayer,
      nodesLayer,
      tokensLayer,
    };
  }

  let mapNodeClickHandler = null;

  function renderMap(state, options) {
    const svg = document.getElementById('map-svg');
    if (!svg) return;

    const { TAIWAN_PATHS, BOARD, State } = getDeps();
    if (!TAIWAN_PATHS || !BOARD || !State) return;

    const opts = options || {};
    if (typeof opts.onNodeClick === 'function') {
      mapNodeClickHandler = opts.onNodeClick;
    }

    const { countiesLayer, routesLayer, nodesLayer, tokensLayer } =
      ensureSvgLayers(svg);

    if (!svg.dataset.clickBound) {
      svg.addEventListener('click', (evt) => {
        const target = evt.target.closest('[data-node-id]');
        if (!target || typeof mapNodeClickHandler !== 'function') return;
        const nodeId = target.getAttribute('data-node-id');
        if (nodeId) mapNodeClickHandler(nodeId);
      });
      svg.dataset.clickBound = 'true';
    }

    const activePlayer =
      state && state.players ? state.players[state.activePlayerIndex] : null;
    const playerById = {};
    if (state && state.players) {
      for (let i = 0; i < state.players.length; i++) {
        playerById[state.players[i].id] = state.players[i];
      }
    }

    const highlightSet = new Set(opts.highlightEdges || []);

    // 1. Update county fills & classes
    const countyPaths = countiesLayer.querySelectorAll('.county-shape');
    for (let i = 0; i < countyPaths.length; i++) {
      const path = countyPaths[i];
      const cid = path.getAttribute('data-node-id');
      const node = BOARD.NODES[cid];
      const prop = state && state.properties ? state.properties[cid] : null;
      const region = node && node.region ? BOARD.REGIONS[node.region] : null;
      const owner = prop && prop.ownerId ? playerById[prop.ownerId] : null;
      const isMonopoly =
        owner && node && node.region
          ? State.hasRegionMonopoly(state, owner.id, node.region)
          : false;

      if (owner) {
        path.style.fill = blendWithWhite(owner.color, 0.52);
        path.style.stroke = isMonopoly ? '#d97706' : owner.color;
      } else if (region) {
        path.style.fill = blendWithWhite(region.color, 0.78);
        path.style.stroke = '';
      } else {
        path.style.fill = '#eef6e8';
        path.style.stroke = '';
      }

      path.classList.toggle('is-owned', Boolean(owner));
      path.classList.toggle('is-monopoly', Boolean(isMonopoly));
      path.classList.toggle(
        'is-active-node',
        Boolean(activePlayer && activePlayer.nodeId === cid)
      );
    }

    // 2. Render routes (deduplicated undirected edges)
    routesLayer.innerHTML = '';
    const coords = TAIWAN_PATHS.nodeCoords || {};
    const seenPairs = new Set();
    const edgeFromIds = Object.keys(BOARD.EDGES);
    for (let i = 0; i < edgeFromIds.length; i++) {
      const fromId = edgeFromIds[i];
      const edges = BOARD.EDGES[fromId] || [];
      for (let j = 0; j < edges.length; j++) {
        const edge = edges[j];
        const toId = edge.to;
        const fromCoord = coords[fromId];
        const toCoord = coords[toId];
        if (!fromCoord || !toCoord) continue;

        const pairKey = [fromId, toId].sort().join('--');
        const dirKey = `${fromId}->${toId}`;
        const revDirKey = `${toId}->${fromId}`;
        const isHighlighted =
          highlightSet.has(dirKey) || highlightSet.has(revDirKey);

        if (seenPairs.has(pairKey) && !isHighlighted) continue;
        seenPairs.add(pairKey);

        const kindClass =
          edge.kind === 'sea'
            ? 'route-sea'
            : edge.kind === 'branch'
              ? 'route-branch'
              : 'route-main';
        const line = svgEl('path', {
          class: `route-line ${kindClass}${isHighlighted ? ' is-highlighted' : ''}`,
          d: buildEdgePathD(fromCoord, toCoord, edge),
        });
        routesLayer.appendChild(line);
      }
    }

    // Visual sea/air routes (landing-only port & airport connections)
    const travelRoutes = BOARD.TRAVEL_ROUTES || [];
    for (let i = 0; i < travelRoutes.length; i++) {
      const tr = travelRoutes[i];
      const fromCoord = coords[tr.from];
      const toCoord = coords[tr.to];
      if (!fromCoord || !toCoord) continue;
      const pairKey = [tr.from, tr.to].sort().join('--');
      if (seenPairs.has(pairKey)) continue;
      seenPairs.add(pairKey);
      const kindClass = tr.kind === 'air' ? 'route-air' : 'route-sea';
      const line = svgEl('path', {
        class: `route-line ${kindClass}`,
        d: buildEdgePathD(fromCoord, toCoord, tr),
      });
      routesLayer.appendChild(line);
    }

    // 3. Render nodes, labels, prices, level badges, monopoly crowns
    nodesLayer.innerHTML = '';
    const nodeIds = Object.keys(BOARD.NODES);
    for (let i = 0; i < nodeIds.length; i++) {
      const nodeId = nodeIds[i];
      const node = BOARD.NODES[nodeId];
      const pos = coords[nodeId];
      if (!node || !pos) continue;

      const offset = LABEL_OFFSETS[nodeId] || { dx: 0, dy: 18 };
      const group = svgEl('g', { 'data-node-id': nodeId });

      if (node.type === 'property') {
        const prop = state && state.properties ? state.properties[nodeId] : null;
        const owner = prop && prop.ownerId ? playerById[prop.ownerId] : null;
        const region = BOARD.REGIONS[node.region];
        const fill = owner ? owner.color : region ? region.color : '#0d7c92';
        const isCompact =
          nodeId === 'hsinchu_county' ||
          nodeId === 'chiayi_county' ||
          nodeId === 'taipei';
        const pinRadius = isCompact ? 7 : 8.5;

        const pin = svgEl('circle', {
          class: 'node-pin',
          cx: pos.x,
          cy: pos.y,
          r: pinRadius,
          fill,
        });
        const title = svgEl('title');
        title.textContent = owner
          ? `${node.name}（${owner.name} • Lv.${prop.level}）`
          : `${node.name}（${formatMoney(node.price)}）`;
        pin.appendChild(title);
        group.appendChild(pin);

        const buildingScale = isCompact ? 0.78 : 0.92;
        const hasBuilding = Boolean(owner && prop && prop.level > 0);

        // Property buildings (LV.1 house, LV.2 twin houses, LV.3 Grand Hotel)
        if (hasBuilding) {
          const buildingGroup = svgEl('g', {
            class: 'map-building-wrap',
            transform: `translate(${pos.x}, ${pos.y - (pinRadius + 8)}) scale(${buildingScale})`,
          });
          buildingGroup.innerHTML = renderBuildingSvg(prop.level, owner.color);
          group.appendChild(buildingGroup);
        }

        // Monopoly crown (shifted above building roof when present)
        if (owner && State.hasRegionMonopoly(state, owner.id, node.region)) {
          const buildingClearance = hasBuilding
            ? (prop.level >= 3 ? 28 : 19) * buildingScale + 8
            : 0;
          const crown = svgEl('text', {
            class: 'monopoly-crown',
            x: pos.x,
            y: pos.y - pinRadius - 8 - buildingClearance,
          });
          crown.textContent = '👑';
          group.appendChild(crown);
        }

        // Label
        const label = svgEl('text', {
          class: 'node-label',
          x: pos.x + offset.dx,
          y: pos.y + offset.dy,
        });
        label.textContent = node.name.replace(/(縣|市)$/, '');
        group.appendChild(label);

        if (!owner) {
          const price = svgEl('text', {
            class: 'node-price',
            x: pos.x + offset.dx,
            y: pos.y + offset.dy + 11,
          });
          price.textContent = formatMoney(node.price);
          group.appendChild(price);
        }
      } else {
        const style = SPECIAL_STYLE[node.type] || {
          fill: '#0d7c92',
          text: '•',
          label: node.name,
        };
        const pin = svgEl('circle', {
          class: 'node-pin node-pin-special',
          cx: pos.x,
          cy: pos.y,
          r: 10,
          fill: style.fill,
        });
        const title = svgEl('title');
        title.textContent = node.name;
        pin.appendChild(title);
        group.appendChild(pin);

        const iconText = svgEl('text', {
          x: pos.x,
          y: pos.y + 3.5,
          fill: '#ffffff',
          'font-size': '10',
          'font-weight': '800',
          'text-anchor': 'middle',
          'pointer-events': 'none',
        });
        iconText.textContent = style.text;
        group.appendChild(iconText);

        const label = svgEl('text', {
          class: 'node-label',
          x: pos.x + offset.dx,
          y: pos.y + offset.dy,
          'font-size': '10',
        });
        label.textContent = style.label || node.name;
        group.appendChild(label);
      }

      if (state && state.roadblocks && state.roadblocks[nodeId]) {
        const rb = svgEl('text', {
          class: 'roadblock-badge',
          x: pos.x + 11,
          y: pos.y - 9,
          'font-size': '13',
          'text-anchor': 'middle',
        });
        rb.textContent = '🚧';
        group.appendChild(rb);
      }

      nodesLayer.appendChild(group);
    }

    // 4. Render / update player tokens with auto-stagger offsets
    const alivePlayers = (state && state.players ? state.players : []).filter(
      (p) => !p.bankrupt
    );
    const byNode = {};
    for (let i = 0; i < alivePlayers.length; i++) {
      const p = alivePlayers[i];
      byNode[p.nodeId] = byNode[p.nodeId] || [];
      byNode[p.nodeId].push(p);
    }

    const activeTokenIds = new Set();
    const occupiedNodeIds = Object.keys(byNode);
    for (let i = 0; i < occupiedNodeIds.length; i++) {
      const nid = occupiedNodeIds[i];
      const base = coords[nid];
      if (!base) continue;
      const group = byNode[nid];
      const n = group.length;

      for (let j = 0; j < n; j++) {
        const p = group[j];
        activeTokenIds.add(p.id);
        let ox = 0;
        let oy = 0;
        if (n === 2) {
          ox = j === 0 ? -12 : 12;
          oy = -4;
        } else if (n === 3) {
          const angle = -Math.PI / 2 + (j * 2 * Math.PI) / 3;
          ox = Math.cos(angle) * 14;
          oy = Math.sin(angle) * 14;
        } else if (n >= 4) {
          ox = j % 2 === 0 ? -12 : 12;
          oy = j < 2 ? -12 : 12;
        }

        const tx = base.x + ox;
        const ty = base.y + oy;

        const ch = getCharacter(p.token);
        let tokenEl = tokensLayer.querySelector(
          `[data-player-id="${p.id}"]`
        );
        if (!tokenEl) {
          tokenEl = svgEl('g', {
            class: 'player-token',
            'data-player-id': p.id,
            'data-token-id': ch.id,
          });
          const inner = svgEl('g', {
            class: 'player-token-inner',
          });
          const ring = svgEl('circle', {
            cx: 0,
            cy: 0,
            r: 15,
            fill: p.color,
            stroke: '#ffffff',
            'stroke-width': 2.5,
          });
          const avatarSvg = svgEl('svg', {
            viewBox: '0 0 64 64',
            x: -13,
            y: -13,
            width: 26,
            height: 26,
          });
          avatarSvg.innerHTML = ch.svgBody;
          inner.appendChild(ring);
          inner.appendChild(avatarSvg);
          tokenEl.appendChild(inner);
          tokensLayer.appendChild(tokenEl);
        } else {
          const ring = tokenEl.querySelector('circle');
          if (ring) ring.setAttribute('fill', p.color);
          if (tokenEl.getAttribute('data-token-id') !== ch.id) {
            const avatarSvg = tokenEl.querySelector('svg');
            if (avatarSvg) avatarSvg.innerHTML = ch.svgBody;
            tokenEl.setAttribute('data-token-id', ch.id);
          }
        }

        tokenEl.setAttribute('data-node-id', p.nodeId);
        tokenEl.setAttribute('transform', `translate(${tx}, ${ty})`);
        tokenEl.classList.toggle(
          'is-active',
          Boolean(activePlayer && activePlayer.id === p.id)
        );
        tokenEl.classList.toggle(
          'is-moving',
          Boolean(opts.movingPlayerId && opts.movingPlayerId === p.id)
        );
      }
    }

    // Remove tokens for bankrupt players
    const existingTokens = tokensLayer.querySelectorAll('.player-token');
    for (let i = 0; i < existingTokens.length; i++) {
      const pid = existingTokens[i].getAttribute('data-player-id');
      if (!activeTokenIds.has(pid)) {
        existingTokens[i].remove();
      }
    }
  }

  function renderSetupRows(count) {
    const list = document.getElementById('setup-players-list');
    if (!list) return;

    const defaultNames = new Set(
      CHARACTERS.map((c) => c.name).concat(['玩家 1', '玩家 2', '玩家 3', '玩家 4'])
    );

    const existing = list.querySelectorAll('.setup-player-row');
    const saved = [];
    for (let i = 0; i < existing.length; i++) {
      const row = existing[i];
      const nameInput = row.querySelector('input[type="text"]');
      const colorInput = row.querySelector('input[type="color"]');
      const activeCharBtn = row.querySelector('.char-pick-btn.is-selected');
      const fallbackPreset = DEFAULT_PLAYERS[i] || DEFAULT_PLAYERS[0];
      saved.push({
        name: nameInput ? nameInput.value : fallbackPreset.name,
        color: colorInput ? colorInput.value : fallbackPreset.color,
        token: activeCharBtn
          ? activeCharBtn.getAttribute('data-char-id')
          : fallbackPreset.token,
      });
    }

    list.innerHTML = '';
    for (let i = 0; i < count; i++) {
      const preset = saved[i] || DEFAULT_PLAYERS[i] || DEFAULT_PLAYERS[0];
      const selectedChar = getCharacter(preset.token);
      const row = document.createElement('div');
      row.className = 'setup-player-row';
      row.setAttribute('data-selected-char', selectedChar.id);

      const pickerHtml = CHARACTERS.map((ch) => {
        const isSelected = ch.id === selectedChar.id;
        return `
          <button
            type="button"
            class="char-pick-btn${isSelected ? ' is-selected' : ''}"
            data-char-id="${escapeHtml(ch.id)}"
            aria-pressed="${isSelected ? 'true' : 'false'}"
          >
            <span class="char-pick-avatar">${renderCharacterAvatar(ch.id, { className: 'char-pick-svg', size: 38 })}</span>
            <span class="char-pick-name">${escapeHtml(ch.name)}</span>
          </button>
        `;
      }).join('');

      row.innerHTML = `
        <div class="setup-player-top">
          <span class="setup-player-tag">P${i + 1}</span>
          <input type="text" maxlength="12" value="${escapeHtml(preset.name)}" aria-label="玩家 ${i + 1} 名稱" placeholder="${escapeHtml(selectedChar.name)}" />
          <input type="color" value="${escapeHtml(preset.color)}" aria-label="玩家 ${i + 1} 代表色" />
        </div>
        <div class="setup-char-picker" role="group" aria-label="玩家 ${i + 1} Q版角色選擇">
          ${pickerHtml}
        </div>
      `;

      const nameInput = row.querySelector('input[type="text"]');
      const charBtns = row.querySelectorAll('.char-pick-btn');
      for (let b = 0; b < charBtns.length; b++) {
        charBtns[b].addEventListener('click', () => {
          const pickedId = charBtns[b].getAttribute('data-char-id');
          const pickedChar = getCharacter(pickedId);
          row.setAttribute('data-selected-char', pickedChar.id);
          for (let k = 0; k < charBtns.length; k++) {
            const active = charBtns[k] === charBtns[b];
            charBtns[k].classList.toggle('is-selected', active);
            charBtns[k].setAttribute('aria-pressed', active ? 'true' : 'false');
          }
          if (nameInput) {
            const curVal = nameInput.value.trim();
            if (!curVal || defaultNames.has(curVal)) {
              nameInput.value = pickedChar.name;
            }
            nameInput.placeholder = pickedChar.name;
          }
        });
      }

      list.appendChild(row);
    }
  }

  function readSetupConfigs() {
    const list = document.getElementById('setup-players-list');
    if (!list) return DEFAULT_PLAYERS.slice(0, 2);

    const rows = list.querySelectorAll('.setup-player-row');
    const configs = [];
    for (let i = 0; i < rows.length; i++) {
      const row = rows[i];
      const fallbackPreset = DEFAULT_PLAYERS[i] || DEFAULT_PLAYERS[0];
      const nameInput = row.querySelector('input[type="text"]');
      const colorInput = row.querySelector('input[type="color"]');
      const activeCharBtn = row.querySelector('.char-pick-btn.is-selected');
      const tokenId = activeCharBtn
        ? activeCharBtn.getAttribute('data-char-id')
        : row.getAttribute('data-selected-char') || fallbackPreset.token;
      const pickedChar = getCharacter(tokenId);
      const rawName = nameInput ? nameInput.value.trim() : '';
      configs.push({
        id: `p${i + 1}`,
        name: rawName || pickedChar.name,
        color: colorInput ? colorInput.value : fallbackPreset.color,
        token: pickedChar.id,
      });
    }
    return configs;
  }

  // Taiwanese traditional die pip layout (64x64 viewBox): 1 (enlarged) and 4 are red; 2/3/5/6 are dark charcoal
  const DIE_PIPS = {
    1: [{ cx: 32, cy: 32, r: 8.5, isRed: true }],
    2: [
      { cx: 19, cy: 19, r: 5.5, isRed: false },
      { cx: 45, cy: 45, r: 5.5, isRed: false },
    ],
    3: [
      { cx: 19, cy: 19, r: 5.5, isRed: false },
      { cx: 32, cy: 32, r: 5.5, isRed: false },
      { cx: 45, cy: 45, r: 5.5, isRed: false },
    ],
    4: [
      { cx: 19, cy: 19, r: 5.5, isRed: true },
      { cx: 45, cy: 19, r: 5.5, isRed: true },
      { cx: 19, cy: 45, r: 5.5, isRed: true },
      { cx: 45, cy: 45, r: 5.5, isRed: true },
    ],
    5: [
      { cx: 19, cy: 19, r: 5.5, isRed: false },
      { cx: 45, cy: 19, r: 5.5, isRed: false },
      { cx: 32, cy: 32, r: 5.5, isRed: false },
      { cx: 19, cy: 45, r: 5.5, isRed: false },
      { cx: 45, cy: 45, r: 5.5, isRed: false },
    ],
    6: [
      { cx: 19, cy: 16.5, r: 5.2, isRed: false },
      { cx: 45, cy: 16.5, r: 5.2, isRed: false },
      { cx: 19, cy: 32, r: 5.2, isRed: false },
      { cx: 45, cy: 32, r: 5.2, isRed: false },
      { cx: 19, cy: 47.5, r: 5.2, isRed: false },
      { cx: 45, cy: 47.5, r: 5.2, isRed: false },
    ],
  };

  function isValidDieValue(value) {
    return typeof value === 'number' && Number.isInteger(value) && value >= 1 && value <= 6;
  }

  function renderDieSvg(value) {
    const face = isValidDieValue(value) ? value : 1;
    const pips = DIE_PIPS[face] || DIE_PIPS[1];
    const pipsHtml = pips
      .map((pip) => {
        const fill = pip.isRed ? '#dc2626' : '#1e293b';
        const rim = pip.isRed ? '#991b1b' : '#0f172a';
        return `<circle cx="${pip.cx}" cy="${pip.cy}" r="${pip.r}" fill="${fill}" stroke="${rim}" stroke-width="0.9"/><circle cx="${(pip.cx - pip.r * 0.28).toFixed(1)}" cy="${(pip.cy - pip.r * 0.28).toFixed(1)}" r="${(pip.r * 0.22).toFixed(1)}" fill="#ffffff" opacity="0.28"/>`;
      })
      .join('');

    return `<svg class="die-svg" viewBox="0 0 64 64" aria-hidden="true" focusable="false"><rect x="2" y="2" width="60" height="60" rx="13" fill="#d7e1e8" stroke="#9fb3c2" stroke-width="2"/><rect x="3.5" y="2.5" width="57" height="55" rx="11.5" fill="#fbfdff" stroke="#ffffff" stroke-width="1.5"/><rect x="6.5" y="6.5" width="51" height="48" rx="9" fill="#f3f7fa" opacity="0.72"/><circle cx="32" cy="31" r="24" fill="#e9f0f5" opacity="0.32"/><path d="M12 7 H52" stroke="#ffffff" stroke-width="2" stroke-linecap="round" opacity="0.9"/>${pipsHtml}</svg>`;
  }

  function renderDieFace(value, opts) {
    const options = opts || {};
    const valid = isValidDieValue(value);
    const isIdle = Boolean(options.idle || !valid);
    const cls = ['die-face'];
    if (options.extraClass) cls.push(options.extraClass);
    if (options.rolling) cls.push('is-rolling');
    if (isIdle && !options.rolling) cls.push('is-idle');
    const ariaLabel = valid && !options.idle ? `骰子 ${value} 點` : '待擲骰子';
    const dataVal = valid ? String(value) : '';
    return `<span class="${cls.join(' ')}" role="img" aria-label="${escapeHtml(ariaLabel)}" data-die-value="${dataVal}">${renderDieSvg(valid ? value : 1)}</span>`;
  }

  function updateDieFace(el, value, opts) {
    if (!el) return;
    const options = opts || {};
    const valid = isValidDieValue(value);
    const isIdle = Boolean(options.idle || !valid);
    el.innerHTML = renderDieSvg(valid ? value : 1);
    el.setAttribute('data-die-value', valid ? String(value) : '');
    el.setAttribute('aria-label', valid && !options.idle ? `骰子 ${value} 點` : '待擲骰子');
    el.classList.toggle('is-rolling', Boolean(options.rolling));
    el.classList.toggle('is-idle', isIdle && !options.rolling);
  }

  function buildSetupParticipants(totalCount, humanConfigs) {
    const clampedTotal = Math.max(2, Math.min(4, Math.floor(Number(totalCount) || 2)));
    const sourceHumans = Array.isArray(humanConfigs) ? humanConfigs : [];
    const humans = sourceHumans.slice(0, clampedTotal).map((cfg, idx) => {
      const fallback = DEFAULT_PLAYERS[idx] || DEFAULT_PLAYERS[0];
      const ch = getCharacter(cfg && cfg.token ? cfg.token : fallback.token);
      const rawName = cfg && cfg.name ? String(cfg.name).trim() : '';
      return {
        id: `p${idx + 1}`,
        name: rawName || ch.name,
        color: cfg && cfg.color ? cfg.color : fallback.color,
        token: ch.id,
        isCpu: false,
      };
    });

    const usedTokens = new Set(humans.map((h) => h.token));
    const availableChars = CHARACTERS.filter((ch) => !usedTokens.has(ch.id));
    const neededCpus = Math.max(0, clampedTotal - humans.length);
    const cpus = [];

    for (let i = 0; i < neededCpus; i++) {
      const ch = availableChars[i] || CHARACTERS[(humans.length + i) % CHARACTERS.length];
      cpus.push({
        id: `p${humans.length + i + 1}`,
        name: `電腦•${ch.name}`,
        color: ch.color,
        token: ch.id,
        isCpu: true,
      });
    }

    return humans.concat(cpus);
  }

  function renderHumanCountButtons(totalCount, selectedHumanCount) {
    const clampedTotal = Math.max(2, Math.min(4, Math.floor(Number(totalCount) || 2)));
    const clampedHuman = Math.max(
      1,
      Math.min(clampedTotal, Math.floor(Number(selectedHumanCount) || 1))
    );
    const cpuCount = clampedTotal - clampedHuman;

    const group = document.getElementById('human-count-group');
    if (group) {
      group.style.setProperty('--human-count-cols', String(clampedTotal));
      let html = '';
      for (let n = 1; n <= clampedTotal; n++) {
        const isActive = n === clampedHuman;
        html += `<button type="button" class="count-btn${isActive ? ' active' : ''}" data-human-count="${n}" aria-pressed="${isActive ? 'true' : 'false'}">${n} 人</button>`;
      }
      group.innerHTML = html;
    }

    const hint = document.getElementById('setup-summary-hint');
    if (hint) {
      hint.textContent =
        cpuCount > 0
          ? `真人 ${clampedHuman} 位 ＋ 電腦 ${cpuCount} 位（自動分配未選角色）`
          : `真人 ${clampedHuman} 位（全真人同樂對戰）`;
    }

    return clampedHuman;
  }

  function showOrderModal(participants, callbacks) {
    const orderModal = document.getElementById('order-modal');
    const setupModal = document.getElementById('setup-modal');
    const gameApp = document.getElementById('game-app');
    if (!orderModal) return;

    const list = Array.isArray(participants) ? participants : [];
    const cb = callbacks || {};

    const contendersHtml = list
      .map((p, idx) => {
        const ch = getCharacter(p.token);
        const typeBadge = p.isCpu
          ? '<span class="cpu-pill">🤖 電腦</span>'
          : '<span class="human-pill">👤 真人</span>';
        return `
          <div class="order-contender" data-order-index="${idx}">
            <div class="order-die-wrap">
              ${renderDieFace(null, { idle: true })}
            </div>
            <div class="order-avatar-ring" style="border-color:${escapeHtml(p.color)};background:${escapeHtml(ch.bg)}">
              ${renderCharacterAvatar(p.token, { className: 'order-avatar-svg', size: 68 })}
            </div>
            <div class="order-contender-name">${escapeHtml(p.name)}</div>
            ${typeBadge}
            <div class="order-rank-badge" data-order-rank>待擲骰</div>
          </div>
        `;
      })
      .join('');

    orderModal.innerHTML = `
      <div class="modal-card order-card">
        <header class="order-header">
          <span class="setup-badge" aria-hidden="true">🎲 決定順序</span>
          <h2 id="order-title" class="setup-title">擲骰決定出手順序</h2>
          <p id="order-subtitle" class="setup-subtitle" aria-live="polite">按下「開始」後每人頭上的骰子同時轉動，點數必定不重複，最大者先手出發！</p>
        </header>
        <div class="order-participants-row" style="--contender-count:${list.length}">
          ${contendersHtml}
        </div>
        <div class="order-footer">
          <button type="button" class="btn btn-secondary" data-action="order-back">← 返回設定</button>
          <button type="button" class="btn btn-primary btn-lg" data-action="order-roll">🎲 開始</button>
          <button type="button" class="btn btn-primary btn-lg hidden" data-action="order-confirm">開始環島之旅 ▸</button>
        </div>
      </div>
    `;

    if (setupModal) {
      setupModal.classList.add('hidden');
      setupModal.setAttribute('aria-hidden', 'true');
    }
    if (gameApp) {
      gameApp.classList.add('hidden');
      gameApp.setAttribute('aria-hidden', 'true');
    }
    orderModal.classList.remove('hidden');
    orderModal.setAttribute('aria-hidden', 'false');

    const backBtn = orderModal.querySelector('[data-action="order-back"]');
    const rollBtn = orderModal.querySelector('[data-action="order-roll"]');
    const confirmBtn = orderModal.querySelector('[data-action="order-confirm"]');

    if (backBtn) {
      backBtn.addEventListener('click', () => {
        if (typeof cb.onBack === 'function') cb.onBack();
      });
    }
    if (rollBtn) {
      rollBtn.addEventListener('click', () => {
        rollBtn.disabled = true;
        if (backBtn) backBtn.disabled = true;
        if (typeof cb.onRollStart === 'function') cb.onRollStart();
      });
      if (typeof rollBtn.focus === 'function') rollBtn.focus();
    }
    if (confirmBtn) {
      confirmBtn.addEventListener('click', () => {
        if (typeof cb.onConfirmStart === 'function') cb.onConfirmStart();
      });
    }
  }

  function revealOrderResults(orderResult) {
    const orderModal = document.getElementById('order-modal');
    if (!orderModal || !orderResult || !Array.isArray(orderResult.entries)) return;

    const cards = orderModal.querySelectorAll('.order-contender');
    for (let i = 0; i < orderResult.entries.length; i++) {
      const entry = orderResult.entries[i];
      const card = cards[i];
      if (!card) continue;
      const dieEl = card.querySelector('.die-face');
      updateDieFace(dieEl, entry.orderRoll, { rolling: false, idle: false });
      const rankEl = card.querySelector('[data-order-rank]');
      if (rankEl) {
        rankEl.textContent =
          entry.rank === 1 ? '👑 第 1 順位' : `第 ${entry.rank} 順位`;
      }
      card.classList.toggle('is-first', entry.rank === 1);
    }

    const subtitle = orderModal.querySelector('#order-subtitle');
    if (subtitle && Array.isArray(orderResult.orderedConfigs) && orderResult.orderedConfigs[0]) {
      const first = orderResult.orderedConfigs[0];
      subtitle.textContent = `順序決定完成！${first.name} 擲出 ${first.orderRoll} 點，取得第 1 順位先手出發！`;
    }

    const rollBtn = orderModal.querySelector('[data-action="order-roll"]');
    const backBtn = orderModal.querySelector('[data-action="order-back"]');
    const confirmBtn = orderModal.querySelector('[data-action="order-confirm"]');
    if (rollBtn) rollBtn.classList.add('hidden');
    if (backBtn) backBtn.disabled = false;
    if (confirmBtn) {
      confirmBtn.classList.remove('hidden');
      if (typeof confirmBtn.focus === 'function') confirmBtn.focus();
    }
  }

  function hideOrderModal() {
    const orderModal = document.getElementById('order-modal');
    if (!orderModal) return;
    orderModal.classList.add('hidden');
    orderModal.setAttribute('aria-hidden', 'true');
    orderModal.innerHTML = '';
  }

  function showSetup() {
    const setupModal = document.getElementById('setup-modal');
    const gameApp = document.getElementById('game-app');
    currentActiveIsCpu = false;
    hideOrderModal();
    if (setupModal) {
      setupModal.classList.remove('hidden');
      setupModal.setAttribute('aria-hidden', 'false');
    }
    if (gameApp) {
      gameApp.classList.add('hidden');
      gameApp.setAttribute('aria-hidden', 'true');
    }
  }

  function showGameApp() {
    const setupModal = document.getElementById('setup-modal');
    const gameApp = document.getElementById('game-app');
    hideOrderModal();
    if (setupModal) {
      setupModal.classList.add('hidden');
      setupModal.setAttribute('aria-hidden', 'true');
    }
    if (gameApp) {
      gameApp.classList.remove('hidden');
      gameApp.setAttribute('aria-hidden', 'false');
    }
  }

  function syncCpuTabLock(container, locked) {
    if (!container || typeof container.querySelectorAll !== 'function') return;
    const controls = container.querySelectorAll('button:not([data-action="restart"]), select');
    for (let i = 0; i < controls.length; i++) {
      if (locked) {
        if (typeof controls[i].setAttribute === 'function') {
          controls[i].setAttribute('tabindex', '-1');
        }
      } else if (typeof controls[i].removeAttribute === 'function') {
        controls[i].removeAttribute('tabindex');
      }
    }
  }

  function renderSidebar(state, callbacks, uiFlags) {
    const { BOARD, State } = getDeps();
    if (!BOARD || !State || !state) return;

    const cb = callbacks || {};
    const flags = uiFlags || {};
    const activePlayer = state.players[state.activePlayerIndex];
    const currentNode = activePlayer ? BOARD.NODES[activePlayer.nodeId] : null;

    // 1. Turn panel
    const turnPanel = document.getElementById('turn-panel');
    if (turnPanel && activePlayer) {
      currentActiveIsCpu = Boolean(activePlayer.isCpu && state.phase !== 'GAME_OVER');
      turnPanel.classList.toggle('is-cpu-acting', currentActiveIsCpu);

      const dice = state.lastDice || { die1: null, die2: null, total: null, usedDouble: false };
      const showTwoDice = Boolean(
        dice.usedDouble ||
          dice.die2 != null ||
          (state.phase === 'READY' && !activePlayer.islandStay && activePlayer.doubleDiceTurns > 0)
      );
      const die1Display =
        flags.isRolling && flags.rollingDie1 != null ? flags.rollingDie1 : dice.die1;
      const die2Display =
        flags.isRolling && flags.rollingDie2 != null ? flags.rollingDie2 : dice.die2;
      const die1Html = renderDieFace(die1Display, {
        rolling: Boolean(flags.isRolling),
        idle: !flags.isRolling && !isValidDieValue(die1Display),
      });
      const die2Html = renderDieFace(die2Display, {
        rolling: Boolean(flags.isRolling),
        idle: !flags.isRolling && !isValidDieValue(die2Display),
      });
      const totalHtml =
        dice.total != null && !flags.isRolling
          ? `<span class="dice-total">前進 ${dice.total} 格</span>`
          : `<span class="dice-total">第 ${state.turnNumber} 回合</span>`;

      const items = activePlayer.items || { chooseDice: 0, roadblock: 0 };
      const buffHtml =
        activePlayer.doubleDiceTurns > 0
          ? `<span class="buff-badge">🎲 雙骰剩餘 ${activePlayer.doubleDiceTurns} 回合</span>`
          : '';
      const canUseChoose =
        state.phase === 'READY' &&
        !activePlayer.inJail &&
        !activePlayer.islandStay &&
        !flags.isBusy &&
        items.chooseDice > 0;
      const canUseRoadblock =
        state.phase === 'READY' &&
        !flags.isBusy &&
        items.roadblock > 0;

      const itemsToolbarHtml =
        buffHtml || items.chooseDice > 0 || items.roadblock > 0
          ? `
            <div class="item-toolbar">
              ${buffHtml}
              ${
                items.chooseDice > 0
                  ? `<button type="button" class="btn-item" data-action="use-choose-dice"${canUseChoose ? '' : ' disabled'}>🎯 自選點數 ×${items.chooseDice}</button>`
                  : ''
              }
              ${
                items.roadblock > 0
                  ? `<button type="button" class="btn-item" data-action="use-roadblock"${canUseRoadblock ? '' : ' disabled'}>🚧 放柵欄 ×${items.roadblock}</button>`
                  : ''
              }
            </div>
          `
          : '';

      let primaryActionHtml = '';
      if (state.phase === 'READY' && activePlayer.islandStay) {
        const islandNode = BOARD.NODES[activePlayer.islandStay];
        const islandName = islandNode ? islandNode.name : '離島';
        primaryActionHtml = `
          <button type="button" class="btn btn-primary btn-lg" data-action="spin-wheel"${flags.isBusy ? ' disabled' : ''}>
            🎡 轉動${escapeHtml(islandName)}轉盤
          </button>
        `;
      } else if (state.phase === 'READY' && activePlayer.inJail) {
        const canBail = activePlayer.cash >= State.CONFIG.bailCost;
        primaryActionHtml = `
          <button type="button" class="btn btn-primary" data-action="pay-bail"${canBail ? '' : ' disabled'}>
            付 ${formatMoney(State.CONFIG.bailCost)} 保釋並擲骰
          </button>
          <button type="button" class="btn btn-secondary" data-action="skip-jail">
            留置一回合（免費）
          </button>
        `;
      } else if (state.phase === 'READY') {
        primaryActionHtml = `
          <button type="button" class="btn btn-primary btn-lg" data-action="roll"${flags.isBusy ? ' disabled' : ''}>
            🎲 擲骰子${activePlayer.doubleDiceTurns > 0 ? '（雙骰）' : ''}
          </button>
        `;
      } else if (state.phase === 'MOVING') {
        primaryActionHtml = `
          <button type="button" class="btn btn-primary btn-lg" disabled>
            移動中…（剩 ${state.stepsRemaining} 步）
          </button>
        `;
      } else if (state.phase === 'WAITING_CHOICE') {
        primaryActionHtml = `
          <button type="button" class="btn btn-primary" data-action="open-choice">
            選擇前進路線
          </button>
        `;
      } else if (state.phase === 'DEBT') {
        primaryActionHtml = `
          <button type="button" class="btn btn-danger" data-action="open-debt">
            處理待清償債務
          </button>
        `;
      } else if (state.phase === 'GAME_OVER') {
        primaryActionHtml = `
          <button type="button" class="btn btn-primary btn-lg" data-action="restart">
            再玩一局
          </button>
        `;
      }

      const locName = currentNode ? currentNode.name : '未知';
      const activeChar = getCharacter(activePlayer.token);
      const cpuBadgeHtml = activePlayer.isCpu
        ? '<span class="cpu-pill">🤖 電腦</span>'
        : '';
      const cpuStatusSuffix = !currentActiveIsCpu
        ? ''
        : flags.isRolling
          ? '（擲骰中）'
          : state.phase === 'MOVING'
            ? '（移動中）'
            : '（自動操作）';
      turnPanel.innerHTML = `
        <div class="turn-header-bar">
          <span class="turn-round-pill">第 ${state.turnNumber} 回合</span>
          <span class="turn-player-pill" style="color:${escapeHtml(activePlayer.color)}">輪到：${escapeHtml(activePlayer.name)}${cpuStatusSuffix}</span>
        </div>
        <div class="dice-stage">
          <div class="dice-row" style="display:flex;gap:8px;align-items:center;">
            ${die1Html}
            ${showTwoDice ? die2Html : ''}
          </div>
          ${totalHtml}
        </div>
        <div class="active-avatar-showcase" style="--player-color:${escapeHtml(activePlayer.color)};border-color:${escapeHtml(activePlayer.color)}">
          <div class="active-avatar-portrait" style="border-color:${escapeHtml(activePlayer.color)};background:${escapeHtml(activeChar.bg)}">
            ${renderCharacterAvatar(activePlayer.token, { className: 'active-avatar-svg', size: 88 })}
          </div>
          <div class="active-avatar-details">
            <div class="active-avatar-title-row">
              <span class="active-player-name">${escapeHtml(activePlayer.name)}</span>
              ${cpuBadgeHtml}
              <span class="active-char-tag">${escapeHtml(activeChar.name)}</span>
            </div>
            <span class="active-char-epithet">${escapeHtml(activeChar.title)}</span>
            <span class="active-player-sub">📍 ${escapeHtml(locName)} • 💰 ${formatMoney(activePlayer.cash)}</span>
          </div>
        </div>
        ${itemsToolbarHtml}
        <div class="turn-actions">
          ${primaryActionHtml}
          <div class="turn-actions-row">
            <button type="button" class="btn btn-secondary" data-action="view-properties">我的土地清單</button>
          </div>
        </div>
      `;
      syncCpuTabLock(turnPanel, currentActiveIsCpu);

      const bind = (selector, fn) => {
        const btn = turnPanel.querySelector(selector);
        if (btn && typeof fn === 'function') {
          btn.addEventListener('click', fn);
        }
      };
      bind('[data-action="roll"]', cb.onRoll);
      bind('[data-action="spin-wheel"]', cb.onSpinWheel);
      bind('[data-action="use-choose-dice"]', cb.onUseChooseDice);
      bind('[data-action="use-roadblock"]', cb.onUseRoadblock);
      bind('[data-action="pay-bail"]', cb.onPayBail);
      bind('[data-action="skip-jail"]', cb.onSkipJail);
      bind('[data-action="open-choice"]', cb.onOpenChoice);
      bind('[data-action="open-debt"]', cb.onOpenDebt);
      bind('[data-action="view-properties"]', cb.onViewProperties);
      bind('[data-action="restart"]', cb.onRestart);
    }

    // 2. Players list
    const playersList = document.getElementById('players-list');
    if (playersList) {
      const propIds = Object.keys(state.properties);
      playersList.innerHTML = state.players
        .map((p) => {
          const ownedCount = propIds.filter(
            (id) => state.properties[id].ownerId === p.id
          ).length;
          const netWorth = State.calcPlayerNetWorth(state, p.id);
          const isActive = activePlayer && activePlayer.id === p.id;
          const pills = [];
          if (p.isCpu) pills.push('<span class="cpu-pill">🤖 電腦</span>');
          if (p.bankrupt) pills.push('<span class="player-status-pill">破產</span>');
          if (!p.bankrupt && p.inJail)
            pills.push('<span class="player-status-pill jail">留置中</span>');
          if (!p.bankrupt && p.islandStay)
            pills.push('<span class="player-status-pill" style="background:#ede9fe;color:#5b21b6;">離島停留</span>');

          const pItems = p.items || { chooseDice: 0, roadblock: 0 };
          const miniParts = [];
          if (pItems.chooseDice > 0) miniParts.push(`🎯×${pItems.chooseDice}`);
          if (pItems.roadblock > 0) miniParts.push(`🚧×${pItems.roadblock}`);
          if (p.doubleDiceTurns > 0) miniParts.push(`🎲雙骰${p.doubleDiceTurns}回`);
          const miniHtml =
            miniParts.length > 0
              ? `<div class="player-items-mini">${miniParts.join(' • ')}</div>`
              : '';

          return `
            <div class="player-card${isActive ? ' is-active' : ''}${p.bankrupt ? ' is-bankrupt' : ''}">
              <div class="player-card-swatch" style="border-color:${escapeHtml(p.color)};background:${escapeHtml(getCharacter(p.token).bg)}">${renderCharacterAvatar(p.token, { className: 'player-card-avatar-svg', size: 34 })}</div>
              <div class="player-card-info">
                <div class="player-card-name">
                  <span>${escapeHtml(p.name)}</span>
                  ${pills.join('')}
                </div>
                <div class="player-card-stats">地產 ${ownedCount} 處 • 總資產 ${formatMoney(netWorth)}</div>
                ${miniHtml}
              </div>
              <div class="player-card-cash">${formatMoney(p.cash)}</div>
            </div>
          `;
        })
        .join('');
    }

    // 3. Event log (newest first)
    const eventLog = document.getElementById('event-log');
    if (eventLog) {
      const entries = (state.log || []).slice(-40).reverse();
      if (entries.length === 0) {
        eventLog.innerHTML = '<li>環島之旅即將展開，請擲骰出發！</li>';
      } else {
        eventLog.innerHTML = entries
          .map((line) => `<li>${escapeHtml(line)}</li>`)
          .join('');
      }
    }
  }

  let modalDismissCleanup = null;
  let wheelSpinTimer = null;
  let currentActiveIsCpu = false;

  function openModal(titleId, innerHtml, options) {
    const modal = document.getElementById('action-modal');
    const app = document.getElementById('game-app');
    const setupModal = document.getElementById('setup-modal');
    if (!modal) return;
    if (modalDismissCleanup) {
      modalDismissCleanup();
      modalDismissCleanup = null;
    }
    if (wheelSpinTimer) {
      clearTimeout(wheelSpinTimer);
      wheelSpinTimer = null;
    }
    modal.innerHTML = `<div class="modal-card">${innerHtml}</div>`;
    modal.setAttribute('aria-labelledby', titleId);
    modal.setAttribute('aria-hidden', 'false');
    modal.classList.remove('hidden');
    const cpuLocked = Boolean(currentActiveIsCpu && !(options && options.dismissible));
    modal.classList.toggle('is-cpu-acting', cpuLocked);
    syncCpuTabLock(modal, cpuLocked);
    if (app) app.setAttribute('inert', '');
    if (setupModal && !setupModal.classList.contains('hidden')) {
      setupModal.setAttribute('inert', '');
    }

    if (options && options.dismissible) {
      const handleKeyDown = (e) => {
        if (e.key === 'Escape') {
          closeModal();
          if (typeof options.onDismiss === 'function') options.onDismiss();
        }
      };
      const handleBackdrop = (e) => {
        if (e.target === modal) {
          closeModal();
          if (typeof options.onDismiss === 'function') options.onDismiss();
        }
      };
      document.addEventListener('keydown', handleKeyDown);
      modal.addEventListener('click', handleBackdrop);
      modalDismissCleanup = () => {
        document.removeEventListener('keydown', handleKeyDown);
        modal.removeEventListener('click', handleBackdrop);
      };
    }

    if (!cpuLocked) {
      const firstBtn = modal.querySelector('button:not(:disabled)');
      if (firstBtn && typeof firstBtn.focus === 'function') {
        firstBtn.focus();
      }
    }
  }

  function closeModal() {
    const modal = document.getElementById('action-modal');
    const app = document.getElementById('game-app');
    const setupModal = document.getElementById('setup-modal');
    if (modalDismissCleanup) {
      modalDismissCleanup();
      modalDismissCleanup = null;
    }
    if (wheelSpinTimer) {
      clearTimeout(wheelSpinTimer);
      wheelSpinTimer = null;
    }
    if (!modal) return;
    modal.classList.add('hidden');
    modal.classList.remove('is-cpu-acting');
    modal.setAttribute('aria-hidden', 'true');
    modal.removeAttribute('aria-labelledby');
    modal.innerHTML = '';
    if (app) app.removeAttribute('inert');
    if (setupModal) setupModal.removeAttribute('inert');
  }

  function isModalOpen() {
    const modal = document.getElementById('action-modal');
    return Boolean(modal && !modal.classList.contains('hidden'));
  }

  function showJunctionModal(state, options, onChoose) {
    const { BOARD } = getDeps();
    const player = state.players[state.activePlayerIndex];
    const currentNode = BOARD.NODES[player.nodeId];
    const titleId = 'modal-title-junction';

    const kindLabel = (kind) => {
      if (kind === 'sea') return '船/機航線';
      if (kind === 'branch') return '中橫支線';
      return '環島主線';
    };

    const buttonsHtml = options
      .map((opt) => {
        const fareText =
          opt.cost > 0 ? `票價 ${formatMoney(opt.cost)}` : '免費';
        const note = opt.affordable ? '' : '（現金不足）';
        return `
          <button
            type="button"
            class="btn ${opt.affordable ? 'btn-primary' : 'btn-secondary'}"
            data-choice="${escapeHtml(opt.to)}"
            ${opt.affordable ? '' : 'disabled'}
            style="width:100%;justify-content:space-between;"
          >
            <span>${escapeHtml(opt.label)}${note}</span>
            <span style="font-size:0.82rem;opacity:0.9;">${kindLabel(opt.kind)} • ${fareText}</span>
          </button>
        `;
      })
      .join('');

    openModal(
      titleId,
      `
        <h2 id="${titleId}" class="modal-title">岔路選擇：${escapeHtml(currentNode.name)}</h2>
        <p class="modal-desc">${escapeHtml(player.name)} 目前剩餘 <strong>${state.stepsRemaining}</strong> 步，請選擇接下來的路線：</p>
        <div style="display:flex;flex-direction:column;gap:10px;">
          ${buttonsHtml}
        </div>
      `
    );

    const modal = document.getElementById('action-modal');
    const btns = modal.querySelectorAll('[data-choice]');
    for (let i = 0; i < btns.length; i++) {
      btns[i].addEventListener('click', () => {
        const targetId = btns[i].getAttribute('data-choice');
        closeModal();
        if (typeof onChoose === 'function') onChoose(targetId);
      });
    }
  }

  function showBuyModal(state, node, canAfford, onBuy, onSkip) {
    const { BOARD } = getDeps();
    const region = BOARD.REGIONS[node.region];
    const player = state.players[state.activePlayerIndex];
    const titleId = 'modal-title-buy';

    const rentsHtml = node.rents
      .map(
        (r, idx) =>
          `<tr><td>Lv.${idx} ${BOARD.LEVEL_LABELS[idx]}</td><td>${formatMoney(r)}</td></tr>`
      )
      .join('');

    openModal(
      titleId,
      `
        <h2 id="${titleId}" class="modal-title">購買土地：${escapeHtml(node.name)}</h2>
        <p class="modal-desc">
          區域：<strong style="color:${escapeHtml(region.color)}">${escapeHtml(region.name)}</strong><br />
          售價：<strong>${formatMoney(node.price)}</strong> • 升級費：${formatMoney(node.upgradeCost)}／級<br />
          目前現金：<strong>${formatMoney(player.cash)}</strong>
        </p>
        <table class="property-list-table">
          <thead><tr><th>等級</th><th>過路費（未獨佔）</th></tr></thead>
          <tbody>${rentsHtml}</tbody>
        </table>
        <div class="modal-actions">
          <button type="button" class="btn btn-secondary" data-action="skip">先不購買</button>
          <button type="button" class="btn btn-primary" data-action="buy"${canAfford ? '' : ' disabled'}>
            ${canAfford ? `購買（${formatMoney(node.price)}）` : '現金不足'}
          </button>
        </div>
      `
    );

    const modal = document.getElementById('action-modal');
    modal.querySelector('[data-action="buy"]').addEventListener('click', () => {
      closeModal();
      if (typeof onBuy === 'function') onBuy();
    });
    modal.querySelector('[data-action="skip"]').addEventListener('click', () => {
      closeModal();
      if (typeof onSkip === 'function') onSkip();
    });
  }

  function showUpgradeModal(state, node, prop, canUpgrade, onUpgrade, onSkip) {
    const { BOARD, State } = getDeps();
    const player = state.players[state.activePlayerIndex];
    const isMax = prop.level >= State.CONFIG.maxLevel;
    const isMonopoly = State.hasRegionMonopoly(state, player.id, node.region);
    const mult = isMonopoly ? State.CONFIG.monopolyMultiplier : 1;
    const curRent = Math.round(node.rents[prop.level] * mult);
    const nextRent = isMax
      ? curRent
      : Math.round(node.rents[prop.level + 1] * mult);
    const titleId = 'modal-title-upgrade';

    openModal(
      titleId,
      `
        <h2 id="${titleId}" class="modal-title">升級地產：${escapeHtml(node.name)}</h2>
        <p class="modal-desc">
          目前等級：<strong>Lv.${prop.level} ${BOARD.LEVEL_LABELS[prop.level]}</strong>（過路費 ${formatMoney(curRent)}${isMonopoly ? '，含獨佔 1.5x' : ''}）<br />
          ${
            isMax
              ? `此地產已達最高等級（${escapeHtml(BOARD.LEVEL_LABELS[State.CONFIG.maxLevel])}）！`
              : `升級至：<strong>Lv.${prop.level + 1} ${BOARD.LEVEL_LABELS[prop.level + 1]}</strong>（過路費提升為 ${formatMoney(nextRent)}）<br />升級費用：<strong>${formatMoney(node.upgradeCost)}</strong> • 目前現金：${formatMoney(player.cash)}`
          }
        </p>
        <div class="modal-actions">
          <button type="button" class="btn btn-secondary" data-action="skip">維持現狀</button>
          ${
            isMax
              ? ''
              : `<button type="button" class="btn btn-primary" data-action="upgrade"${canUpgrade ? '' : ' disabled'}>${canUpgrade ? `升級（${formatMoney(node.upgradeCost)}）` : '現金不足'}</button>`
          }
        </div>
      `
    );

    const modal = document.getElementById('action-modal');
    const upBtn = modal.querySelector('[data-action="upgrade"]');
    if (upBtn) {
      upBtn.addEventListener('click', () => {
        closeModal();
        if (typeof onUpgrade === 'function') onUpgrade();
      });
    }
    modal.querySelector('[data-action="skip"]').addEventListener('click', () => {
      closeModal();
      if (typeof onSkip === 'function') onSkip();
    });
  }

  function showCardModal(deckName, card, onConfirm) {
    const isFate = deckName === 'fate';
    const deckLabel = isFate ? '命運' : '機會';
    const titleId = 'modal-title-card';

    openModal(
      titleId,
      `
        <h2 id="${titleId}" class="modal-title">${deckLabel}事件</h2>
        <div class="card-flip${isFate ? ' is-fate' : ''}">
          <div style="font-weight:900;font-size:1.1rem;margin-bottom:6px;">${escapeHtml(card.title)}</div>
          <div style="font-size:0.95rem;line-height:1.55;">${escapeHtml(card.text)}</div>
        </div>
        <div class="modal-actions">
          <button type="button" class="btn btn-primary" data-action="confirm">確認並繼續</button>
        </div>
      `
    );

    const modal = document.getElementById('action-modal');
    modal
      .querySelector('[data-action="confirm"]')
      .addEventListener('click', () => {
        closeModal();
        if (typeof onConfirm === 'function') onConfirm();
      });
  }

  function showInfoModal(title, desc, btnText, onConfirm) {
    const titleId = 'modal-title-info';
    openModal(
      titleId,
      `
        <h2 id="${titleId}" class="modal-title">${escapeHtml(title)}</h2>
        <p class="modal-desc">${escapeHtml(desc)}</p>
        <div class="modal-actions">
          <button type="button" class="btn btn-primary" data-action="ok">${escapeHtml(btnText || '確認')}</button>
        </div>
      `
    );

    const modal = document.getElementById('action-modal');
    modal.querySelector('[data-action="ok"]').addEventListener('click', () => {
      closeModal();
      if (typeof onConfirm === 'function') onConfirm();
    });
  }

  function showDebtModal(state, pendingDebt, onSell, onBankrupt) {
    const { BOARD, State } = getDeps();
    const player = state.players.find((p) => p.id === pendingDebt.playerId);
    if (!player) return;

    const creditor = pendingDebt.creditorId
      ? state.players.find((p) => p.id === pendingDebt.creditorId)
      : null;
    let creditorLabel = '銀行／政府';
    if (creditor) {
      creditorLabel = creditor.name;
    } else if (
      Array.isArray(pendingDebt.recipients) &&
      pendingDebt.recipients.length > 0
    ) {
      const names = pendingDebt.recipients
        .map((r) => {
          const rec = state.players.find((p) => p.id === r.playerId);
          return rec ? `${rec.name} (${formatMoney(r.amount)})` : null;
        })
        .filter(Boolean);
      if (names.length > 0) {
        creditorLabel = names.join('、');
      }
    }
    const shortfall = Math.max(0, pendingDebt.amount - player.cash);

    const ownedIds = Object.keys(state.properties).filter(
      (id) => state.properties[id].ownerId === player.id
    );

    const rowsHtml = ownedIds.length
      ? ownedIds
          .map((id) => {
            const node = BOARD.NODES[id];
            const prop = state.properties[id];
            const sellValue = State.calcSellValue(id, prop.level);
            return `
              <tr>
                <td>${escapeHtml(node.name)}</td>
                <td>Lv.${prop.level} ${BOARD.LEVEL_LABELS[prop.level]}</td>
                <td>${formatMoney(sellValue)}</td>
                <td style="text-align:right;">
                  <button type="button" class="btn btn-secondary" style="padding:5px 10px;font-size:0.82rem;" data-sell="${escapeHtml(id)}">出售</button>
                </td>
              </tr>
            `;
          })
          .join('')
      : '<tr><td colspan="4" style="text-align:center;color:#64748b;">名下已無可出售的土地。</td></tr>';

    const titleId = 'modal-title-debt';
    openModal(
      titleId,
      `
        <h2 id="${titleId}" class="modal-title" style="color:#c93b3b;">現金不足：待清償債務</h2>
        <p class="modal-desc">
          <strong>${escapeHtml(player.name)}</strong> 需支付 <strong>${formatMoney(pendingDebt.amount)}</strong> 給 <strong>${escapeHtml(creditorLabel)}</strong>。<br />
          目前現金：${formatMoney(player.cash)} • 尚缺：<strong style="color:#c93b3b;">${formatMoney(shortfall)}</strong><br />
          請出售土地籌措現金（回收價為總投資 70%），或宣告破產。
        </p>
        <table class="property-list-table">
          <thead><tr><th>縣市</th><th>等級</th><th>出售價</th><th></th></tr></thead>
          <tbody>${rowsHtml}</tbody>
        </table>
        <div class="modal-actions">
          <button type="button" class="btn btn-danger" data-action="bankrupt">宣告破產</button>
        </div>
      `
    );

    const modal = document.getElementById('action-modal');
    const sellBtns = modal.querySelectorAll('[data-sell]');
    for (let i = 0; i < sellBtns.length; i++) {
      sellBtns[i].addEventListener('click', () => {
        const nodeId = sellBtns[i].getAttribute('data-sell');
        if (typeof onSell === 'function') onSell(nodeId);
      });
    }
    modal
      .querySelector('[data-action="bankrupt"]')
      .addEventListener('click', () => {
        if (typeof onBankrupt === 'function') onBankrupt();
      });
  }

  function showPropertyDrawer(state, player, onClose) {
    const { BOARD, State } = getDeps();
    const ownedIds = Object.keys(state.properties).filter(
      (id) => state.properties[id].ownerId === player.id
    );

    const rowsHtml = ownedIds.length
      ? ownedIds
          .map((id) => {
            const node = BOARD.NODES[id];
            const region = BOARD.REGIONS[node.region];
            const prop = state.properties[id];
            const rent = State.calcRent(state, id);
            const sellVal = State.calcSellValue(id, prop.level);
            return `
              <tr>
                <td><strong>${escapeHtml(node.name)}</strong></td>
                <td><span style="color:${escapeHtml(region.color)};font-weight:700;">${escapeHtml(region.name)}</span></td>
                <td>Lv.${prop.level} ${BOARD.LEVEL_LABELS[prop.level]}</td>
                <td>${formatMoney(rent)}</td>
                <td>${formatMoney(sellVal)}</td>
              </tr>
            `;
          })
          .join('')
      : '<tr><td colspan="5" style="text-align:center;color:#64748b;padding:16px 0;">尚未擁有任何縣市土地。</td></tr>';

    const titleId = 'modal-title-props';
    openModal(
      titleId,
      `
        <h2 id="${titleId}" class="modal-title"><span class="inline-char-avatar">${renderCharacterAvatar(player.token, { size: 28 })}</span> ${escapeHtml(player.name)} 的土地清單</h2>
        <p class="modal-desc">共持有 <strong>${ownedIds.length}</strong> 處土地 • 現金 ${formatMoney(player.cash)} • 總資產 ${formatMoney(State.calcPlayerNetWorth(state, player.id))}</p>
        <table class="property-list-table">
          <thead><tr><th>縣市</th><th>區域</th><th>等級</th><th>過路費</th><th>出售價</th></tr></thead>
          <tbody>${rowsHtml}</tbody>
        </table>
        <div class="modal-actions">
          <button type="button" class="btn btn-primary" data-action="close">關閉</button>
        </div>
      `,
      { dismissible: true, onDismiss: onClose }
    );

    const modal = document.getElementById('action-modal');
    modal.querySelector('[data-action="close"]').addEventListener('click', () => {
      closeModal();
      if (typeof onClose === 'function') onClose();
    });
  }

  function showNodeDetailModal(state, nodeId, onClose) {
    const { BOARD, State } = getDeps();
    const node = BOARD.NODES[nodeId];
    if (!node) return;

    const titleId = 'modal-title-node';
    if (node.type !== 'property') {
      openModal(
        titleId,
        `
          <h2 id="${titleId}" class="modal-title">${escapeHtml(node.name)}</h2>
          <p class="modal-desc">特殊功能格，踩到後將觸發對應事件。</p>
          <div class="modal-actions">
            <button type="button" class="btn btn-primary" data-action="close">關閉</button>
          </div>
        `,
        { dismissible: true, onDismiss: onClose }
      );
    } else {
      const region = BOARD.REGIONS[node.region];
      const prop = state.properties[node.id];
      const owner = prop && prop.ownerId
        ? state.players.find((p) => p.id === prop.ownerId)
        : null;
      const monopoly = owner
        ? State.hasRegionMonopoly(state, owner.id, node.region)
        : false;
      const curRent = owner ? State.calcRent(state, node.id) : 0;

      const rentsHtml = node.rents
        .map(
          (r, idx) =>
            `<tr${owner && prop.level === idx ? ' style="background:#e6f6fa;font-weight:700;"' : ''}><td>Lv.${idx} ${BOARD.LEVEL_LABELS[idx]}</td><td>${formatMoney(r)}</td></tr>`
        )
        .join('');

      const specialRuleNote =
        node.id === 'nantou'
          ? '<br />⛰️ <strong>中橫要道：</strong>有地主時，其他玩家路過即須支付過路費。'
          : node.id === 'taichung' || node.id === 'hualien'
            ? '<br />🛣️ <strong>中橫起點：</strong>停在此處後，下回合出發可選擇走中橫前往南投縣。'
            : '';

      openModal(
        titleId,
        `
          <h2 id="${titleId}" class="modal-title">${escapeHtml(node.name)}</h2>
          <p class="modal-desc">
            區域：<strong style="color:${escapeHtml(region.color)}">${escapeHtml(region.name)}</strong><br />
            擁有者：<strong>${owner ? `<span class="inline-char-avatar">${renderCharacterAvatar(owner.token, { size: 22 })}</span> ${escapeHtml(owner.name)}${monopoly ? '（獨佔 1.5x）' : ''}` : '尚未售出'}</strong><br />
            地價：${formatMoney(node.price)} • 升級費：${formatMoney(node.upgradeCost)}／級${owner ? ` • 目前過路費：<strong>${formatMoney(curRent)}</strong>` : ''}${specialRuleNote}
          </p>
          <table class="property-list-table">
            <thead><tr><th>等級</th><th>基礎過路費</th></tr></thead>
            <tbody>${rentsHtml}</tbody>
          </table>
          <div class="modal-actions">
            <button type="button" class="btn btn-primary" data-action="close">關閉</button>
          </div>
        `,
        { dismissible: true, onDismiss: onClose }
      );
    }

    const modal = document.getElementById('action-modal');
    modal.querySelector('[data-action="close"]').addEventListener('click', () => {
      closeModal();
      if (typeof onClose === 'function') onClose();
    });
  }

  function showVictoryModal(state, onRestart) {
    const { State } = getDeps();
    const propIds = Object.keys(state.properties);
    const ranked = state.players.slice().sort((a, b) => {
      if (a.bankrupt !== b.bankrupt) return a.bankrupt ? 1 : -1;
      return State.calcPlayerNetWorth(state, b.id) - State.calcPlayerNetWorth(state, a.id);
    });

    const medals = ['🏆', '🥈', '🥉', '4️⃣'];
    const rowsHtml = ranked
      .map((p, idx) => {
        const ownedCount = propIds.filter(
          (id) => state.properties[id].ownerId === p.id
        ).length;
        const net = State.calcPlayerNetWorth(state, p.id);
        return `
          <tr>
            <td>${medals[idx] || idx + 1}</td>
            <td><strong><span class="inline-char-avatar">${renderCharacterAvatar(p.token, { size: 24 })}</span> ${escapeHtml(p.name)}</strong>${p.bankrupt ? ' <span class="player-status-pill">破產</span>' : ''}</td>
            <td>${ownedCount} 處</td>
            <td>${formatMoney(p.cash)}</td>
            <td><strong>${formatMoney(net)}</strong></td>
          </tr>
        `;
      })
      .join('');

    const winner = ranked[0];
    const titleId = 'modal-title-victory';
    openModal(
      titleId,
      `
        <h2 id="${titleId}" class="modal-title" style="text-align:center;">🎉 遊戲結束！<span class="inline-char-avatar">${renderCharacterAvatar(winner.token, { size: 32 })}</span> ${escapeHtml(winner.name)} 獲勝！</h2>
        <p class="modal-desc" style="text-align:center;">共歷時 <strong>${state.turnNumber}</strong> 回合，最終排名如下：</p>
        <table class="property-list-table">
          <thead><tr><th>名次</th><th>玩家</th><th>土地</th><th>現金</th><th>總資產</th></tr></thead>
          <tbody>${rowsHtml}</tbody>
        </table>
        <div class="modal-actions" style="justify-content:center;">
          <button type="button" class="btn btn-primary btn-lg" data-action="restart">再玩一局</button>
        </div>
      `
    );

    const modal = document.getElementById('action-modal');
    modal
      .querySelector('[data-action="restart"]')
      .addEventListener('click', () => {
        closeModal();
        if (typeof onRestart === 'function') onRestart();
      });
  }

  function showToast(message, kind) {
    const layer = document.getElementById('toast-layer');
    if (!layer) return;

    const toast = document.createElement('div');
    toast.className = `toast${kind === 'gain' ? ' is-gain' : kind === 'loss' ? ' is-loss' : ''}`;
    toast.textContent = message;
    layer.appendChild(toast);

    setTimeout(() => {
      toast.remove();
    }, 2600);
  }

  function showPortModal(state, portNode, destinations, onBoard, onStay) {
    const { BOARD } = getDeps();
    const titleId = 'modal-title-port';
    const destButtons = destinations
      .map((destId) => {
        const destNode = BOARD.NODES[destId];
        const prizeHint = destNode && destNode.grandPrizeLabel ? `大獎：${destNode.grandPrizeLabel}` : '玩轉盤遊戲';
        return `<button type="button" class="btn btn-primary" data-board="${escapeHtml(destId)}">🚢 前往${escapeHtml(destNode ? destNode.name : destId)}（${escapeHtml(prizeHint)}）</button>`;
      })
      .join('');

    openModal(
      titleId,
      `
        <h2 id="${titleId}" class="modal-title">⚓ ${escapeHtml(portNode.name)}</h2>
        <p class="modal-desc">
          你剛好停在 <strong>${escapeHtml(portNode.name)}</strong>！<br />
          選擇搭船前往離島須在當地<strong>停留一回合</strong>並玩<strong>幸運轉盤</strong>，轉完後將自動返回港口。
        </p>
        <div class="junction-options" style="display:flex;flex-direction:column;gap:8px;margin-bottom:12px;">
          ${destButtons}
        </div>
        <div class="modal-actions">
          <button type="button" class="btn btn-secondary" data-action="stay">留在本島，不搭船</button>
        </div>
      `
    );

    const modal = document.getElementById('action-modal');
    const boardBtns = modal.querySelectorAll('[data-board]');
    for (let i = 0; i < boardBtns.length; i++) {
      boardBtns[i].addEventListener('click', () => {
        const id = boardBtns[i].getAttribute('data-board');
        closeModal();
        if (typeof onBoard === 'function') onBoard(id);
      });
    }
    modal.querySelector('[data-action="stay"]').addEventListener('click', () => {
      closeModal();
      if (typeof onStay === 'function') onStay();
    });
  }

  function showAirportModal(state, airportNode, flyToNode, onFly, onStay) {
    const titleId = 'modal-title-airport';
    openModal(
      titleId,
      `
        <h2 id="${titleId}" class="modal-title">✈️ ${escapeHtml(airportNode.name)}</h2>
        <p class="modal-desc">
          你剛好停在 <strong>${escapeHtml(airportNode.name)}</strong>！<br />
          是否要立即搭機直飛 <strong>${escapeHtml(flyToNode ? flyToNode.name : '')}</strong>？
        </p>
        <div class="modal-actions">
          <button type="button" class="btn btn-primary" data-action="fly">✈️ 飛往${escapeHtml(flyToNode ? flyToNode.name : '')}</button>
          <button type="button" class="btn btn-secondary" data-action="stay">留在原地</button>
        </div>
      `
    );

    const modal = document.getElementById('action-modal');
    modal.querySelector('[data-action="fly"]').addEventListener('click', () => {
      closeModal();
      if (typeof onFly === 'function') onFly();
    });
    modal.querySelector('[data-action="stay"]').addEventListener('click', () => {
      closeModal();
      if (typeof onStay === 'function') onStay();
    });
  }

  function showChooseDiceModal(onPick, onCancel) {
    const titleId = 'modal-title-choose-dice';
    const btns = [1, 2, 3, 4, 5, 6]
      .map(
        (n) =>
          `<button type="button" class="dice-choice-btn" data-pick="${n}" aria-label="選擇 ${n} 點">${renderDieSvg(n)}<span>${n} 點</span></button>`
      )
      .join('');
    openModal(
      titleId,
      `
        <h2 id="${titleId}" class="modal-title">🎯 自由選擇骰子點數</h2>
        <p class="modal-desc">使用 1 個「自選點數」道具，選擇本回合要前進的步數（1–6）：</p>
        <div class="dice-choice-grid">${btns}</div>
        <div class="modal-actions">
          <button type="button" class="btn btn-secondary" data-action="cancel">取消</button>
        </div>
      `,
      { dismissible: true, onDismiss: onCancel }
    );

    const modal = document.getElementById('action-modal');
    const pickBtns = modal.querySelectorAll('[data-pick]');
    for (let i = 0; i < pickBtns.length; i++) {
      pickBtns[i].addEventListener('click', () => {
        const val = parseInt(pickBtns[i].getAttribute('data-pick'), 10);
        closeModal();
        if (typeof onPick === 'function') onPick(val);
      });
    }
    modal.querySelector('[data-action="cancel"]').addEventListener('click', () => {
      closeModal();
      if (typeof onCancel === 'function') onCancel();
    });
  }

  function showRoadblockModal(state, onPlace, onCancel) {
    const { BOARD } = getDeps();
    const titleId = 'modal-title-roadblock';
    const activePlayer = state.players[state.activePlayerIndex];
    const candidates = BOARD.MAIN_RING.concat(['nantou']).filter((id) => {
      const node = BOARD.NODES[id];
      if (!node || node.type === 'island') return false;
      if (state.roadblocks && state.roadblocks[id]) return false;
      if (activePlayer && activePlayer.nodeId === id) return false;
      return true;
    });

    const optionsHtml = candidates
      .map((id) => {
        const node = BOARD.NODES[id];
        return `<option value="${escapeHtml(id)}">${escapeHtml(node.name)}</option>`;
      })
      .join('');

    openModal(
      titleId,
      `
        <h2 id="${titleId}" class="modal-title">🚧 放置擋路柵欄</h2>
        <p class="modal-desc">選擇一個地點放置擋路柵欄（任何玩家踏上該格會立刻停下並消耗柵欄）：</p>
        <div style="margin:12px 0;">
          <select id="roadblock-node-select" class="setup-select" style="width:100%;padding:10px;font-size:1rem;border-radius:10px;border:1px solid #cbd5e1;">
            ${optionsHtml}
          </select>
        </div>
        <div class="modal-actions">
          <button type="button" class="btn btn-primary" data-action="place"${candidates.length === 0 ? ' disabled' : ''}>🚧 確定放置</button>
          <button type="button" class="btn btn-secondary" data-action="cancel">取消</button>
        </div>
      `,
      { dismissible: true, onDismiss: onCancel }
    );

    const modal = document.getElementById('action-modal');
    modal.querySelector('[data-action="place"]').addEventListener('click', () => {
      const sel = modal.querySelector('#roadblock-node-select');
      const nodeId = sel ? sel.value : null;
      closeModal();
      if (nodeId && typeof onPlace === 'function') onPlace(nodeId);
    });
    modal.querySelector('[data-action="cancel"]').addEventListener('click', () => {
      closeModal();
      if (typeof onCancel === 'function') onCancel();
    });
  }

  function showWheelModal(state, islandId, spinFn, onComplete, onSpinDone) {
    const { BOARD } = getDeps();
    const wheel = BOARD.ISLAND_WHEELS && BOARD.ISLAND_WHEELS[islandId];
    if (!wheel) return;

    const segments = wheel.segments;
    const count = segments.length;
    const sliceAngle = 360 / count;
    const cx = 130;
    const cy = 130;
    const r = 122;

    const pathsHtml = segments
      .map((seg, i) => {
        const startDeg = -90 + i * sliceAngle;
        const endDeg = startDeg + sliceAngle;
        const startRad = (startDeg * Math.PI) / 180;
        const endRad = (endDeg * Math.PI) / 180;
        const x1 = cx + r * Math.cos(startRad);
        const y1 = cy + r * Math.sin(startRad);
        const x2 = cx + r * Math.cos(endRad);
        const y2 = cy + r * Math.sin(endRad);
        const largeArc = sliceAngle > 180 ? 1 : 0;
        const d = `M ${cx} ${cy} L ${x1.toFixed(1)} ${y1.toFixed(1)} A ${r} ${r} 0 ${largeArc} 1 ${x2.toFixed(1)} ${y2.toFixed(1)} Z`;

        const midDeg = startDeg + sliceAngle / 2;
        const midRad = (midDeg * Math.PI) / 180;
        const tx = cx + r * 0.65 * Math.cos(midRad);
        const ty = cy + r * 0.65 * Math.sin(midRad);
        const textRot = midDeg + 90;

        return `
          <path d="${d}" fill="${escapeHtml(seg.color)}" stroke="#ffffff" stroke-width="2" />
          <text x="${tx.toFixed(1)}" y="${ty.toFixed(1)}" fill="#ffffff" font-size="11" font-weight="800" text-anchor="middle" dominant-baseline="middle" transform="rotate(${textRot.toFixed(1)} ${tx.toFixed(1)} ${ty.toFixed(1)})">${escapeHtml(seg.short)}</text>
        `;
      })
      .join('');

    const titleId = 'modal-title-wheel';
    openModal(
      titleId,
      `
        <h2 id="${titleId}" class="modal-title">🎡 ${escapeHtml(wheel.name)}</h2>
        <p class="modal-desc">
          大獎：<strong>${escapeHtml(segments[0].label)}</strong>（共 3 格）！點擊「開始轉動」決定本回合獎勵；若抽中「留下觀光一回合」，下回合可再轉一次轉盤。
        </p>
        <div class="wheel-stage">
          <div class="wheel-container">
            <div class="wheel-pointer" aria-hidden="true"></div>
            <svg class="wheel-svg" id="island-wheel-svg" viewBox="0 0 260 260">
              ${pathsHtml}
              <circle cx="${cx}" cy="${cy}" r="18" fill="#ffffff" stroke="#0f172a" stroke-width="3" />
              <text x="${cx}" y="${cy + 1}" text-anchor="middle" dominant-baseline="middle" font-size="13" font-weight="800" fill="#0f172a">GO</text>
            </svg>
          </div>
          <div class="wheel-result-box" id="wheel-result-box">準備好就點擊下方按鈕轉動轉盤！</div>
        </div>
        <div class="modal-actions">
          <button type="button" class="btn btn-primary btn-lg" data-action="spin">🎡 開始轉動</button>
          <button type="button" class="btn btn-primary btn-lg hidden" data-action="confirm">確認並返回</button>
        </div>
      `
    );

    const modal = document.getElementById('action-modal');
    const wheelSvg = modal.querySelector('#island-wheel-svg');
    const resultBox = modal.querySelector('#wheel-result-box');
    const spinBtn = modal.querySelector('[data-action="spin"]');
    const confirmBtn = modal.querySelector('[data-action="confirm"]');
    let chosenSegment = null;

    spinBtn.addEventListener('click', () => {
      spinBtn.disabled = true;
      const result = spinFn();
      chosenSegment = result.segment;
      const centerAngle = result.segmentIndex * sliceAngle + sliceAngle / 2;
      const targetAngle = 360 * 5 + (360 - centerAngle);
      wheelSvg.style.transform = `rotate(${targetAngle}deg)`;
      resultBox.textContent = '轉動中…';

      if (wheelSpinTimer) {
        clearTimeout(wheelSpinTimer);
      }
      wheelSpinTimer = setTimeout(() => {
        wheelSpinTimer = null;
        resultBox.textContent = chosenSegment.desc || chosenSegment.label;
        confirmBtn.textContent =
          chosenSegment.kind === 'stay' ? '確認（續留觀光）' : '確認並返回';
        spinBtn.classList.add('hidden');
        confirmBtn.classList.remove('hidden');
        if (!currentActiveIsCpu && typeof confirmBtn.focus === 'function') {
          confirmBtn.focus();
        }
        if (typeof onSpinDone === 'function') {
          onSpinDone(chosenSegment);
        }
      }, 3450);
    });

    confirmBtn.addEventListener('click', () => {
      closeModal();
      if (typeof onComplete === 'function' && chosenSegment) {
        onComplete(chosenSegment);
      }
    });
  }

  function syncTopUtilityBar(flags) {
    const f = flags || {};
    const saveBtn = document.getElementById('top-save-btn');
    const loadBtn = document.getElementById('top-load-btn');
    if (saveBtn) saveBtn.disabled = !f.canSave;
    if (loadBtn) loadBtn.disabled = !f.canLoad;
  }

  function showSaveSlotsModal(slots, options) {
    const { State } = getDeps();
    const slotCount = (State && State.SAVE_SLOT_COUNT) || 5;
    const opts = options || {};
    const mode = opts.mode === 'overwrite' ? 'overwrite' : 'load';
    const isOverwrite = mode === 'overwrite';
    const titleId = 'modal-title-save-slots';
    const titleText = isOverwrite ? '選擇要覆蓋的存檔格' : '讀取／管理存檔進度';
    const subtitleText = isOverwrite
      ? '5 個存檔格已滿，請點選要清掉並改存目前進度的格子，或先按「清除」清空舊檔。'
      : '共 5 個存檔格，點選任一有進度的格子即可讀取，或按右側「清除」清空該格。';
    const closeText = isOverwrite ? '取消' : '關閉';

    const normalized = Array.isArray(slots) ? slots : [];
    const cardsHtml = [];

    for (let i = 0; i < slotCount; i++) {
      const record = normalized[i] || null;
      const slotNum = i + 1;
      if (record && record.summary) {
        const timeText = record.savedAtText || '';
        const headline = record.summary.headline || '';
        const playersLine = record.summary.playersLine || '';
        const actionAttr = isOverwrite
          ? `data-overwrite-slot="${i}"`
          : `data-load-slot="${i}"`;
        const mainAria = isOverwrite
          ? `覆蓋 第 ${slotNum} 格 ${timeText} ${headline} ${playersLine}`
          : `讀取 第 ${slotNum} 格 ${timeText} ${headline} ${playersLine}`;

        cardsHtml.push(`
          <div class="save-slot-card${isOverwrite ? ' is-overwrite' : ''}" data-slot-index="${i}">
            <button type="button" class="save-slot-main" ${actionAttr} aria-label="${escapeHtml(mainAria)}">
              <div class="save-slot-header">
                <span class="save-slot-badge">第 ${slotNum} 格</span>
                <span class="save-slot-time">🕒 ${escapeHtml(timeText)}</span>
              </div>
              <div class="save-slot-headline">${escapeHtml(headline)}</div>
              <div class="save-slot-players">${escapeHtml(playersLine)}</div>
            </button>
            <button type="button" class="btn btn-secondary save-slot-clear-btn" data-clear-slot="${i}" aria-label="清除第 ${slotNum} 格存檔">清除</button>
          </div>
        `);
      } else if (isOverwrite) {
        cardsHtml.push(`
          <div class="save-slot-card is-empty is-overwrite" data-slot-index="${i}">
            <button type="button" class="save-slot-main" data-overwrite-slot="${i}" aria-label="第 ${slotNum} 格：空位，可直接存入目前進度">
              <div class="save-slot-header">
                <span class="save-slot-badge">第 ${slotNum} 格</span>
                <span class="save-slot-time">空位</span>
              </div>
              <div class="save-slot-empty-text">（空位 — 點擊可直接存入此格）</div>
            </button>
          </div>
        `);
      } else {
        cardsHtml.push(`
          <div class="save-slot-card is-empty" data-slot-index="${i}">
            <div class="save-slot-empty">
              <span class="save-slot-badge">第 ${slotNum} 格</span>
              <span class="save-slot-empty-text">（空位 — 尚未存檔）</span>
            </div>
          </div>
        `);
      }
    }

    openModal(
      titleId,
      `
        <h2 id="${titleId}" class="modal-title">${escapeHtml(titleText)}</h2>
        <p class="modal-desc">${escapeHtml(subtitleText)}</p>
        <div class="save-slots-list">
          ${cardsHtml.join('')}
        </div>
        <div class="modal-actions">
          <button type="button" class="btn btn-secondary" data-action="close-saves">${escapeHtml(closeText)}</button>
        </div>
      `,
      { dismissible: true, onDismiss: opts.onCancel }
    );

    const modal = document.getElementById('action-modal');
    if (!modal) return;

    const loadBtns = modal.querySelectorAll('[data-load-slot]');
    for (let i = 0; i < loadBtns.length; i++) {
      loadBtns[i].addEventListener('click', () => {
        const idx = parseInt(loadBtns[i].getAttribute('data-load-slot'), 10);
        if (typeof opts.onLoadSlot === 'function') opts.onLoadSlot(idx);
      });
    }

    const overwriteBtns = modal.querySelectorAll('[data-overwrite-slot]');
    for (let i = 0; i < overwriteBtns.length; i++) {
      overwriteBtns[i].addEventListener('click', () => {
        const idx = parseInt(overwriteBtns[i].getAttribute('data-overwrite-slot'), 10);
        if (typeof opts.onOverwriteSlot === 'function') opts.onOverwriteSlot(idx);
      });
    }

    const clearBtns = modal.querySelectorAll('[data-clear-slot]');
    for (let i = 0; i < clearBtns.length; i++) {
      clearBtns[i].addEventListener('click', () => {
        const idx = parseInt(clearBtns[i].getAttribute('data-clear-slot'), 10);
        if (typeof opts.onClearSlot === 'function') {
          const updated = opts.onClearSlot(idx);
          if (Array.isArray(updated)) {
            showSaveSlotsModal(updated, opts);
          }
        }
      });
    }

    const closeBtn = modal.querySelector('[data-action="close-saves"]');
    if (closeBtn) {
      closeBtn.addEventListener('click', () => {
        closeModal();
        if (typeof opts.onCancel === 'function') opts.onCancel();
      });
    }
  }

  const UI = {
    CHARACTERS,
    getCharacter,
    renderCharacterAvatar,
    DIE_PIPS,
    renderDieSvg,
    renderDieFace,
    updateDieFace,
    formatMoney,
    renderSetupRows,
    readSetupConfigs,
    buildSetupParticipants,
    renderHumanCountButtons,
    showOrderModal,
    revealOrderResults,
    hideOrderModal,
    showSetup,
    showGameApp,
    renderMap,
    renderBuildingSvg,
    renderSidebar,
    syncTopUtilityBar,
    openModal,
    closeModal,
    isModalOpen,
    showSaveSlotsModal,
    showJunctionModal,
    showPortModal,
    showAirportModal,
    showChooseDiceModal,
    showRoadblockModal,
    showWheelModal,
    showBuyModal,
    showUpgradeModal,
    showCardModal,
    showInfoModal,
    showDebtModal,
    showPropertyDrawer,
    showNodeDetailModal,
    showVictoryModal,
    showToast,
  };

  if (hasWindow) {
    window.TaiwanMonopoly = window.TaiwanMonopoly || {};
    window.TaiwanMonopoly.UI = UI;
  }
  if (typeof module !== 'undefined' && module.exports) {
    module.exports = UI;
  }
})(typeof window !== 'undefined' ? window : globalThis);
