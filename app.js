// =========================================================================
// SOLO LEVELING SYSTEM — MAIN APPLICATION ENGINE
// =========================================================================

const prefersReducedMotion = () =>
  typeof window !== 'undefined' &&
  window.matchMedia &&
  window.matchMedia('(prefers-reduced-motion: reduce)').matches;

function triggerHaptic(pattern = 12) {
  try {
    if (!state || !state.hapticEnabled) return;
    if (navigator && typeof navigator.vibrate === 'function') {
      navigator.vibrate(pattern);
    }
  } catch (e) {}
}

// =========================================================================
// 1. PIXEL-ACCURATE ARMOR FRAME + LAZY INJECTION + SHARED SVG SYMBOLS
// =========================================================================
const frameResizeObserver = typeof ResizeObserver !== 'undefined'
  ? new ResizeObserver(entries => {
      for (const entry of entries) {
        updateArmorSvgGeometry(entry.target);
      }
    })
  : null;

function updateArmorSvgGeometry(card) {
  const svg = card.querySelector(':scope > .holo-armor-svg');
  if (!svg) return;
  const w = Math.round(card.clientWidth);
  const h = Math.round(card.clientHeight);
  if (w < 30 || h < 30) return;

  const isDanger = card.dataset.slFrame === 'danger';
  const curTheme = document.documentElement.dataset.theme || 'ice';
  let cCore = '#a8dcff', cMain = '#3594ff', cDeep = '#0f3d94';
  if (isDanger || curTheme === 'crimson') {
    cCore = '#fda4af'; cMain = '#e54860'; cDeep = '#7f1d2d';
  } else if (curTheme === 'monarch') {
    cCore = '#e9d5ff'; cMain = '#a855f7'; cDeep = '#4c1d95';
  }
  const isMobile = window.innerWidth < 640;
  const ch = isMobile ? 14 : 22;
  const pad = isMobile ? 4 : 6;
  const x0 = pad, y0 = pad, x1 = w - pad, y1 = h - pad;
  const mx = w / 2;
  const notchW = Math.min(w * 0.14, 56);
  const notchD = isMobile ? 4 : 6;

  // Avoid redundant DOM writes if size & theme didn't change
  const sizeKey = `${w}x${h}x${ch}x${isDanger ? 'danger' : curTheme}`;
  if (svg.dataset.sizeKey === sizeKey) return;
  svg.dataset.sizeKey = sizeKey;

  svg.setAttribute('viewBox', `0 0 ${w} ${h}`);

  const outerPts = [
    `${x0 + ch},${y0}`,
    `${mx - notchW},${y0}`,
    `${mx - notchW + 10},${y0 + notchD}`,
    `${mx + notchW - 10},${y0 + notchD}`,
    `${mx + notchW},${y0}`,
    `${x1 - ch},${y0}`,
    `${x1},${y0 + ch}`,
    `${x1},${y1 - ch}`,
    `${x1 - ch},${y1}`,
    `${mx + 22},${y1}`,
    `${mx},${y1 - notchD}`,
    `${mx - 22},${y1}`,
    `${x0 + ch},${y1}`,
    `${x0},${y1 - ch}`,
    `${x0},${y0 + ch}`
  ].join(' ');

  const in1 = 3.5;
  const innerPts = [
    `${x0 + ch + 1},${y0 + in1}`,
    `${x1 - ch - 1},${y0 + in1}`,
    `${x1 - in1},${y0 + ch + 1}`,
    `${x1 - in1},${y1 - ch - 1}`,
    `${x1 - ch - 1},${y1 - in1}`,
    `${x0 + ch + 1},${y1 - in1}`,
    `${x0 + in1},${y1 - ch - 1}`,
    `${x0 + in1},${y0 + ch + 1}`
  ].join(' ');

  const arm = isMobile ? 22 : 34;

  svg.innerHTML = `
    <polygon points="${outerPts}" fill="none" stroke="${cDeep}" stroke-width="7" opacity="0.42"/>
    <polygon points="${outerPts}" fill="none" stroke="${cMain}" stroke-width="1.9"/>
    <polygon points="${innerPts}" fill="none" stroke="${cCore}" stroke-width="0.85" opacity="0.72"/>
    <polyline points="${x0},${y0 + ch + arm} ${x0},${y0 + ch} ${x0 + ch},${y0} ${x0 + ch + arm},${y0}" fill="none" stroke="${cCore}" stroke-width="2.4"/>
    <polyline points="${x1 - ch - arm},${y0} ${x1 - ch},${y0} ${x1},${y0 + ch} ${x1},${y0 + ch + arm}" fill="none" stroke="${cCore}" stroke-width="2.4"/>
    <polyline points="${x0},${y1 - ch - arm} ${x0},${y1 - ch} ${x0 + ch},${y1} ${x0 + ch + arm},${y1}" fill="none" stroke="${cCore}" stroke-width="2.4"/>
    <polyline points="${x1 - ch - arm},${y1} ${x1 - ch},${y1} ${x1},${y1 - ch} ${x1},${y1 - ch - arm}" fill="none" stroke="${cCore}" stroke-width="2.4"/>
  `;
}

function injectCardFrame(card) {
  if (!card || card.dataset.frameInjected) return;
  card.dataset.frameInjected = '1';

  const svgNS = 'http://www.w3.org/2000/svg';
  const isDanger = card.dataset.slFrame === 'danger';
  const theme = isDanger ? 'danger' : 'blue';
  const frag = document.createDocumentFragment();

  const aura = document.createElement('div');
  aura.className = 'holo-aura';
  frag.appendChild(aura);

  const glass = document.createElement('div');
  glass.className = 'holo-glass';
  const sheen = document.createElement('div');
  sheen.className = 'holo-sheen';
  sheen.setAttribute('aria-hidden', 'true');
  glass.appendChild(sheen);
  frag.appendChild(glass);

  const frameSvg = document.createElementNS(svgNS, 'svg');
  frameSvg.setAttribute('class', 'holo-armor-svg');
  frameSvg.setAttribute('aria-hidden', 'true');
  frag.appendChild(frameSvg);

  // Reuse shared SVG <symbol> blades via <use>
  ['l', 'r'].forEach(side => {
    const bSvg = document.createElementNS(svgNS, 'svg');
    bSvg.setAttribute('class', `holo-side-blade holo-side-${side}`);
    bSvg.setAttribute('aria-hidden', 'true');
    const useEl = document.createElementNS(svgNS, 'use');
    useEl.setAttribute('href', `#sl-blade-${side}-${theme}`);
    bSvg.appendChild(useEl);
    frag.appendChild(bSvg);
  });

  if (typeof SL_ASSETS !== 'undefined') {
    const mkImg = (src, cls) => {
      const im = document.createElement('img');
      im.src = src;
      im.className = cls;
      im.alt = '';
      im.draggable = false;
      im.decoding = 'async';
      return im;
    };
    frag.appendChild(mkImg(SL_ASSETS.crest, 'sl-emblem-top'));
    frag.appendChild(mkImg(SL_ASSETS.core, 'sl-emblem-bot'));
    ['sl-fc-tl', 'sl-fc-tr', 'sl-fc-bl', 'sl-fc-br'].forEach(cls => {
      frag.appendChild(mkImg(SL_ASSETS.cornerFiligree, `sl-filigree-corner ${cls}`));
    });
    frag.appendChild(mkImg(SL_ASSETS.topFiligree, 'sl-filigree-top'));
  }

  card.insertBefore(frag, card.firstChild);
  updateArmorSvgGeometry(card);
  if (frameResizeObserver) frameResizeObserver.observe(card);
}

// Lazy injection: inject frames only for visible cards inside root (or all cards in a newly shown panel/modal)
function injectArmorFrames(root = document, forceAllInRoot = false) {
  const cards = root.querySelectorAll('.holo-card[data-sl-frame]');
  cards.forEach(card => {
    if (card.dataset.frameInjected) {
      updateArmorSvgGeometry(card);
      return;
    }
    if (forceAllInRoot || card.offsetParent !== null) {
      injectCardFrame(card);
    }
  });
}

// =========================================================================
// 2. 3D TILT & GYROSCOPE PHYSICS ENGINE (FIXED rAF LOOP + REDUCED MOTION)
// =========================================================================
const trackedCards = new Set();
const visibleCards = new Set();
const holoStateMap = new WeakMap();
const gyro = { enabled: false, active: false, rx: 0, ry: 0, baseBeta: null, baseGamma: null };
let isTabVisible = !document.hidden;

const cardObserver = typeof IntersectionObserver !== 'undefined'
  ? new IntersectionObserver(entries => {
      entries.forEach(e => e.isIntersecting ? visibleCards.add(e.target) : visibleCards.delete(e.target));
    }, { rootMargin: '60px' })
  : null;

function getCardPhysics(el) {
  let s = holoStateMap.get(el);
  if (!s) {
    s = { rx: 0, ry: 0, tz: 0, scale: 1, vrx: 0, vry: 0, vtz: 0, vscale: 0, trx: 0, try_: 0, ttz: 0, tscale: 1, gx: 0, gy: 0, tgx: 0, tgy: 0, sheenEl: null, isPressing: false, maxTilt: 3.6 };
    holoStateMap.set(el, s);
  }
  return s;
}

function registerHoloCards() {
  document.querySelectorAll('.holo-card').forEach(card => {
    if (trackedCards.has(card)) return;
    trackedCards.add(card);
    visibleCards.add(card);
    if (cardObserver) cardObserver.observe(card);
    const s = getCardPhysics(card);
    let holdTimer = null;

    const updateFromPoint = (cx, cy) => {
      const rect = card.getBoundingClientRect();
      if (!rect.width || !rect.height) return;
      const px = Math.max(0, Math.min(1, (cx - rect.left) / rect.width));
      const py = Math.max(0, Math.min(1, (cy - rect.top) / rect.height));
      s.try_ = (px - 0.5) * 2 * s.maxTilt;
      s.trx = -(py - 0.5) * 2 * s.maxTilt;
      s.tgx = (px - 0.5) * 36;
      s.tgy = (py - 0.5) * 36;
    };

    card.addEventListener('pointermove', e => {
      if (s.isPressing) {
        updateFromPoint(e.clientX, e.clientY);
        wakePhysics();
      }
    }, { passive: true });

    card.addEventListener('pointerdown', e => {
      if (prefersReducedMotion()) return;
      if (e.target.closest('button, input, select, textarea, a, label, .drag-handle')) return;
      const sx = e.clientX, sy = e.clientY;
      clearTimeout(holdTimer);
      holdTimer = setTimeout(() => {
        s.isPressing = true;
        s.ttz = -4;
        s.tscale = 0.994;
        updateFromPoint(sx, sy);
        wakePhysics();
      }, 360);
    }, { passive: true });

    const release = () => {
      clearTimeout(holdTimer);
      holdTimer = null;
      if (!s.isPressing) return;
      s.isPressing = false;
      s.ttz = 0;
      s.tscale = 1;
      s.trx = 0;
      s.try_ = 0;
      s.tgx = 0;
      s.tgy = 0;
      wakePhysics();
    };
    card.addEventListener('pointerup', release, { passive: true });
    card.addEventListener('pointercancel', release, { passive: true });
    card.addEventListener('pointerleave', release, { passive: true });
  });
}

function handleDeviceOrientation(e) {
  if (!gyro.enabled || e.beta === null || e.gamma === null) return;
  if (gyro.baseBeta === null) { gyro.baseBeta = e.beta; gyro.baseGamma = e.gamma; }
  const dB = Math.max(-35, Math.min(35, e.beta - gyro.baseBeta));
  const dG = Math.max(-35, Math.min(35, e.gamma - gyro.baseGamma));
  gyro.rx += ((-dB * 0.25) - gyro.rx) * 0.14;
  gyro.ry += ((dG * 0.25) - gyro.ry) * 0.14;
  gyro.active = true;
  wakePhysics();
}

async function toggleGyroscope() {
  if (gyro.enabled) {
    gyro.enabled = false;
    gyro.active = false;
    gyro.rx = 0;
    gyro.ry = 0;
    window.removeEventListener('deviceorientation', handleDeviceOrientation, true);
    wakePhysics();
    renderSettingsUI();
    showToast('SYSTEM', '3D jiroskop sensörü kapatıldı.');
    return;
  }
  try {
    if (typeof DeviceOrientationEvent !== 'undefined' && typeof DeviceOrientationEvent.requestPermission === 'function') {
      const res = await DeviceOrientationEvent.requestPermission();
      if (res !== 'granted') { showToast('SYSTEM', 'Jiroskop izni verilmedi.'); return; }
    }
    gyro.enabled = true;
    gyro.baseBeta = null;
    gyro.baseGamma = null;
    window.addEventListener('deviceorientation', handleDeviceOrientation, true);
    renderSettingsUI();
    showToast('SYSTEM', '3D jiroskop sensörü aktif edildi.');
  } catch (err) {
    showToast('SYSTEM', 'Bu cihazda jiroskop sensörü bulunamadı.');
  }
}

let physicsRunning = false;
function wakePhysics() {
  if (prefersReducedMotion()) return;
  if (!physicsRunning) {
    physicsRunning = true;
    requestAnimationFrame(runHoloPhysicsLoop);
  }
}

function runHoloPhysicsLoop() {
  let anyActive = false;
  if (isTabVisible && !prefersReducedMotion()) {
    visibleCards.forEach(card => {
      if (card.offsetParent === null) return;
      const s = getCardPhysics(card);
      const targetRx = s.isPressing ? s.trx : (gyro.active ? gyro.rx * 0.45 : 0);
      const targetRy = s.isPressing ? s.try_ : (gyro.active ? gyro.ry * 0.45 : 0);
      const targetGx = s.isPressing ? s.tgx : (gyro.active ? Math.max(-18, Math.min(18, gyro.ry * 1.8)) : 0);
      const targetGy = s.isPressing ? s.tgy : (gyro.active ? Math.max(-18, Math.min(18, -gyro.rx * 1.8)) : 0);

      s.vrx = (s.vrx + (targetRx - s.rx) * 0.14) * 0.74;
      s.vry = (s.vry + (targetRy - s.ry) * 0.14) * 0.74;
      s.vtz = (s.vtz + (s.ttz - s.tz) * 0.16) * 0.7;
      s.vscale = (s.vscale + (s.tscale - s.scale) * 0.18) * 0.7;
      s.rx += s.vrx; s.ry += s.vry; s.tz += s.vtz; s.scale += s.vscale;
      s.gx += (targetGx - s.gx) * 0.16;
      s.gy += (targetGy - s.gy) * 0.16;

      if (!s.sheenEl) s.sheenEl = card.querySelector(':scope > .holo-glass > .holo-sheen');

      const moving = s.isPressing || gyro.active || Math.abs(s.rx) > 0.015 || Math.abs(s.ry) > 0.015 || Math.abs(s.tz) > 0.05 || Math.abs(s.vrx) > 0.005 || Math.abs(s.vry) > 0.005;
      if (moving) {
        anyActive = true;
        card.style.willChange = 'transform';
        card.style.transform = `rotateX(${s.rx.toFixed(2)}deg) rotateY(${s.ry.toFixed(2)}deg) translate3d(0,0,${s.tz.toFixed(1)}px) scale(${s.scale.toFixed(4)})`;
        if (s.sheenEl) {
          s.sheenEl.style.transform = `translate3d(${s.gx.toFixed(2)}%, ${s.gy.toFixed(2)}%, 0)`;
          s.sheenEl.style.opacity = s.isPressing ? '0.95' : (gyro.active ? '0.72' : '0');
        }
      } else if (card.style.transform) {
        s.rx = s.ry = s.tz = s.vrx = s.vry = s.vtz = s.gx = s.gy = 0;
        s.scale = 1;
        card.style.transform = '';
        card.style.willChange = '';
        if (s.sheenEl) {
          s.sheenEl.style.opacity = '0';
          s.sheenEl.style.transform = 'translate3d(0, 0, 0)';
        }
      }
    });
  }
  if (anyActive) requestAnimationFrame(runHoloPhysicsLoop);
  else physicsRunning = false;
}

// =========================================================================
// 3. GAME CONSTANTS, POOLS & STATE MANAGEMENT
// =========================================================================
const STORAGE_KEY = 'solo_leveling_reminder_v1';
const RANK_XP = { E: 15, D: 30, C: 50, B: 85, A: 140, S: 250 };
const RANK_GOLD = { E: 10, D: 20, C: 35, B: 60, A: 100, S: 200 };

const STAT_META = {
  STR: { label: 'STR (Güç)', effect: 'Boss Hasarı (+2/puan)' },
  AGI: { label: 'AGI (Çeviklik)', effect: 'Kritik Vuruş Şansı' },
  VIT: { label: 'VIT (Dayanıklılık)', effect: 'Max HP (+15/puan)' },
  INT: { label: 'INT (Zeka)', effect: 'Max MP (+10/puan)' },
  PER: { label: 'PER (Algı)', effect: 'Altın Bonusu (+%0.5/puan)' }
};

const SPIN_COST = 30;
let INFINITE_GOLD_TEST = false; // Default OFF for real game economy!

const RACES = [
  { id: 'human', name: 'İnsan (Human)', rarity: 'COMMON', chance: 22, xpMult: 0, goldMult: 0, hpBonus: 0, bonusText: 'Standart uyanış • Dengeli gelişim' },
  { id: 'lycan', name: 'Gümüş Kurt (Lycan)', rarity: 'COMMON', chance: 16, xpMult: 0.04, goldMult: 0, hpBonus: 25, bonusText: '+%4 XP • +25 Max HP' },
  { id: 'high_orc', name: 'Yüksek Ork (High Orc)', rarity: 'RARE', chance: 14, xpMult: 0.06, goldMult: 0, hpBonus: 45, bonusText: '+%6 XP • +45 Max HP' },
  { id: 'ice_elf', name: 'Buz Elfi (Ice Elf)', rarity: 'RARE', chance: 12, xpMult: 0.10, goldMult: 0, hpBonus: 30, bonusText: '+%10 XP • +30 Max HP' },
  { id: 'jeju_ant', name: 'Karınca Mutasyonu (Jeju)', rarity: 'RARE', chance: 10, xpMult: 0.12, goldMult: 0.05, hpBonus: 55, bonusText: '+%12 XP • +%5 Altın • +55 HP' },
  { id: 'demon', name: 'Şeytan Soylu (Demon Noble)', rarity: 'EPIC', chance: 8, xpMult: 0.15, goldMult: 0.15, hpBonus: 70, bonusText: '+%15 XP • +%15 Altın • +70 HP' },
  { id: 'frost_giant', name: 'Buz Devi (Frost Giant)', rarity: 'EPIC', chance: 6, xpMult: 0.14, goldMult: 0.10, hpBonus: 100, bonusText: '+%14 XP • +%10 Altın • +100 HP' },
  { id: 'ruler', name: 'Ruler Elçisi (Vessel)', rarity: 'LEGENDARY', chance: 5, xpMult: 0.25, goldMult: 0.20, hpBonus: 130, bonusText: '+%25 XP • +%20 Altın • +130 HP' },
  { id: 'dragonkin', name: 'Ejderha Kanı (Dragonkin)', rarity: 'LEGENDARY', chance: 4, xpMult: 0.28, goldMult: 0.22, hpBonus: 160, bonusText: '+%28 XP • +%22 Altın • +160 HP' },
  { id: 'monarch', name: 'Gölge Hükümdarı Soyu', rarity: 'MYTHIC', chance: 2, xpMult: 0.40, goldMult: 0.30, hpBonus: 210, bonusText: '+%40 XP • +%30 Altın • +210 HP' },
  { id: 'antares', name: 'Antares Varisi (Yıkım)', rarity: 'MYTHIC', chance: 1, xpMult: 0.45, goldMult: 0.35, hpBonus: 250, bonusText: '+%45 XP • +%35 Altın • +250 HP' }
];

const CLASSES = [
  { id: 'fighter', name: 'Savaşçı (Fighter)', rarity: 'COMMON', chance: 21, xpMult: 0, goldMult: 0, hpBonus: 30, mpBonus: 0, bonusText: '+30 Max HP' },
  { id: 'ranger', name: 'Nişancı (Ranger)', rarity: 'COMMON', chance: 16, xpMult: 0.05, goldMult: 0, hpBonus: 20, mpBonus: 20, bonusText: '+%5 XP • +20 HP/MP' },
  { id: 'assassin', name: 'Suikastçı (Assassin)', rarity: 'RARE', chance: 14, xpMult: 0.10, goldMult: 0.05, hpBonus: 25, mpBonus: 25, bonusText: '+%10 XP • +%5 Altın' },
  { id: 'tanker', name: 'Tank (Tanker)', rarity: 'RARE', chance: 12, xpMult: 0.06, goldMult: 0, hpBonus: 110, mpBonus: 10, bonusText: '+110 Max HP • +%6 XP' },
  { id: 'healer', name: 'Şifacı (Healer)', rarity: 'RARE', chance: 10, xpMult: 0.08, goldMult: 0.05, hpBonus: 70, mpBonus: 60, bonusText: '+%8 XP • +70 HP • +60 MP' },
  { id: 'mage', name: 'Büyücü (Mage)', rarity: 'EPIC', chance: 8, xpMult: 0.15, goldMult: 0.10, hpBonus: 35, mpBonus: 95, bonusText: '+%15 XP • +95 Max MP' },
  { id: 'sword_master', name: 'Kılıç Ustası (Sword Master)', rarity: 'EPIC', chance: 7, xpMult: 0.17, goldMult: 0.12, hpBonus: 70, mpBonus: 30, bonusText: '+%17 XP • +%12 Altın • +70 HP' },
  { id: 'necromancer', name: 'Nekromanser', rarity: 'LEGENDARY', chance: 5, xpMult: 0.25, goldMult: 0.15, hpBonus: 85, mpBonus: 130, bonusText: '+%25 XP • +%15 Altın • +130 MP' },
  { id: 'frost_sov', name: 'Buz Hükümdarı (Frost)', rarity: 'LEGENDARY', chance: 4, xpMult: 0.27, goldMult: 0.18, hpBonus: 100, mpBonus: 150, bonusText: '+%27 XP • +%18 Altın • +150 MP' },
  { id: 'shadow_monarch', name: 'Shadow Monarch', rarity: 'MYTHIC', chance: 2, xpMult: 0.35, goldMult: 0.25, hpBonus: 180, mpBonus: 180, bonusText: '+%35 XP • +%25 Altın • +180 HP/MP' },
  { id: 'national', name: 'Ulusal Seviye Avcı', rarity: 'MYTHIC', chance: 1, xpMult: 0.42, goldMult: 0.30, hpBonus: 220, mpBonus: 200, bonusText: '+%42 XP • +%30 Altın • +220 HP' }
];

const TITLES = [
  { id: 'weakest', name: 'Zayıf Avcı (Weakest)', rarity: 'COMMON', chance: 21, xpMult: 0, goldMult: 0, hpBonus: 0, mpBonus: 0, bonusText: 'Başlangıç ünvanı' },
  { id: 'double_dung', name: 'Çift Zindan Kurtulanı', rarity: 'COMMON', chance: 16, xpMult: 0.05, goldMult: 0, hpBonus: 20, mpBonus: 10, bonusText: '+%5 XP • +20 Max HP' },
  { id: 'wolf_slayer', name: 'Wolf Slayer (Kurt Avcısı)', rarity: 'RARE', chance: 14, xpMult: 0.08, goldMult: 0, hpBonus: 30, mpBonus: 0, bonusText: '+%8 XP • +30 Max HP' },
  { id: 'dungeon_conq', name: 'Zindan Fatihi', rarity: 'RARE', chance: 12, xpMult: 0.06, goldMult: 0.10, hpBonus: 45, mpBonus: 20, bonusText: '+%6 XP • +%10 Altın • +45 HP' },
  { id: 's_awakened', name: 'S-Rank Uyanmış', rarity: 'RARE', chance: 10, xpMult: 0.12, goldMult: 0.05, hpBonus: 50, mpBonus: 40, bonusText: '+%12 XP • +50 HP • +40 MP' },
  { id: 'one_man_army', name: 'Tek Kişilik Ordu', rarity: 'EPIC', chance: 8, xpMult: 0.16, goldMult: 0.10, hpBonus: 65, mpBonus: 45, bonusText: '+%16 XP • +%10 Altın • +65 HP' },
  { id: 'jeju_hero', name: 'Jeju Adası Kahramanı', rarity: 'EPIC', chance: 7, xpMult: 0.18, goldMult: 0.14, hpBonus: 80, mpBonus: 50, bonusText: '+%18 XP • +%14 Altın • +80 HP' },
  { id: 'red_gate', name: 'Kızıl Kapı Hükümdarı', rarity: 'LEGENDARY', chance: 5, xpMult: 0.25, goldMult: 0.16, hpBonus: 110, mpBonus: 100, bonusText: '+%25 XP • +%16 Altın • +110 HP' },
  { id: 'demon_castle', name: 'Şeytan Kalesi Fatihi', rarity: 'LEGENDARY', chance: 4, xpMult: 0.28, goldMult: 0.20, hpBonus: 130, mpBonus: 120, bonusText: '+%28 XP • +%20 Altın • +130 HP' },
  { id: 'adversity', name: 'Zorlukları Aşan', rarity: 'MYTHIC', chance: 2, xpMult: 0.36, goldMult: 0.25, hpBonus: 165, mpBonus: 160, bonusText: '+%36 XP • +%25 Altın • +165 HP/MP' },
  { id: 'abs_sov', name: 'Mutlak Hükümdar', rarity: 'MYTHIC', chance: 1, xpMult: 0.44, goldMult: 0.32, hpBonus: 210, mpBonus: 200, bonusText: '+%44 XP • +%32 Altın • +210 HP/MP' }
];

const BOSSES = [
  { name: 'Cehennem Köpeği Cerberus', maxHp: 1000, xp: 300, gold: 250, spins: 2 },
  { name: 'Kan Kızılı Komutan Igris', maxHp: 1800, xp: 450, gold: 350, spins: 2 },
  { name: 'Yüce Şaman Kargalgan', maxHp: 2800, xp: 650, gold: 500, spins: 3 },
  { name: 'Karınca Kral Beru', maxHp: 4500, xp: 900, gold: 750, spins: 3 },
  { name: 'Yıkım Hükümdarı Antares', maxHp: 7000, xp: 1400, gold: 1200, spins: 5 }
];

const DEFAULT_REWARDS = [
  { id: 'rw1', name: '15 Dk Sosyal Medya / YouTube Molası', cost: 60 },
  { id: 'rw2', name: 'Sevdiğin Bir Kahve / İçecek', cost: 100 },
  { id: 'rw3', name: '1 Bölüm Dizi veya Anime İzle', cost: 140 },
  { id: 'rw4', name: '1 Saat Suçluluk Duymadan Oyun', cost: 180 },
  { id: 'rw5', name: 'Kendine Tatlı / Atıştırmalık Ismarla', cost: 220 },
  { id: 'rw6', name: 'Film Gecesi (Tam Film + İçecek)', cost: 320 },
  { id: 'rw7', name: 'Dışarıda Sevdiğin Yemeği Ye', cost: 500 },
  { id: 'rw8', name: 'Yarım Gün Tamamen Serbest Mola', cost: 800 }
];

// ALL 6 SHADOWS WIRED TO REAL GAMEPLAY BONUSES
const SHADOWS = [
  { id: 'igris', name: 'Igris (Kan Kızılı Şövalye)', minLevel: 2, role: 'Odak & Disiplin Muhafızı', bonus: '+%10 XP' },
  { id: 'tank', name: 'Tank (Buz Ayısı)', minLevel: 4, role: 'Sağlık & VIT Koruyucusu', bonus: '+50 Max HP' },
  { id: 'iron', name: 'Iron (Kalkan Ustası)', minLevel: 6, role: 'Günlük Seri Kalkanı', bonus: '-%25 Yorgunluk & +1 Kalkan' },
  { id: 'tusk', name: 'Tusk (Yüce Şaman)', minLevel: 9, role: 'Zeka & Öğrenme Büyücüsü', bonus: '+%15 INT (Max MP Artışı)' },
  { id: 'beru', name: 'Beru (Karınca Kral)', minLevel: 12, role: 'S-Seviye Hız Komutanı', bonus: '+%20 Boss Hasarı & +%10 Altın' },
  { id: 'bellion', name: 'Bellion (Büyük Mareşal)', minLevel: 18, role: 'Gölge Ordusu Başkomutanı', bonus: '+%15 Tüm XP & +%15 Boss Hasarı' }
];

const SYSTEM_THEMES = [
  { id: 'ice', name: 'Buz Mavisi', minLevel: 1, swatch: '#3898ff' },
  { id: 'monarch', name: 'Gölge Moru', minLevel: 8, swatch: '#a855f7' },
  { id: 'crimson', name: 'Kızıl Kapı', minLevel: 15, swatch: '#f43f5e' }
];

const SYSTEM_POTIONS = [
  { id: 'xp_boost', name: '2× XP İksiri (30 Dk)', desc: '30 dakika boyunca kazanılan tüm XP 2 katına çıkar.', cost: 120 },
  { id: 'vital_elixir', name: 'HP/MP Yenileme İksiri', desc: 'HP ve MP tamamen yenilenir, yorgunluk azalır.', cost: 50 },
  { id: 'stat_scroll', name: 'Stat Sıfırlama Parşömeni', desc: 'Tüm stat puanlarını serbest puana iade eder.', cost: 150 }
];

const ACHIEVEMENTS = [
  { id: 'first_quest', title: 'İlk Adım', desc: 'İlk görevini tamamla', gold: 30, spins: 0, check: s => (s.metrics?.totalQuestsCompleted || 0) >= 1 },
  { id: 'quest_10', title: 'Uyanmış Avcı', desc: '10 görev tamamla', gold: 60, spins: 1, check: s => (s.metrics?.totalQuestsCompleted || 0) >= 10 },
  { id: 'quest_50', title: 'S-Rank Disiplin', desc: '50 görev tamamla', gold: 200, spins: 3, check: s => (s.metrics?.totalQuestsCompleted || 0) >= 50 },
  { id: 'first_boss', title: 'İlk Boss\'u Yen', desc: '1 Zindan Patronunu yen', gold: 100, spins: 2, check: s => (s.metrics?.bossesDefeated || 0) >= 1 },
  { id: 'streak_7', title: '7 Gün Seri', desc: '7 günlük seriye ulaş', gold: 150, spins: 2, check: s => Math.max(s.streak || 1, s.metrics?.maxStreak || 1) >= 7 },
  { id: 'first_mythic', title: 'İlk Mythic', desc: 'MYTHIC nadirlikte özellik çıkar', gold: 200, spins: 2, check: s => !!s.metrics?.mythicRolled },
  { id: 'focus_3', title: 'Zindan Ustası', desc: '3 Odak Zindanı tamamla', gold: 80, spins: 1, check: s => (s.metrics?.focusCompleted || 0) >= 3 },
  { id: 'level_10', title: 'Gölge Komutanı', desc: 'Seviye 10\'a ulaş', gold: 150, spins: 2, check: s => (s.level || 1) >= 10 }
];

function getDateKey(offsetDays = 0) {
  return new Date(Date.now() + offsetDays * 86400000).toISOString().slice(0, 10);
}

function isQuestForToday(q) {
  const todayKey = getDateKey(0);
  if (q.deferredUntil && q.deferredUntil > todayKey) return false;
  if (q.days && q.days.length > 0 && !q.days.includes(new Date().getDay())) return false;
  return true;
}

function applyTheme(themeId) {
  const valid = SYSTEM_THEMES.find(t => t.id === themeId) || SYSTEM_THEMES[0];
  document.documentElement.dataset.theme = valid.id;
  document.querySelectorAll('.holo-card[data-frame-injected="1"]').forEach(updateArmorSvgGeometry);
  if (typeof lastRadarKey !== 'undefined') {
    lastRadarKey = '';
    if (typeof renderRadarChart === 'function') renderRadarChart();
  }
}

const ICON_FLAME = `<svg width="18" height="18" style="color:#7dd3fc;margin-top:2px;flex-shrink:0;" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M8.5 14.5A2.5 2.5 0 0 0 11 12c0-1.38-.5-2-1-3-1.072-2.143-.224-4.054 2-6 .5 2.5 2 4.9 4 6.5 2 1.6 3 3.5 3 5.5a7 7 0 1 1-14 0c0-1.153.433-2.294 1-3a2.5 2.5 0 0 0 2.5 2.5z"/></svg>`;
const ICON_LOCK = `<svg width="18" height="18" style="color:rgba(154,216,255,0.55);margin-top:2px;flex-shrink:0;" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect width="18" height="11" x="3" y="11" rx="2" ry="2"/><path d="M7 11V7a5 5 0 0 1 10 0v4"/></svg>`;

function getDefaultState() {
  const now = new Date();
  const soon = new Date(now.getTime() + 15 * 60000);
  const pad = n => String(n).padStart(2, '0');
  const soonTime = `${pad(soon.getHours())}:${pad(soon.getMinutes())}`;
  return {
    playerName: 'Sung Jin-Woo',
    level: 1,
    xp: 20,
    gold: 80,
    hp: 130,
    mp: 50,
    streak: 1,
    streakShields: 1,
    ironShieldGranted: false,
    freePoints: 2,
    freeSpins: 3,
    raceId: 'human',
    classId: 'fighter',
    titleId: 'weakest',
    soundEnabled: true,
    hapticEnabled: true,
    onboardingDismissed: false,
    infiniteGold: false,
    notifEnabled: false,
    ownedItems: [],
    theme: 'ice',
    coupons: [],
    weeklyLog: {},
    metrics: { totalQuestsCompleted: 0, bossesDefeated: 0, focusCompleted: 0, mythicRolled: false, maxStreak: 1 },
    claimedAchievements: [],
    notifiedAchievements: [],
    pendingSpins: { race: null, class: null, title: null },
    xpBoostUntil: 0,
    fatigueOffset: 0,
    bossIdx: 0,
    bossHp: 1000,
    activityHistory: {},
    customRewards: DEFAULT_REWARDS.map(r => ({ ...r })),
    dailyCompletedCount: 0,
    dailyBonusClaimed: false,
    lastActiveDate: now.toISOString().slice(0, 10),
    stats: { STR: 10, AGI: 10, VIT: 10, INT: 10, PER: 10 },
    quests: [
      { id: 'q1', title: 'Su İçmeyi Hatırla (8 Bardak)', note: 'Her bardakta +1 işaretle', stat: 'VIT', rank: 'D', type: 'daily', time: '', target: 8, progress: 0, days: [], subtasks: [], deferredUntil: null, completed: false, snoozedUntil: null },
      { id: 'q2', title: '25 Dakika Odaklı Çalışma', note: 'Altındaki ODAK butonuyla sayacı başlatabilirsin', stat: 'INT', rank: 'C', type: 'daily', time: '', target: 1, progress: 0, days: [], subtasks: [], deferredUntil: null, completed: false, snoozedUntil: null },
      { id: 'q3', title: 'Gözleri Dinlendir & Kısa Esneme', note: 'Ekrandan uzaklaşıp 20 sn uzağa bak', stat: 'PER', rank: 'E', type: 'daily', time: soonTime, target: 1, progress: 0, days: [], subtasks: [], deferredUntil: null, completed: false, snoozedUntil: null }
    ],
    logs: [
      { time: `${pad(now.getHours())}:${pad(now.getMinutes())}`, text: 'Sistem başlatıldı. [Oyuncu] olarak uyanış gerçekleşti.', type: 'system' }
    ]
  };
}

let state = loadState();
let currentTab = 'quests';
let currentFilter = 'all';
let searchQuery = '';
let statFilter = 'ALL';
let otherDaysExpanded = null; // null = auto (expand when no today quests, collapse otherwise)
let quickAddType = 'daily';
const pendingSpinChoices = { race: null, class: null, title: null };
function syncPendingSpinsFromState() {
  const saved = (state && state.pendingSpins) || {};
  const pools = { race: RACES, class: CLASSES, title: TITLES };
  ['race', 'class', 'title'].forEach(kind => {
    const entry = saved[kind];
    if (entry && entry.prevId && entry.nextId) {
      const prev = pools[kind].find(x => x.id === entry.prevId);
      const next = pools[kind].find(x => x.id === entry.nextId);
      pendingSpinChoices[kind] = (prev && next) ? { prev, next } : null;
    } else {
      pendingSpinChoices[kind] = null;
    }
  });
}
function persistPendingSpinsToState() {
  state.pendingSpins = {
    race: pendingSpinChoices.race ? { prevId: pendingSpinChoices.race.prev.id, nextId: pendingSpinChoices.race.next.id } : null,
    class: pendingSpinChoices.class ? { prevId: pendingSpinChoices.class.prev.id, nextId: pendingSpinChoices.class.next.id } : null,
    title: pendingSpinChoices.title ? { prevId: pendingSpinChoices.title.prev.id, nextId: pendingSpinChoices.title.next.id } : null
  };
}
syncPendingSpinsFromState();
let modalSubtasks = [];
let activeDueQuestId = null;
const penalizedOverdueIds = new Set();
const completingIds = new Set();
const pendingExitTimers = new Map();
let pendingBossKillTimer = null;

function getCurrentRace() { return RACES.find(r => r.id === state.raceId) || RACES[0]; }
function getCurrentClass() { return CLASSES.find(c => c.id === state.classId) || CLASSES[0]; }
function getCurrentTitle() { return TITLES.find(t => t.id === state.titleId) || TITLES[0]; }

function getEffectiveStats() {
  const base = state.stats || { STR: 10, AGI: 10, VIT: 10, INT: 10, PER: 10 };
  const tuskBonus = state.level >= 9 ? Math.round(base.INT * 0.15) : 0; // Tusk (Lv 9): +%15 INT
  return {
    STR: base.STR,
    AGI: base.AGI,
    VIT: base.VIT,
    INT: base.INT + tuskBonus,
    PER: base.PER,
    intBonus: tuskBonus
  };
}

function getMaxHp() {
  const rObj = getCurrentRace(), cObj = getCurrentClass(), tObj = getCurrentTitle();
  const eff = getEffectiveStats();
  const tankBonus = state.level >= 4 ? 50 : 0; // Tank (Lv 4): +50 Max HP
  return 100 + (eff.VIT - 10) * 15 + tankBonus + (rObj.hpBonus || 0) + (cObj.hpBonus || 0) + (tObj.hpBonus || 0);
}

function getMaxMp() {
  const cObj = getCurrentClass(), tObj = getCurrentTitle();
  const eff = getEffectiveStats();
  return 50 + (eff.INT - 10) * 10 + (cObj.mpBonus || 0) + (tObj.mpBonus || 0);
}

function getFatigue() {
  const pendingCount = state.quests.filter(q => !q.completed).length;
  let raw = Math.max(0, pendingCount * 5 - (state.fatigueOffset || 0));
  if (state.level >= 6) raw = Math.round(raw * 0.75); // Iron (Lv 6): -%25 Yorgunluk
  return raw;
}

function clampVitals() {
  const maxHp = getMaxHp(), maxMp = getMaxMp();
  if (typeof state.hp !== 'number' || Number.isNaN(state.hp)) state.hp = maxHp;
  if (typeof state.mp !== 'number' || Number.isNaN(state.mp)) state.mp = maxMp;
  state.hp = Math.max(Math.round(maxHp * 0.1), Math.min(maxHp, Math.round(state.hp)));
  state.mp = Math.max(0, Math.min(maxMp, Math.round(state.mp)));
}

function normalizeState(parsed) {
  const today = getDateKey(0);
  if (typeof parsed.streakShields !== 'number') parsed.streakShields = 1;
  if (typeof parsed.hapticEnabled !== 'boolean') parsed.hapticEnabled = true;
  if (typeof parsed.ironShieldGranted !== 'boolean') parsed.ironShieldGranted = parsed.level >= 6;
  if (!parsed.raceId) parsed.raceId = 'human';
  if (!parsed.classId) parsed.classId = 'fighter';
  if (!parsed.titleId) parsed.titleId = 'weakest';
  if (!parsed.theme || !SYSTEM_THEMES.some(t => t.id === parsed.theme)) parsed.theme = 'ice';
  if (!Array.isArray(parsed.ownedItems)) parsed.ownedItems = [];
  if (!Array.isArray(parsed.coupons)) parsed.coupons = [];
  if (!parsed.weeklyLog || typeof parsed.weeklyLog !== 'object') parsed.weeklyLog = {};
  if (!parsed.metrics || typeof parsed.metrics !== 'object') {
    const histTotal = Object.values(parsed.activityHistory || {}).reduce((a, b) => a + (Number(b) || 0), 0);
    parsed.metrics = {
      totalQuestsCompleted: histTotal,
      bossesDefeated: parsed.bossIdx || 0,
      focusCompleted: 0,
      mythicRolled: [parsed.raceId, parsed.classId, parsed.titleId].some(id =>
        RACES.concat(CLASSES, TITLES).some(x => x.id === id && x.rarity === 'MYTHIC')
      ),
      maxStreak: parsed.streak || 1
    };
  }
  if (!Array.isArray(parsed.claimedAchievements)) parsed.claimedAchievements = [];
  if (!Array.isArray(parsed.notifiedAchievements)) parsed.notifiedAchievements = [...parsed.claimedAchievements];
  if (!parsed.pendingSpins || typeof parsed.pendingSpins !== 'object') parsed.pendingSpins = { race: null, class: null, title: null };
  if (typeof parsed.xpBoostUntil !== 'number') parsed.xpBoostUntil = 0;
  if (typeof parsed.fatigueOffset !== 'number' || Number.isNaN(parsed.fatigueOffset)) parsed.fatigueOffset = 0;
  if (typeof parsed.bossIdx !== 'number') parsed.bossIdx = 0;
  if (typeof parsed.bossHp !== 'number') parsed.bossHp = BOSSES[parsed.bossIdx % BOSSES.length].maxHp;
  if (!parsed.activityHistory || typeof parsed.activityHistory !== 'object') parsed.activityHistory = {};
  if (!Array.isArray(parsed.customRewards)) parsed.customRewards = DEFAULT_REWARDS.map(r => ({ ...r }));
  if (typeof parsed.freeSpins !== 'number') parsed.freeSpins = 2;
  parsed.quests = (parsed.quests || []).map(q => {
    const subtasks = Array.isArray(q.subtasks) ? q.subtasks : [];
    const target = subtasks.length > 0 ? subtasks.length : Math.max(1, Number(q.target) || 1);
    const progress = subtasks.length > 0
      ? subtasks.filter(s => s.done).length
      : (q.completed ? target : Math.min(target, Number(q.progress) || 0));
    const deferredUntil = q.deferredUntil && q.deferredUntil > today ? q.deferredUntil : null;
    return { days: [], ...q, subtasks, target, progress, deferredUntil };
  });
  return parsed;
}

function loadState() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      const today = getDateKey(0);
      normalizeState(parsed);
      if (parsed.lastActiveDate !== today) {
        const missedDaily = (parsed.dailyCompletedCount || 0) === 0;
        parsed.lastActiveDate = today;
        parsed.dailyCompletedCount = 0;
        parsed.dailyBonusClaimed = false;
        parsed.fatigueOffset = 0;
        parsed.quests = (parsed.quests || []).map(q => {
          const clearedDefer = q.deferredUntil && q.deferredUntil <= today ? null : q.deferredUntil;
          if (q.type === 'daily') {
            const resetSubs = Array.isArray(q.subtasks) ? q.subtasks.map(s => ({ ...s, done: false })) : [];
            return { ...q, completed: false, progress: 0, subtasks: resetSubs, deferredUntil: clearedDefer, snoozedUntil: null };
          }
          return { ...q, deferredUntil: clearedDefer };
        });
        if (missedDaily) {
          if (parsed.streakShields > 0) {
            parsed.streakShields -= 1;
          } else {
            parsed.streak = 1;
            if (typeof parsed.hp === 'number') parsed.hp = Math.max(15, Math.round(parsed.hp * 0.75));
            const hasPenalty = parsed.quests.some(q => q.isPenalty && !q.completed);
            if (!hasPenalty) {
              parsed.quests.unshift({
                id: 'penalty_' + Date.now(),
                title: '[CEZA GÖREVİ] 10 Dk Telafi Odak / Esneme',
                note: 'Dünkü görevler eksik kaldığı için sistem telafi görevi atadı',
                stat: 'VIT', rank: 'C', type: 'once', time: '', target: 1, progress: 0, days: [], subtasks: [], deferredUntil: null, isPenalty: true, completed: false, snoozedUntil: null
              });
            }
          }
        } else {
          parsed.streak = (parsed.streak || 1) + 1;
          parsed.metrics.maxStreak = Math.max(parsed.metrics.maxStreak || 1, parsed.streak);
        }
      }
      INFINITE_GOLD_TEST = parsed.infiniteGold === true;
      return parsed;
    }
  } catch (e) {}
  return getDefaultState();
}

let saveTimer = null;
function flushSaveState() {
  if (saveTimer) { clearTimeout(saveTimer); saveTimer = null; }
  try { localStorage.setItem(STORAGE_KEY, JSON.stringify(state)); } catch (e) {}
}
function saveState() {
  clearTimeout(saveTimer);
  saveTimer = setTimeout(flushSaveState, 160);
}
window.addEventListener('pagehide', flushSaveState);
window.addEventListener('beforeunload', flushSaveState);

// =========================================================================
// 4. AUDIO, FLOATING COMBAT TEXT & VISUAL FX
// =========================================================================
const audioPool = typeof CHIME_DATA_URI !== 'undefined'
  ? [new Audio(CHIME_DATA_URI), new Audio(CHIME_DATA_URI)]
  : [];
audioPool.forEach(a => { a.preload = 'auto'; });
let audioIdx = 0;
let sharedAudioCtx = null;

function getAudioContext() {
  try {
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) return null;
    if (!sharedAudioCtx) sharedAudioCtx = new AudioCtx();
    if (sharedAudioCtx.state === 'suspended') {
      sharedAudioCtx.resume().catch(() => {});
    }
    return sharedAudioCtx;
  } catch (e) {
    return null;
  }
}

['pointerdown', 'keydown'].forEach(ev => {
  window.addEventListener(ev, () => {
    if (state && state.soundEnabled) getAudioContext();
  }, { passive: true });
});

function playTone(ctx, { type = 'sine', freq = 440, freqEnd = null, delay = 0, dur = 0.08, gain = 0.08, filterHz = 4200 }) {
  try {
    const t0 = ctx.currentTime + delay;
    const osc = ctx.createOscillator();
    const filter = ctx.createBiquadFilter();
    const amp = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(Math.max(20, freq), t0);
    if (freqEnd && freqEnd !== freq) {
      osc.frequency.exponentialRampToValueAtTime(Math.max(20, freqEnd), t0 + dur);
    }
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(filterHz, t0);
    amp.gain.setValueAtTime(0.0001, t0);
    amp.gain.linearRampToValueAtTime(gain, t0 + Math.min(0.012, dur * 0.25));
    amp.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    osc.connect(filter);
    filter.connect(amp);
    amp.connect(ctx.destination);
    osc.start(t0);
    osc.stop(t0 + dur + 0.02);
  } catch (e) {}
}

function playNoiseBurst(ctx, { delay = 0, dur = 0.06, gain = 0.05, filterHz = 1800 }) {
  try {
    const sampleRate = ctx.sampleRate || 44100;
    const len = Math.max(1, Math.floor(sampleRate * dur));
    const buf = ctx.createBuffer(1, len, sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < len; i++) data[i] = Math.random() * 2 - 1;
    const t0 = ctx.currentTime + delay;
    const src = ctx.createBufferSource();
    src.buffer = buf;
    const filter = ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(filterHz, t0);
    filter.Q.setValueAtTime(1.2, t0);
    const amp = ctx.createGain();
    amp.gain.setValueAtTime(gain, t0);
    amp.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    src.connect(filter);
    filter.connect(amp);
    amp.connect(ctx.destination);
    src.start(t0);
  } catch (e) {}
}

const SFX_FILES = {
  boss_impact: './sfx/boss_impact.mp3',
  levelup: './sfx/levelup.mp3',
  complete: './sfx/complete.mp3',
  portal_alert: './sfx/portal_alert.mp3',
  shop_progress: './sfx/shop_progress.mp3',
  error: './sfx/error.mp3'
};
const SFX_POOLS = {};
const sfxIdx = {};
Object.entries(SFX_FILES).forEach(([key, src]) => {
  SFX_POOLS[key] = key === 'boss_impact' ? [new Audio(src)] : [new Audio(src), new Audio(src)];
  SFX_POOLS[key].forEach(a => { a.preload = 'auto'; });
  sfxIdx[key] = 0;
});

function playSfxFile(key, { volume = 0.75, rate = 1.0, startAt = 0, maxDurMs = 0 } = {}) {
  const pool = SFX_POOLS[key];
  if (!pool || !pool.length) return false;
  try {
    const idx = sfxIdx[key]++ % pool.length;
    const a = pool[idx];
    if (a._stopTimer) { clearTimeout(a._stopTimer); a._stopTimer = null; }
    a.pause();
    a.volume = Math.max(0, Math.min(1, volume));
    a.playbackRate = rate;
    const seek = () => {
      try { a.currentTime = startAt; } catch (e) {}
    };
    if (a.readyState >= 1 || startAt === 0) {
      seek();
    } else {
      a.addEventListener('loadedmetadata', seek, { once: true });
    }
    const p = a.play();
    if (p && typeof p.catch === 'function') p.catch(() => {});
    if (maxDurMs > 0) {
      a._stopTimer = setTimeout(() => {
        try { a.pause(); } catch (e) {}
        a._stopTimer = null;
      }, maxDurMs);
    }
    return true;
  } catch (e) {
    return false;
  }
}

function playCustomChime(volume = 0.7, rate = 1.0) {
  if (!audioPool.length) return false;
  try {
    const a = audioPool[audioIdx++ % audioPool.length];
    a.currentTime = 0;
    a.volume = volume;
    a.playbackRate = rate;
    a.play().catch(() => {});
    return true;
  } catch (e) {
    return false;
  }
}

function playSystemSound(type) {
  if (!state.soundEnabled) return;
  const ctx = getAudioContext();

  if (type === 'click') {
    if (ctx) playTone(ctx, { type: 'triangle', freq: 1380, freqEnd: 1820, dur: 0.04, gain: 0.06, filterHz: 4800 });
    else playCustomChime(0.25, 1.3);
    return;
  }

  if (type === 'spin_tick') {
    if (ctx) playTone(ctx, { type: 'triangle', freq: 1050, freqEnd: 780, dur: 0.022, gain: 0.055, filterHz: 3600 });
    else playCustomChime(0.22, 1.4);
    return;
  }

  if (type === 'progress') {
    if (!playSfxFile('shop_progress', { volume: 0.52, rate: 1.25 })) {
      playCustomChime(0.42, 1.18);
    }
    return;
  }

  if (type === 'shop') {
    if (!playSfxFile('shop_progress', { volume: 0.72, rate: 1.0 })) {
      playCustomChime(0.55, 1.2);
    }
    return;
  }

  if (type === 'complete') {
    if (!playSfxFile('complete', { volume: 0.76, rate: 1.0 })) {
      playCustomChime(0.62, 1.0);
    }
    return;
  }

  if (type === 'dungeon_clear') {
    playSfxFile('complete', { volume: 0.8, rate: 1.1 });
    if (ctx) {
      [587.33, 783.99, 987.77].forEach((f, idx) => {
        playTone(ctx, { type: 'sine', freq: f, delay: idx * 0.055, dur: 0.22, gain: 0.05, filterHz: 4800 });
      });
    }
    return;
  }

  if (type === 'levelup') {
    playSfxFile('levelup', { volume: 0.85, rate: 1.0 });
    if (ctx) playTone(ctx, { type: 'sine', freq: 110, freqEnd: 55, dur: 0.26, gain: 0.12, filterHz: 560 });
    return;
  }

  if (type === 'spin_rare') {
    if (!playSfxFile('boss_impact', { volume: 0.88, rate: 1.0, startAt: 0 })) {
      playCustomChime(0.85, 1.05);
    }
    return;
  }

  if (type === 'boss_hit') {
    if (ctx) {
      playTone(ctx, { type: 'sawtooth', freq: 220, freqEnd: 70, dur: 0.09, gain: 0.08, filterHz: 1400 });
      playNoiseBurst(ctx, { delay: 0.01, dur: 0.065, gain: 0.06, filterHz: 2100 });
    } else {
      playCustomChime(0.45, 0.78);
    }
    return;
  }

  if (type === 'boss_kill') {
    if (ctx) {
      playTone(ctx, { type: 'sine', freq: 120, freqEnd: 36, dur: 0.24, gain: 0.16, filterHz: 480 });
      playNoiseBurst(ctx, { delay: 0, dur: 0.13, gain: 0.08, filterHz: 2500 });
    }
    playSfxFile('levelup', { volume: 0.85, rate: 0.94 });
    return;
  }

  if (type === 'alert') {
    if (!playSfxFile('portal_alert', { volume: 0.82, rate: 1.05 })) {
      playCustomChime(0.85, 0.82);
    }
    return;
  }

  if (type === 'dungeon_start') {
    if (!playSfxFile('portal_alert', { volume: 0.72, rate: 0.86 })) {
      playCustomChime(0.6, 0.92);
    }
    return;
  }

  if (type === 'error') {
    if (!playSfxFile('error', { volume: 0.65, rate: 1.0 })) {
      playCustomChime(0.45, 0.72);
    }
    return;
  }

  if (type === 'delete') {
    if (ctx) {
      playTone(ctx, { type: 'triangle', freq: 340, freqEnd: 200, dur: 0.09, gain: 0.07, filterHz: 1200 });
    } else {
      playCustomChime(0.35, 0.72);
    }
    return;
  }

  playCustomChime(0.55, 1.0);
}

function spawnFloatingText(text, x, y, variant = '') {
  if (prefersReducedMotion()) return;
  const el = document.createElement('div');
  el.className = `float-combat-text ${variant}`;
  el.textContent = text;
  el.style.left = `${Math.max(60, Math.min(window.innerWidth - 60, x))}px`;
  el.style.top = `${Math.max(40, Math.min(window.innerHeight - 60, y))}px`;
  document.body.appendChild(el);
  setTimeout(() => el.remove(), 1200);
}

function spawnManaSparks(cx, cy, color = '#9ad8ff', count = 9) {
  if (prefersReducedMotion()) return;
  const frag = document.createDocumentFragment();
  const sparks = [];
  for (let i = 0; i < count; i++) {
    const angle = (Math.PI * 2 * i) / count + (Math.random() - 0.5) * 0.45;
    const dist = 42 + Math.random() * 68;
    const tx = Math.cos(angle) * dist;
    const ty = Math.sin(angle) * dist;
    const sp = document.createElement('div');
    sp.className = 'mana-spark';
    sp.style.left = `${cx}px`;
    sp.style.top = `${cy}px`;
    sp.style.background = color;
    sp.style.boxShadow = `0 0 8px ${color}`;
    sp.style.setProperty('--tx', `${tx.toFixed(1)}px`);
    sp.style.setProperty('--ty', `${ty.toFixed(1)}px`);
    frag.appendChild(sp);
    sparks.push(sp);
  }
  document.body.appendChild(frag);
  setTimeout(() => sparks.forEach(sp => sp.remove()), 850);
}

function spawnLevelUpShockwave() {
  if (prefersReducedMotion()) return;
  const r1 = document.createElement('div');
  r1.className = 'lvlup-shockwave';
  const r2 = document.createElement('div');
  r2.className = 'lvlup-shockwave lvlup-shockwave-2';
  document.body.appendChild(r1);
  document.body.appendChild(r2);
  spawnManaSparks(window.innerWidth / 2, window.innerHeight / 2, '#9ad8ff', 10);
  setTimeout(() => { r1.remove(); r2.remove(); }, 1150);
}

function triggerRarityBurst(rarity) {
  if (prefersReducedMotion()) return;
  if (rarity !== 'LEGENDARY' && rarity !== 'MYTHIC') return;
  const overlay = document.getElementById('rarity-burst-overlay');
  if (!overlay) return;
  overlay.className = '';
  void overlay.offsetWidth; // reflow
  overlay.className = `burst-${rarity}`;
  setTimeout(() => { overlay.className = ''; }, 1150);
}

function animateLevelCounter(fromLv, toLv) {
  const el = document.getElementById('lvlup-number');
  if (!el) return;
  if (prefersReducedMotion() || fromLv >= toLv) {
    el.textContent = `LV. ${toLv}`;
    return;
  }
  const start = performance.now();
  const dur = 520;
  function step(now) {
    const t = Math.min(1, (now - start) / dur);
    const val = Math.round(fromLv + (toLv - fromLv) * t);
    el.textContent = `LV. ${val}`;
    if (t < 1) requestAnimationFrame(step);
  }
  requestAnimationFrame(step);
}

function getXpNeeded(level) { return Math.floor(100 * Math.pow(1.28, level - 1)); }
function getHunterRank(level) {
  if (level >= 20) return { letter: 'S', title: 'Gölge Hükümdarı', job: 'Shadow Monarch' };
  if (level >= 15) return { letter: 'A', title: 'Kızıl Kapı Fatihi', job: 'Büyük Büyücü' };
  if (level >= 10) return { letter: 'B', title: 'Usta Avcı', job: 'Nekromanser' };
  if (level >= 6) return { letter: 'C', title: 'Sistem Oyuncusu', job: 'Gölge Adayı' };
  if (level >= 3) return { letter: 'D', title: 'Gelişen Avcı', job: 'Savaşçı' };
  return { letter: 'E', title: 'Zayıf Avcı', job: 'Uyanmış Avcı' };
}

function addLog(text, type = 'info') {
  const now = new Date();
  const pad = n => String(n).padStart(2, '0');
  state.logs.unshift({ time: `${pad(now.getHours())}:${pad(now.getMinutes())}`, text, type });
  if (state.logs.length > 50) state.logs.pop();
}

function escapeHtml(str) {
  return String(str).replace(/[&<>"']/g, m => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[m]));
}

let activeToastTimer = null;
let activeToastRemoveTimer = null;
let lastToastSig = '';
let lastToastAt = 0;

function showToast(title, message, undoFn = null) {
  const container = document.getElementById('toast-container');
  if (!container) return;
  const sig = `${title}|${message}`;
  const now = Date.now();
  if (sig === lastToastSig && now - lastToastAt < 450 && container.children.length > 0) {
    return;
  }
  lastToastSig = sig;
  lastToastAt = now;

  clearTimeout(activeToastTimer);
  clearTimeout(activeToastRemoveTimer);
  activeToastTimer = null;
  activeToastRemoveTimer = null;
  container.innerHTML = '';

  const dur = 500;
  const el = document.createElement('div');
  el.className = 'toast-item animate-holo-in';
  el.innerHTML = `
    <div style="min-width:0;">
      <div class="field-label glow-ice" style="color:var(--ice-bright);">[ ! ] ${escapeHtml(title)}</div>
      <div style="font-size:13px;color:#f0f9ff;margin-top:2px;">${escapeHtml(message)}</div>
    </div>
    ${undoFn ? '<button type="button" class="toast-undo holo-btn holo-btn-primary" style="flex-shrink:0;">Geri Al</button>' : ''}
    <div class="toast-progress" style="--toast-dur:${dur}ms" aria-hidden="true"></div>
  `;
  if (undoFn) {
    el.querySelector('.toast-undo').addEventListener('click', () => {
      clearTimeout(activeToastTimer);
      clearTimeout(activeToastRemoveTimer);
      undoFn();
      el.remove();
    });
  }
  container.appendChild(el);
  activeToastTimer = setTimeout(() => {
    if (el.parentNode) {
      el.classList.add('is-exiting');
      activeToastRemoveTimer = setTimeout(() => el.remove(), 120);
    }
  }, dur);
}

// =========================================================================
// 5. CORE GAMEPLAY: XP, LEVEL UP, BOSS DAMAGE, QUESTS, SUBTASKS & ACHIEVEMENTS
// =========================================================================
function ensureWeeklyDay(dayKey) {
  if (!state.weeklyLog || typeof state.weeklyLog !== 'object') state.weeklyLog = {};
  if (!state.weeklyLog[dayKey]) {
    state.weeklyLog[dayKey] = { quests: 0, xp: 0, stats: { STR: 0, AGI: 0, VIT: 0, INT: 0, PER: 0 } };
  }
  return state.weeklyLog[dayKey];
}

function getUnclaimedAchievementCount() {
  const claimed = new Set(state.claimedAchievements || []);
  return ACHIEVEMENTS.filter(a => a.check(state) && !claimed.has(a.id)).length;
}

function checkAchievements() {
  if (!Array.isArray(state.notifiedAchievements)) state.notifiedAchievements = [];
  const notified = new Set(state.notifiedAchievements);
  ACHIEVEMENTS.forEach(ach => {
    if (ach.check(state) && !notified.has(ach.id)) {
      state.notifiedAchievements.push(ach.id);
      notified.add(ach.id);
      addLog(`BAŞARIM AÇILDI: ${ach.title} — Gölgeler sekmesinden ödülünü al!`, 'levelup');
      showToast('BAŞARIM AÇILDI', `"${ach.title}" açıldı! Gölgeler sekmesinden ödülünü al.`);
    }
  });
}

function claimAchievement(achId) {
  const ach = ACHIEVEMENTS.find(a => a.id === achId);
  if (!ach) return;
  if (!ach.check(state)) return;
  if (!Array.isArray(state.claimedAchievements)) state.claimedAchievements = [];
  if (state.claimedAchievements.includes(achId)) return;
  state.claimedAchievements.push(achId);
  state.gold += ach.gold || 0;
  state.freeSpins = (state.freeSpins || 0) + (ach.spins || 0);
  const rewardParts = [];
  if (ach.gold) rewardParts.push(`+${ach.gold} Altın`);
  if (ach.spins) rewardParts.push(`+${ach.spins} Çevirme`);
  addLog(`Başarım ödülü alındı: ${ach.title} (${rewardParts.join(' · ')})`, 'levelup');
  playSystemSound('levelup');
  triggerHaptic([20, 35, 25]);
  saveState();
  renderAll();
  showToast('BAŞARIM ÖDÜLÜ', `${ach.title}: ${rewardParts.join(' · ')}`);
}

function grantXp(amount, reasonText, undoFn = null) {
  const race = getCurrentRace(), cls = getCurrentClass(), ttl = getCurrentTitle();
  const igrisBonus = state.level >= 2 ? 0.10 : 0;
  const bellionBonus = state.level >= 18 ? 0.15 : 0; // Bellion (Lv 18): +%15 Tüm XP
  const mult = igrisBonus + bellionBonus + (race.xpMult || 0) + (cls.xpMult || 0) + (ttl.xpMult || 0);
  const boostFactor = Date.now() < (state.xpBoostUntil || 0) ? 2 : 1;
  const totalGain = Math.round(amount * (1 + mult) * boostFactor);
  state.xp += totalGain;
  ensureWeeklyDay(getDateKey(0)).xp += totalGain;

  const prevLevel = state.level;
  let leveledUp = false, levelsGained = 0;
  while (state.xp >= getXpNeeded(state.level)) {
    state.xp -= getXpNeeded(state.level);
    state.level += 1;
    levelsGained += 1;
    state.freePoints += 3;
    Object.keys(state.stats).forEach(k => { state.stats[k] += 1; });
    leveledUp = true;
    addLog(`SEVİYE ATLADIN! Yeni Seviye: ${state.level} (+3 Serbest Puan)`, 'levelup');
    if (state.level === 8) addLog('YENİ TEMA AÇILDI: Gölge Hükümdarı Moru (Ayarlar\'dan seçebilirsin)!', 'levelup');
    if (state.level === 15) addLog('YENİ TEMA AÇILDI: Kızıl Kapı (Ayarlar\'dan seçebilirsin)!', 'levelup');
  }

  // Iron (Lv 6) automatic shield unlock
  if (state.level >= 6 && !state.ironShieldGranted) {
    state.ironShieldGranted = true;
    state.streakShields = (state.streakShields || 0) + 1;
    addLog('Iron (Gölge Ordusu) uyandı: +1 Seri Kalkanı ve -%25 Yorgunluk aktif!', 'levelup');
  }

  checkAchievements();

  if (leveledUp) {
    // Full HP/MP restore on Level Up!
    state.hp = getMaxHp();
    state.mp = getMaxMp();
    playSystemSound('levelup');
    triggerHaptic([30, 50, 30, 50, 60]);
    spawnLevelUpShockwave();

    const rank = getHunterRank(state.level);
    document.getElementById('lvlup-rank-info').textContent = `RANK ${rank.letter} • ${rank.job}`;
    const wrap = document.getElementById('lvlup-cascade-wrap');
    const count = Math.min(3, Math.max(1, levelsGained));
    wrap.innerHTML = Array.from({ length: count }, (_, i) =>
      `<div class="lvlup-cascade" style="animation-delay:${i * 0.12}s;">SEVİYE ATLADIN!</div>`
    ).join('');
    openModal('modal-levelup');
    animateLevelCounter(prevLevel, state.level);
    if (undoFn) showToast('SEVİYE ATLADIN', `${reasonText} (+${totalGain} XP)`, () => { closeAllModals(); undoFn(); });
  } else {
    playSystemSound('complete');
    showToast('BİLDİRİM', `${reasonText} (+${totalGain} XP)`, undoFn);
  }
  return totalGain;
}

function dealBossDamage(rank) {
  const boss = BOSSES[(state.bossIdx || 0) % BOSSES.length];
  const eff = getEffectiveStats();
  const rankMult = { E: 1, D: 1.2, C: 1.5, B: 2, A: 2.6, S: 3.5 }[rank] || 1.2;
  const beruMult = state.level >= 12 ? 0.20 : 0;   // Beru (Lv 12): +%20 Boss Hasarı
  const bellionMult = state.level >= 18 ? 0.15 : 0; // Bellion (Lv 18): +%15 Boss Hasarı
  const critChance = Math.min(0.35, eff.AGI * 0.008); // AGI: Kritik Şansı
  const isCrit = Math.random() < critChance;
  const critMult = isCrit ? 1.5 : 1;

  const baseDmg = (85 + state.level * 12 + eff.STR * 2) * rankMult * (1 + beruMult + bellionMult) * critMult;
  const dmg = Math.round(baseDmg);
  const currentBossHp = typeof state.bossHp === 'number' ? state.bossHp : boss.maxHp;
  state.bossHp = Math.max(0, currentBossHp - dmg);

  // Visual boss hit shake if Shop/Boss panel is visible
  const bossCard = document.getElementById('boss-raid-card');
  if (bossCard && bossCard.offsetParent !== null) {
    bossCard.classList.remove('is-boss-hit');
    void bossCard.offsetWidth;
    bossCard.classList.add('is-boss-hit');
  }

  if (state.bossHp <= 0) {
    playSystemSound('boss_kill');
    state.gold += boss.gold;
    state.freeSpins = (state.freeSpins || 0) + boss.spins;
    state.bossIdx = ((state.bossIdx || 0) + 1) % BOSSES.length;
    const nextBoss = BOSSES[state.bossIdx];
    state.bossHp = nextBoss.maxHp;
    if (!state.metrics) state.metrics = {};
    state.metrics.bossesDefeated = (state.metrics.bossesDefeated || 0) + 1;
    checkAchievements();
    addLog(`BOSS YENİLDİ: ${boss.name}! (+${boss.xp} XP, +${boss.gold} Altın, +${boss.spins} Çevirme Hakkı)`, 'levelup');
    clearTimeout(pendingBossKillTimer);
    pendingBossKillTimer = setTimeout(() => {
      pendingBossKillTimer = null;
      grantXp(boss.xp, `BOSS YENİLDİ: ${boss.name}!`);
      sendBrowserNotif('BOSS RAID TAMAMLANDI', `${boss.name} yenildi! +${boss.xp} XP`);
      saveState();
      renderAll();
    }, 380);
  } else {
    setTimeout(() => playSystemSound('boss_hit'), 260);
  }
  return { dmg, isCrit };
}

function decrementQuestProgress(id) {
  const q = state.quests.find(item => item.id === id);
  if (!q || q.completed || completingIds.has(id)) return;
  if (Array.isArray(q.subtasks) && q.subtasks.length > 0) {
    const lastDoneIdx = q.subtasks.map(s => !!s.done).lastIndexOf(true);
    if (lastDoneIdx === -1) return;
    q.subtasks[lastDoneIdx].done = false;
    q.progress = q.subtasks.filter(s => s.done).length;
  } else {
    const target = Math.max(1, Number(q.target) || 1);
    const step = target >= 100 ? 10 : (target >= 20 ? 5 : 1);
    const cur = Number(q.progress) || 0;
    if (cur <= 0) return;
    q.progress = Math.max(0, cur - step);
  }
  playSystemSound('click');
  triggerHaptic(8);
  saveState();
  renderQuests();
}

function toggleSubtask(qid, subId, triggerEl = null) {
  const q = state.quests.find(item => item.id === qid);
  if (!q || q.completed || completingIds.has(qid) || !Array.isArray(q.subtasks)) return;
  const st = q.subtasks.find(s => s.id === subId);
  if (!st) return;

  const prevSubsSnapshot = q.subtasks.map(s => ({ ...s }));
  st.done = !st.done;
  const doneCount = q.subtasks.filter(s => s.done).length;
  q.target = q.subtasks.length;
  q.progress = doneCount;

  if (doneCount >= q.subtasks.length) {
    completeQuest(qid, triggerEl, prevSubsSnapshot);
    return;
  }
  playSystemSound('progress');
  triggerHaptic(10);
  saveState();
  renderQuests();
}

function completeQuest(id, triggerEl = null, prevSubtasksSnap = null) {
  const q = state.quests.find(item => item.id === id);
  if (!q || q.completed || completingIds.has(id)) return;

  const hasSubtasks = Array.isArray(q.subtasks) && q.subtasks.length > 0;
  const prevSubtasks = prevSubtasksSnap || (hasSubtasks ? q.subtasks.map(s => ({ ...s })) : null);
  const target = hasSubtasks ? q.subtasks.length : Math.max(1, Number(q.target) || 1);
  const prevProgress = prevSubtasksSnap
    ? prevSubtasksSnap.filter(s => s.done).length
    : (Number(q.progress) || 0);

  if (hasSubtasks && !prevSubtasksSnap) {
    const firstUndone = q.subtasks.find(s => !s.done);
    if (firstUndone) firstUndone.done = true;
    q.progress = q.subtasks.filter(s => s.done).length;
    if (q.progress < target) {
      playSystemSound('progress');
      triggerHaptic(10);
      saveState();
      renderQuests();
      return;
    }
  } else if (!hasSubtasks) {
    const step = target >= 100 ? 10 : (target >= 20 ? 5 : 1);
    q.progress = Math.min(target, prevProgress + step);
    if (q.progress < target) {
      playSystemSound('progress');
      triggerHaptic(10);
      saveState();
      renderQuests();
      return;
    }
  }

  // Full snapshot for complete Undo (including Boss, Activity History, Weekly Log, Metrics, Subtasks)
  const todayKey = getDateKey(0);
  const prevWeekDay = state.weeklyLog && state.weeklyLog[todayKey]
    ? { ...state.weeklyLog[todayKey], stats: { ...state.weeklyLog[todayKey].stats } }
    : null;
  const snap = {
    xp: state.xp,
    level: state.level,
    gold: state.gold,
    hp: state.hp,
    mp: state.mp,
    freePoints: state.freePoints,
    freeSpins: state.freeSpins,
    streakShields: state.streakShields,
    ironShieldGranted: state.ironShieldGranted,
    dailyCompletedCount: state.dailyCompletedCount,
    bossIdx: state.bossIdx,
    bossHp: state.bossHp,
    todayActivityPrev: state.activityHistory[todayKey] || 0,
    prevWeekDay,
    prevMetrics: { ...(state.metrics || {}) },
    prevSubtasks,
    stats: { ...state.stats },
    prevProgress
  };

  q.completed = true;
  q.snoozedUntil = null;
  completingIds.add(id);

  const race = getCurrentRace(), cls = getCurrentClass(), ttl = getCurrentTitle();
  const eff = getEffectiveStats();
  const xpGain = RANK_XP[q.rank] || 25;
  const baseGold = RANK_GOLD[q.rank] || 15;
  const beruGold = state.level >= 12 ? 0.10 : 0; // Beru (Lv 12): +%10 Altın
  const perGold = eff.PER * 0.005;               // PER: +%0.5 Altın / puan
  const goldGain = Math.round(baseGold * (1 + beruGold + perGold + (race.goldMult || 0) + (cls.goldMult || 0) + (ttl.goldMult || 0)));

  state.gold += goldGain;
  state.stats[q.stat] = (state.stats[q.stat] || 10) + 1;
  state.dailyCompletedCount += 1;
  state.onboardingDismissed = true;
  state.activityHistory[todayKey] = (state.activityHistory[todayKey] || 0) + 1;
  if (!state.metrics) state.metrics = {};
  state.metrics.totalQuestsCompleted = (state.metrics.totalQuestsCompleted || 0) + 1;
  const wkDay = ensureWeeklyDay(todayKey);
  wkDay.quests += 1;
  wkDay.stats[q.stat] = (wkDay.stats[q.stat] || 0) + 1;

  // Dynamic HP & MP recovery on quest completion
  const maxHp = getMaxHp(), maxMp = getMaxMp();
  const curHp = typeof state.hp === 'number' ? state.hp : maxHp;
  const curMp = typeof state.mp === 'number' ? state.mp : maxMp;
  state.hp = Math.min(maxHp, curHp + Math.round(maxHp * (q.stat === 'VIT' ? 0.18 : 0.10)));
  state.mp = Math.min(maxMp, curMp + Math.round(maxMp * (q.stat === 'INT' ? 0.22 : 0.12)));

  const { dmg: bossHit, isCrit } = dealBossDamage(q.rank);
  addLog(`"${q.title}" tamamlandı. (+${xpGain} XP, +${goldGain} Altın, Boss -${bossHit} HP${isCrit ? ' KRİTİK!' : ''})`, 'quest');

  const undoAction = () => {
    const timers = pendingExitTimers.get(id);
    if (timers) { timers.forEach(t => clearTimeout(t)); pendingExitTimers.delete(id); }
    if (pendingBossKillTimer) { clearTimeout(pendingBossKillTimer); pendingBossKillTimer = null; }
    closeAllModals();
    completingIds.delete(id);
    q.completed = false;
    q.progress = snap.prevProgress;
    if (snap.prevSubtasks) q.subtasks = snap.prevSubtasks.map(s => ({ ...s }));
    state.xp = snap.xp;
    state.level = snap.level;
    state.gold = snap.gold;
    state.hp = snap.hp;
    state.mp = snap.mp;
    state.freePoints = snap.freePoints;
    state.freeSpins = snap.freeSpins;
    state.streakShields = snap.streakShields;
    state.ironShieldGranted = snap.ironShieldGranted;
    state.dailyCompletedCount = snap.dailyCompletedCount;
    state.bossIdx = snap.bossIdx;
    state.bossHp = snap.bossHp;
    state.metrics = { ...snap.prevMetrics };
    if (snap.todayActivityPrev > 0) state.activityHistory[todayKey] = snap.todayActivityPrev;
    else delete state.activityHistory[todayKey];
    if (snap.prevWeekDay) state.weeklyLog[todayKey] = snap.prevWeekDay;
    else if (state.weeklyLog) delete state.weeklyLog[todayKey];
    state.stats = snap.stats;
    lastRadarKey = '';
    playSystemSound('error');
    triggerHaptic(10);
    saveState();
    renderAll();
  };

  const actualXp = grantXp(xpGain, `"${q.title}" tamamlandı! +1 ${q.stat}`, undoAction);
  if (activeDueQuestId === id) activeDueQuestId = null;

  // Floating Combat Text & Haptic Feedback
  triggerHaptic([16, 30, 24]);
  const anchor = triggerEl || document.querySelector(`.quest-row[data-row-id="${id}"] .sl-checkbox`);
  if (anchor) {
    const rect = anchor.getBoundingClientRect();
    const cx = rect.left + rect.width / 2;
    const cy = rect.top;
    spawnFloatingText(`+${actualXp} XP`, cx - 18, cy - 6);
    setTimeout(() => spawnFloatingText(`+${goldGain} ALTIN`, cx + 22, cy - 22, 'is-gold'), 120);
    setTimeout(() => spawnFloatingText(`${isCrit ? 'KRİTİK! ' : ''}Boss -${bossHit} HP`, cx, cy - 38, 'is-boss'), 240);
  }

  saveState();
  renderHeader();
  renderDailyBonus();
  if (window.innerWidth >= 1024 || currentTab === 'status') renderStatusPanel();
  if (currentTab === 'shop') renderShopAndBoss();
  checkDueReminders();

  const row = document.querySelector(`.quest-row[data-row-id="${id}"]`);
  if (row) {
    row.classList.add('is-struck');
    const counter = row.querySelector('.quest-counter');
    if (counter) counter.textContent = `[${target}/${target}]`;
    const chk = row.querySelector('.sl-checkbox');
    if (chk) {
      chk.textContent = '✓';
      chk.classList.add('is-done', 'chk-pop');
    }
  }

  const t1 = setTimeout(() => {
    const currentRow = document.querySelector(`.quest-row[data-row-id="${id}"]`);
    if (currentRow) currentRow.classList.add('is-exiting');
    const t2 = setTimeout(() => {
      completingIds.delete(id);
      pendingExitTimers.delete(id);
      const idx = state.quests.findIndex(item => item.id === id);
      if (idx !== -1) {
        const [doneItem] = state.quests.splice(idx, 1);
        state.quests.push(doneItem);
        saveState();
      }
      renderQuests();
    }, 580);
    pendingExitTimers.set(id, [t1, t2]);
  }, 680);
  pendingExitTimers.set(id, [t1]);
}

function deleteQuest(id) {
  const timers = pendingExitTimers.get(id);
  if (timers) { timers.forEach(t => clearTimeout(t)); pendingExitTimers.delete(id); }
  completingIds.delete(id);
  const idx = state.quests.findIndex(q => q.id === id);
  if (idx === -1) return;
  const [removed] = state.quests.splice(idx, 1);
  if (activeDueQuestId === id) activeDueQuestId = null;
  playSystemSound('delete');
  triggerHaptic(14);
  saveState();
  renderAll();
  showToast('GÖREV SİLİNDİ', `"${removed.title}" silindi.`, () => {
    state.quests.splice(Math.min(idx, state.quests.length), 0, removed);
    playSystemSound('click');
    saveState();
    renderAll();
  });
}

function reopenQuest(id) {
  const q = state.quests.find(item => item.id === id);
  if (!q) return;
  q.completed = false;
  q.progress = 0;
  if (Array.isArray(q.subtasks) && q.subtasks.length > 0) {
    q.subtasks = q.subtasks.map(s => ({ ...s, done: false }));
  }
  playSystemSound('click');
  saveState();
  renderAll();
}

function allocateStat(statKey, amount = 1) {
  if (state.freePoints <= 0) return;
  const n = Math.max(1, Math.min(Number(amount) || 1, state.freePoints));
  state.freePoints -= n;
  state.stats[statKey] += n;
  if (statKey === 'VIT') state.hp = Math.min(getMaxHp(), (state.hp || 0) + 15 * n);
  if (statKey === 'INT') state.mp = Math.min(getMaxMp(), (state.mp || 0) + 10 * n);
  playSystemSound('progress');
  triggerHaptic(12);
  addLog(`${STAT_META[statKey].label} +${n} (${state.stats[statKey]})`, 'stat');
  saveState();
  renderAll();
}

// =========================================================================
// 6. REMINDERS & BACKGROUND TIMER OPTIMIZATION
// =========================================================================
function sendBrowserNotif(title, body) {
  if (!state.notifEnabled) return;
  try {
    if (typeof Notification !== 'undefined' && Notification.permission === 'granted') {
      new Notification(title, { body });
    }
  } catch (e) {}
}

function syncBoostBadge() {
  const boostBadge = document.getElementById('ui-boost-badge');
  if (!boostBadge) return;
  const remMin = Math.ceil(((state.xpBoostUntil || 0) - Date.now()) / 60000);
  if (remMin > 0) {
    boostBadge.textContent = `2× XP (${remMin} DK)`;
    boostBadge.classList.remove('hidden');
  } else {
    boostBadge.classList.add('hidden');
  }
}

function checkDueReminders() {
  syncBoostBadge();
  const now = new Date();
  const nowMins = now.getHours() * 60 + now.getMinutes();
  const nowMs = now.getTime();
  const todayDay = now.getDay();

  const dueQuest = state.quests.find(q => {
    if (q.completed || !q.time) return false;
    if (!isQuestForToday(q)) return false;
    if (q.snoozedUntil && nowMs < q.snoozedUntil) return false;
    const [hh, mm] = q.time.split(':').map(Number);
    return nowMins >= hh * 60 + mm;
  });

  const banner = document.getElementById('due-alert-banner');
  if (dueQuest) {
    if (activeDueQuestId !== dueQuest.id) {
      activeDueQuestId = dueQuest.id;
      playSystemSound('alert');
      triggerHaptic([25, 40, 25]);
      // Gentle HP drain once per overdue quest per session
      if (!penalizedOverdueIds.has(dueQuest.id)) {
        penalizedOverdueIds.add(dueQuest.id);
        const maxHp = getMaxHp();
        state.hp = Math.max(Math.round(maxHp * 0.1), (state.hp || maxHp) - Math.round(maxHp * 0.08));
        saveState();
        if (window.innerWidth >= 1024 || currentTab === 'status') renderStatusPanel();
      }
      document.getElementById('due-alert-text').textContent = `${dueQuest.title} (${dueQuest.time}) — +${RANK_XP[dueQuest.rank]} XP / +1 ${dueQuest.stat}`;
      banner.classList.remove('hidden');
      injectArmorFrames(banner, true);
      sendBrowserNotif('SİSTEM ALARMI', `${dueQuest.title} (${dueQuest.time}) zamanı geldi!`);
    }
  } else if (activeDueQuestId !== null || !banner.classList.contains('hidden')) {
    activeDueQuestId = null;
    banner.classList.add('hidden');
  }
}

let reminderTimerId = null;
function startReminderLoop() {
  if (reminderTimerId) clearInterval(reminderTimerId);
  reminderTimerId = setInterval(checkDueReminders, 15000);
}
function stopReminderLoop() {
  if (reminderTimerId) { clearInterval(reminderTimerId); reminderTimerId = null; }
}

document.addEventListener('visibilitychange', () => {
  isTabVisible = !document.hidden;
  if (isTabVisible) {
    checkDueReminders();
    startReminderLoop();
    if (dungeonEndAt) tickDungeon(); // Immediately sync Pomodoro after screen lock!
  } else {
    stopReminderLoop();
  }
});

// =========================================================================
// 7. RENDERERS (HEADER, STATUS, QUESTS, SPIN, SHOP/BOSS, SHADOWS, SETTINGS)
// =========================================================================
const prevHudValues = { level: null, streak: null, gold: null, xpText: null };

function pulseHudEl(id) {
  if (prefersReducedMotion()) return;
  const el = document.getElementById(id);
  if (!el) return;
  el.classList.remove('hud-pop');
  void el.offsetWidth;
  el.classList.add('hud-pop');
}

function renderHeader() {
  const rank = getHunterRank(state.level);
  const xpNeeded = getXpNeeded(state.level);
  const pct = Math.min(100, Math.round((state.xp / xpNeeded) * 100));
  const goldDisp = INFINITE_GOLD_TEST ? '∞' : String(state.gold);
  const xpText = `${state.xp} / ${xpNeeded} XP`;

  const badge = document.getElementById('hunter-rank-badge');
  if (badge) badge.className = `rank-badge rank-${rank.letter}`;
  document.getElementById('ui-rank-letter').textContent = rank.letter;
  document.getElementById('ui-player-name').textContent = state.playerName;
  const rObj = getCurrentRace(), cObj = getCurrentClass();
  document.getElementById('ui-job-badge').textContent = `[ ${rObj.name.split(' (')[0]} • ${cObj.name.split(' (')[0]} ]`;
  document.getElementById('ui-level').textContent = state.level;
  document.getElementById('ui-streak').textContent = state.streak;
  document.getElementById('ui-gold').textContent = goldDisp;
  document.getElementById('ui-xp-text').textContent = xpText;
  document.getElementById('ui-xp-bar').style.width = `${pct}%`;

  if (prevHudValues.level !== null) {
    if (prevHudValues.level !== state.level) pulseHudEl('ui-level');
    if (prevHudValues.streak !== state.streak) pulseHudEl('ui-streak');
    if (prevHudValues.gold !== goldDisp) pulseHudEl('ui-gold');
    if (prevHudValues.xpText !== xpText) pulseHudEl('ui-xp-text');
  }
  prevHudValues.level = state.level;
  prevHudValues.streak = state.streak;
  prevHudValues.gold = goldDisp;
  prevHudValues.xpText = xpText;

  syncBoostBadge();

  const pendingCount = state.quests.filter(q => !q.completed).length;
  // Sync both Desktop and Mobile Bottom Nav badges
  ['badge-active-count', 'mbadge-active-count'].forEach(id => {
    const el = document.getElementById(id);
    if (el) {
      el.textContent = pendingCount;
      if (id.startsWith('m')) el.classList.toggle('hidden', pendingCount === 0);
    }
  });

  ['badge-stat-points', 'mbadge-stat-points'].forEach(id => {
    const el = document.getElementById(id);
    if (!el) return;
    if (state.freePoints > 0) { el.textContent = `+${state.freePoints}`; el.classList.remove('hidden'); }
    else el.classList.add('hidden');
  });

  ['badge-free-spins', 'mbadge-free-spins'].forEach(id => {
    const el = document.getElementById(id);
    if (!el) return;
    if (INFINITE_GOLD_TEST) { el.textContent = '∞'; el.classList.remove('hidden'); }
    else if (state.freeSpins > 0) { el.textContent = state.freeSpins; el.classList.remove('hidden'); }
    else el.classList.add('hidden');
  });

  const unclaimedAch = getUnclaimedAchievementCount();
  ['badge-achievements', 'mbadge-achievements'].forEach(id => {
    const el = document.getElementById(id);
    if (!el) return;
    if (unclaimedAch > 0) { el.textContent = unclaimedAch; el.classList.remove('hidden'); }
    else el.classList.add('hidden');
  });

  const hintEl = document.getElementById('onboarding-hint');
  if (hintEl) hintEl.classList.toggle('hidden', !!state.onboardingDismissed);
}

function renderDailyBonus() {
  const dailyTarget = 3, dailyDone = Math.min(dailyTarget, state.dailyCompletedCount);
  const txt = document.getElementById('ui-daily-progress-text');
  const bar = document.getElementById('ui-daily-bar');
  const claimBtn = document.getElementById('btn-claim-daily');
  if (txt) txt.textContent = `${state.dailyCompletedCount} / ${dailyTarget}`;
  if (bar) bar.style.width = `${Math.round((dailyDone / dailyTarget) * 100)}%`;
  if (claimBtn) {
    if (state.dailyCompletedCount >= dailyTarget && !state.dailyBonusClaimed) claimBtn.classList.remove('hidden');
    else claimBtn.classList.add('hidden');
  }
}

function renderStatusPanel() {
  clampVitals();
  const rObj = getCurrentRace(), cObj = getCurrentClass(), tObj = getCurrentTitle();
  const eff = getEffectiveStats();
  const maxHp = getMaxHp(), maxMp = getMaxMp();
  const hpPct = Math.round((state.hp / maxHp) * 100);
  const mpPct = Math.round((state.mp / maxMp) * 100);

  document.getElementById('status-name').textContent = state.playerName;
  document.getElementById('status-level').textContent = state.level;
  document.getElementById('status-job').textContent = cObj.name.split(' (')[0];
  document.getElementById('status-race').textContent = rObj.name.split(' (')[0];
  document.getElementById('status-title').textContent = tObj.name.split(' (')[0];
  document.getElementById('status-fatigue').textContent = getFatigue();

  document.getElementById('ui-hp-text').textContent = `${state.hp} / ${maxHp}`;
  document.getElementById('ui-hp-pct').textContent = `${hpPct}%`;
  const hpBar = document.getElementById('ui-hp-bar');
  hpBar.style.width = `${hpPct}%`;
  hpBar.classList.toggle('is-low', hpPct < 35);

  document.getElementById('ui-mp-text').textContent = `${state.mp} / ${maxMp}`;
  document.getElementById('ui-mp-pct').textContent = `${mpPct}%`;
  document.getElementById('ui-mp-bar').style.width = `${mpPct}%`;

  document.getElementById('ui-free-points').textContent = state.freePoints;
  document.getElementById('ui-shields').textContent = state.streakShields || 0;

  const statsList = document.getElementById('stats-list');
  statsList.innerHTML = Object.entries(STAT_META).map(([key, meta]) => {
    const bonusHtml = key === 'INT' && eff.intBonus > 0 ? `<span class="stat-bonus-tag">(+${eff.intBonus})</span>` : '';
    const btnsHtml = state.freePoints > 0
      ? `<div class="stat-add-group">
           <button type="button" data-stat="${key}" data-amt="1" class="holo-btn stat-add-btn" aria-label="${key} +1">+</button>
           ${state.freePoints >= 5 ? `<button type="button" data-stat="${key}" data-amt="5" class="holo-btn holo-btn-primary stat-add-btn-5 font-status" aria-label="${key} +5">+5</button>` : ''}
         </div>`
      : '';
    return `
      <div class="stat-item">
        <div class="stat-name-col">
          <span class="stat-label font-status">${meta.label}</span>
          <span class="stat-effect-hint">${meta.effect}</span>
        </div>
        <div class="stat-val-col">
          <strong class="stat-num font-status glow-soft">${state.stats[key]}${bonusHtml}</strong>
          ${btnsHtml}
        </div>
      </div>
    `;
  }).join('');

  renderDailyBonus();
  renderRadarChart();
  renderWeeklySummary();
  renderActivityHeatmap();
}

function renderWeeklySummary() {
  const wkEl = document.getElementById('summary-week-quests');
  const xpEl = document.getElementById('summary-week-xp');
  const stEl = document.getElementById('summary-top-stat');
  const tdEl = document.getElementById('summary-today-badge');
  if (!wkEl || !xpEl || !stEl || !tdEl) return;

  const wLog = state.weeklyLog || {};
  const hist = state.activityHistory || {};
  let weekQuests = 0, weekXp = 0;
  const statTotals = { STR: 0, AGI: 0, VIT: 0, INT: 0, PER: 0 };

  for (let i = 0; i < 7; i++) {
    const key = getDateKey(-i);
    const entry = wLog[key];
    if (entry) {
      weekQuests += Number(entry.quests) || 0;
      weekXp += Number(entry.xp) || 0;
      if (entry.stats) {
        Object.keys(statTotals).forEach(k => { statTotals[k] += Number(entry.stats[k]) || 0; });
      }
    } else if (hist[key]) {
      weekQuests += Number(hist[key]) || 0;
    }
  }

  let topStat = '—', topVal = 0;
  Object.entries(statTotals).forEach(([k, v]) => {
    if (v > topVal) { topVal = v; topStat = `${k} (+${v})`; }
  });

  const todayKey = getDateKey(0);
  const todayQuests = (wLog[todayKey] && wLog[todayKey].quests) || hist[todayKey] || 0;

  tdEl.textContent = `BUGÜN: ${todayQuests}`;
  wkEl.textContent = String(weekQuests);
  xpEl.textContent = `+${weekXp}`;
  stEl.textContent = topStat;
}

let lastRadarKey = '';
function renderRadarChart() {
  const eff = getEffectiveStats();
  const theme = document.documentElement.dataset.theme || 'ice';
  const key = `${eff.STR}-${eff.AGI}-${eff.VIT}-${eff.INT}-${eff.PER}-${theme}`;
  if (key === lastRadarKey) return;
  lastRadarKey = key;
  const svg = document.getElementById('stat-radar');
  if (!svg) return;
  const palette = theme === 'monarch'
    ? { grid: 'rgba(168,85,247,0.24)', axis: 'rgba(168,85,247,0.2)', fill: 'rgba(168,85,247,0.24)', stroke: '#c084fc', nodeFill: '#f5f3ff', nodeStroke: '#a855f7', label: '#d8b4fe' }
    : theme === 'crimson'
      ? { grid: 'rgba(244,63,94,0.24)', axis: 'rgba(244,63,94,0.2)', fill: 'rgba(244,63,94,0.24)', stroke: '#fb7185', nodeFill: '#fff1f2', nodeStroke: '#f43f5e', label: '#fda4af' }
      : { grid: 'rgba(56,152,255,0.22)', axis: 'rgba(56,152,255,0.2)', fill: 'rgba(56,152,255,0.22)', stroke: '#6bc2ff', nodeFill: '#e4f5ff', nodeStroke: '#3898ff', label: '#9ad8ff' };
  const keys = ['STR', 'AGI', 'VIT', 'INT', 'PER'];
  const cx = 110, cy = 96, maxR = 60;
  const maxVal = Math.max(25, ...keys.map(k => eff[k]));
  const pt = (i, r) => { const a = (Math.PI * 2 * i) / 5 - Math.PI / 2; return [cx + r * Math.cos(a), cy + r * Math.sin(a)]; };
  let grid = '';
  [0.33, 0.66, 1].forEach(sc => {
    grid += `<polygon points="${keys.map((_, i) => pt(i, maxR * sc).join(',')).join(' ')}" fill="none" stroke="${palette.grid}" stroke-width="1"/>`;
  });
  const axes = keys.map((_, i) => {
    const [x, y] = pt(i, maxR);
    return `<line x1="${cx}" y1="${cy}" x2="${x}" y2="${y}" stroke="${palette.axis}" stroke-width="1"/>`;
  }).join('');
  const coords = keys.map((k, i) => pt(i, Math.max(12, maxR * Math.min(1, eff[k] / maxVal))));
  const dataPts = coords.map(c => c.join(',')).join(' ');
  const nodes = coords.map(([x, y]) =>
    `<circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="3.2" fill="${palette.nodeFill}" stroke="${palette.nodeStroke}" stroke-width="1.4"/>`
  ).join('');
  const labels = keys.map((k, i) => {
    const [x, y] = pt(i, maxR + 17);
    return `<text x="${x}" y="${y + 4}" text-anchor="middle" fill="${palette.label}" font-size="11.5" font-family="Saira Condensed, sans-serif" font-weight="600">${k}</text>`;
  }).join('');
  svg.innerHTML = `${grid}${axes}<polygon points="${dataPts}" fill="${palette.fill}" stroke="${palette.stroke}" stroke-width="1.6"/>${nodes}${labels}`;
}

function renderActivityHeatmap() {
  const el = document.getElementById('activity-heatmap');
  if (!el) return;
  const hist = state.activityHistory || {};
  let total = 0;
  const cells = [];
  for (let i = 13; i >= 0; i--) {
    const d = new Date(Date.now() - i * 86400000);
    const key = d.toISOString().slice(0, 10);
    const cnt = hist[key] || 0;
    total += cnt;
    const bg = cnt === 0 ? 'rgba(15, 42, 92, 0.35)' : cnt <= 2 ? 'rgba(30, 96, 198, 0.65)' : cnt <= 4 ? 'rgba(56, 152, 255, 0.85)' : 'rgba(154, 216, 255, 0.95)';
    cells.push(`<div title="${key}: ${cnt} görev" class="heatmap-cell" style="background:${bg};"></div>`);
  }
  el.innerHTML = cells.join('');
  document.getElementById('heatmap-total').textContent = `${total} GÖREV`;
}

function renderQuestRowHTML(q, nowMins, isOtherDay = false) {
  const DAY_NAMES = ['Paz', 'Pzt', 'Sal', 'Çar', 'Per', 'Cum', 'Cmt'];
  const todayKey = getDateKey(0);
  const xp = RANK_XP[q.rank];
  let isOverdue = false;
  if (!q.completed && q.time && !isOtherDay) {
    const [hh, mm] = q.time.split(':').map(Number);
    if (nowMins >= hh * 60 + mm) isOverdue = true;
  }
  const isStruck = q.completed || completingIds.has(q.id);
  const hasSubs = Array.isArray(q.subtasks) && q.subtasks.length > 0;
  const target = hasSubs ? q.subtasks.length : Math.max(1, Number(q.target) || 1);
  const prog = q.completed ? target : (hasSubs ? q.subtasks.filter(s => s.done).length : (Number(q.progress) || 0));
  const isDeferred = q.deferredUntil && q.deferredUntil > todayKey;
  const daysBadge = isDeferred
    ? 'YARINA AKTARILDI'
    : ((q.days && q.days.length > 0 && q.days.length < 7)
        ? q.days.map(d => DAY_NAMES[d]).join('·')
        : (q.type === 'daily' ? 'GÜNLÜK' : 'TEK SEFER'));

  const subtasksHtml = hasSubs ? `
    <div class="quest-subtasks">
      ${q.subtasks.map(st => `
        <button type="button" data-action="subtask" data-qid="${q.id}" data-subid="${st.id}" class="quest-subtask-row ${st.done ? 'is-done' : ''}">
          <span class="quest-subtask-chk">${st.done ? '✓' : ''}</span>
          <span class="quest-subtask-title">${escapeHtml(st.title)}</span>
        </button>
      `).join('')}
    </div>
  ` : '';

  const showDecBtn = !q.completed && !completingIds.has(q.id) && target > 1 && prog > 0;

  return `
    <div data-row-id="${q.id}" class="quest-row ${isStruck ? 'is-struck' : ''} ${isOtherDay ? 'quest-row-other-day' : ''}">
      <div class="quest-main-line">
        <div class="quest-info">
          <div class="quest-title-row">
            ${q.pinned ? '<span style="color:#fde68a;font-size:12px;" title="Sabitli">★</span>' : ''}
            <span class="quest-rank-tag font-status ${q.isPenalty ? 'is-penalty' : ''}">[${q.rank}]</span>
            <span class="quest-title-wrap"><span class="quest-title-text glow-soft">${escapeHtml(q.title)}</span></span>
            ${q.time ? `<span class="font-status" style="font-size:12px;color:${isOverdue ? 'var(--danger-soft)' : 'var(--ice-muted)'};">(${q.time})</span>` : ''}
          </div>
          ${q.note ? `<p class="quest-note">${escapeHtml(q.note)}</p>` : ''}
          <div class="quest-meta font-status">
            <span>+${xp} XP</span>
            <span>+1 ${q.stat}</span>
            <span>${daysBadge}</span>
          </div>
          ${subtasksHtml}
        </div>

        <div class="quest-check-group">
          ${showDecBtn ? `<button type="button" data-action="decrement" data-qid="${q.id}" class="quest-dec-btn" title="İlerlemeyi geri al" aria-label="İlerlemeyi geri al">−</button>` : ''}
          <button type="button" data-action="${q.completed ? 'reopen' : 'complete'}" data-qid="${q.id}" class="quest-check-btn" aria-label="${q.completed ? 'Tekrar Aç' : 'Görevi Tamamla'}">
            <span class="quest-counter font-photo">[${prog}/${target}]</span>
            <span class="sl-checkbox ${q.completed ? 'is-done' : ''}">${q.completed ? '✓' : (target > 1 && prog > 0 ? '+' : '')}</span>
          </button>
        </div>
      </div>

      <div class="quest-actions-bar">
        <div class="quest-actions-left">
          ${!q.completed ? `<button type="button" class="quest-action-btn drag-handle" data-drag-qid="${q.id}" title="Sürükleyerek Sırala" aria-label="Sıralamak için sürükle">≡</button>` : ''}
          ${!q.completed ? `<button type="button" data-action="pin" data-qid="${q.id}" class="quest-action-btn ${q.pinned ? 'is-pinned' : ''}" title="Sabitle" aria-label="Sabitle">★</button>` : ''}
          ${!q.completed ? `<button type="button" data-action="focus" data-qid="${q.id}" class="quest-action-btn font-status" title="Odak Zindanı">ODAK</button>` : ''}
        </div>
        <div class="quest-actions-right">
          ${!q.completed ? `<button type="button" data-action="edit" data-qid="${q.id}" class="quest-action-btn" title="Düzenle" aria-label="Düzenle"><svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M17 3a2.85 2.85 0 1 1 4 4L7.5 20.5 2 22l1.5-5.5Z"/></svg></button>` : ''}
          <button type="button" data-action="delete" data-qid="${q.id}" class="quest-action-btn is-delete" title="Sil" aria-label="Görevi Sil"><svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M3 6h18"/><path d="M19 6v14c0 1-1 2-2 2H7c-1 0-2-1-2-2V6"/><path d="M8 6V4c0-1 1-2 2-2h4c1 0 2 1 2 2v2"/></svg></button>
        </div>
      </div>
    </div>
  `;
}

function renderQuests() {
  renderDailyBonus();
  const container = document.getElementById('quest-list');
  const now = new Date(), nowMins = now.getHours() * 60 + now.getMinutes();

  const sortedQuests = [...state.quests].sort((a, b) => (b.pinned ? 1 : 0) - (a.pinned ? 1 : 0));
  const filtered = sortedQuests.filter(q => {
    const inGrace = completingIds.has(q.id);
    if (currentFilter === 'daily' && (q.type !== 'daily' || (q.completed && !inGrace))) return false;
    if (currentFilter === 'timed' && (!q.time || (q.completed && !inGrace))) return false;
    if (currentFilter === 'completed' && !q.completed) return false;
    if (currentFilter === 'all' && q.completed && !inGrace) return false;
    if (statFilter !== 'ALL' && q.stat !== statFilter) return false;
    if (searchQuery && !q.title.toLowerCase().includes(searchQuery.toLowerCase()) && !(q.note || '').toLowerCase().includes(searchQuery.toLowerCase())) return false;
    return true;
  });

  if (filtered.length === 0) {
    container.innerHTML = `<div style="text-align:center;padding:28px 0;font-size:13px;color:var(--ice-muted);">Bu filtrede görüntülenecek görev yok.</div>`;
    return;
  }

  if (currentFilter === 'completed') {
    container.innerHTML = filtered.map(q => renderQuestRowHTML(q, nowMins, false)).join('');
    return;
  }

  const todayQuests = filtered.filter(q => isQuestForToday(q));
  const otherDayQuests = filtered.filter(q => !isQuestForToday(q));

  let html = '';
  if (otherDayQuests.length > 0 && todayQuests.length > 0) {
    html += `<div class="quest-group-label font-status">BUGÜNÜN GÖREVLERİ (${todayQuests.length})</div>`;
  }
  if (todayQuests.length > 0) {
    html += todayQuests.map(q => renderQuestRowHTML(q, nowMins, false)).join('');
  } else {
    html += `<div style="text-align:center;padding:18px 0;font-size:13px;color:var(--ice-muted);">Bugün için bekleyen görev yok.</div>`;
  }

  if (otherDayQuests.length > 0) {
    const expanded = otherDaysExpanded === null ? todayQuests.length === 0 : !!otherDaysExpanded;
    html += `
      <button type="button" data-action="toggle-other-days" data-expanded="${expanded ? '1' : '0'}" class="holo-btn holo-btn-subtle other-days-toggle font-status">
        <span>DİĞER GÜNLER / YARIN (${otherDayQuests.length})</span>
        <span>${expanded ? '▴' : '▾'}</span>
      </button>
      ${expanded ? `<div class="other-days-list">${otherDayQuests.map(q => renderQuestRowHTML(q, nowMins, true)).join('')}</div>` : ''}
    `;
  }

  container.innerHTML = html;
}

function renderShadowsAndLog() {
  const grid = document.getElementById('shadow-grid');
  grid.innerHTML = SHADOWS.map(s => {
    const unlocked = state.level >= s.minLevel;
    return `
      <div class="shadow-item ${unlocked ? '' : 'is-locked'}">
        ${unlocked ? ICON_FLAME : ICON_LOCK}
        <div>
          <div style="font-size:14px;font-weight:600;color:#f0f9ff;" class="glow-soft">${s.name}</div>
          <div style="font-size:12px;color:var(--ice-muted);margin-top:2px;">${s.role}</div>
          ${unlocked
            ? `<div style="display:flex;align-items:center;gap:6px;flex-wrap:wrap;margin-top:5px;"><span class="shadow-status-pill is-awake font-status">UYANDI</span><span class="font-status" style="font-size:11.5px;color:#7dd3fc;">${s.bonus}</span></div>`
            : `<div class="font-status" style="font-size:11.5px;letter-spacing:0.08em;text-transform:uppercase;color:var(--ice-dim);margin-top:4px;">KİLİTLİ (SEVİYE ${s.minLevel})</div>`}
        </div>
      </div>
    `;
  }).join('');

  const logEl = document.getElementById('activity-log');
  logEl.innerHTML = state.logs.map(l => `
    <div class="log-row">
      <span class="font-status" style="color:var(--ice-dim);flex-shrink:0;">[${l.time}]</span>
      <span style="color:${l.type === 'levelup' ? '#ffffff' : 'var(--ice-bright)'};font-weight:${l.type === 'levelup' ? '600' : '400'};" class="${l.type === 'levelup' ? 'glow-ice' : ''}">${escapeHtml(l.text)}</span>
    </div>
  `).join('');

  renderAchievements();
}

function renderAchievements() {
  const grid = document.getElementById('achievements-grid');
  const lbl = document.getElementById('achievements-progress-label');
  if (!grid) return;
  const claimedSet = new Set(state.claimedAchievements || []);
  let unlockedCount = 0;

  grid.innerHTML = ACHIEVEMENTS.map(ach => {
    const unlocked = ach.check(state);
    if (unlocked) unlockedCount++;
    const claimed = claimedSet.has(ach.id);
    const rewardParts = [];
    if (ach.gold) rewardParts.push(`+${ach.gold} Altın`);
    if (ach.spins) rewardParts.push(`+${ach.spins} Çevirme`);
    const rewardText = rewardParts.join(' · ');
    const cardCls = claimed ? 'is-claimed' : (unlocked ? 'is-claimable' : 'is-locked');

    return `
      <div class="achievement-card ${cardCls}">
        <div style="min-width:0;flex:1;">
          <div style="font-size:13.5px;font-weight:600;color:#f0f9ff;">${escapeHtml(ach.title)}</div>
          <div style="font-size:12px;color:var(--ice-muted);margin-top:2px;">${escapeHtml(ach.desc)}</div>
          <div class="font-status" style="font-size:11.5px;color:var(--ice);margin-top:4px;">ÖDÜL: ${rewardText}</div>
        </div>
        <div style="flex-shrink:0;">
          ${claimed
            ? '<span class="shadow-status-pill is-awake font-status">ALINDI ✓</span>'
            : (unlocked
                ? `<button type="button" data-claim-ach="${ach.id}" class="holo-btn holo-btn-primary font-status">Ödülü Al</button>`
                : '<span class="field-label font-status">KİLİTLİ</span>')}
        </div>
      </div>
    `;
  }).join('');

  if (lbl) lbl.textContent = `${unlockedCount} / ${ACHIEVEMENTS.length} AÇILDI`;
}

function renderSpinItemHTML(item) {
  return `
    <div class="roulette-item">
      <div class="roulette-rarity rarity-${item.rarity}">${item.rarity}</div>
      <div class="roulette-name font-status rarity-${item.rarity}">${escapeHtml(item.name)}</div>
      <div class="roulette-bonus">${escapeHtml(item.bonusText)}</div>
    </div>
  `;
}

function setStaticSpinDisplay(kind, item) {
  const win = document.getElementById(`roulette-win-${kind}`);
  const reel = document.getElementById(`roulette-reel-${kind}`);
  if (!win || !reel) return;
  win.className = `roulette-window rarity-border-${item.rarity}`;
  reel.style.transition = 'none';
  reel.style.transform = 'translateY(0)';
  reel.innerHTML = renderSpinItemHTML(item);
}

function renderSpinCompareBox(kind) {
  const box = document.getElementById(`spin-compare-${kind}`);
  const btn = document.getElementById(`btn-spin-${kind}`);
  if (!box) return;
  const choice = pendingSpinChoices[kind];
  if (!choice) {
    box.classList.add('hidden');
    box.innerHTML = '';
    if (btn) btn.disabled = false;
    return;
  }
  if (btn) btn.disabled = true;
  box.classList.remove('hidden');
  box.innerHTML = `
    <div class="spin-compare-grid">
      <div class="spin-compare-col rarity-border-${choice.prev.rarity}">
        <span class="spin-compare-tag font-status">MEVCUT</span>
        <span class="font-status rarity-${choice.prev.rarity}" style="font-size:11px;font-weight:700;">[${choice.prev.rarity}]</span>
        <strong class="font-status" style="font-size:15px;color:#fff;line-height:1.15;">${escapeHtml(choice.prev.name)}</strong>
        <span style="font-size:11px;color:var(--ice-muted);">${escapeHtml(choice.prev.bonusText)}</span>
      </div>
      <div class="spin-compare-col rarity-border-${choice.next.rarity}">
        <span class="spin-compare-tag font-status" style="color:var(--ice-bright);">YENİ ÇIKAN</span>
        <span class="font-status rarity-${choice.next.rarity}" style="font-size:11px;font-weight:700;">[${choice.next.rarity}]</span>
        <strong class="font-status" style="font-size:15px;color:#fff;line-height:1.15;">${escapeHtml(choice.next.name)}</strong>
        <span style="font-size:11px;color:var(--ice-muted);">${escapeHtml(choice.next.bonusText)}</span>
      </div>
    </div>
    <div class="spin-compare-actions">
      <button type="button" data-spin-choice="keep" data-spin-kind="${kind}" class="holo-btn holo-btn-subtle">Mevcudu Koru</button>
      <button type="button" data-spin-choice="equip" data-spin-kind="${kind}" class="holo-btn holo-btn-primary">Yeni Çıkanı Kuşan</button>
    </div>
  `;
}

function resolveSpinChoice(kind, decision) {
  const choice = pendingSpinChoices[kind];
  if (!choice) return;
  pendingSpinChoices[kind] = null;
  persistPendingSpinsToState();

  const labelLog = kind === 'race' ? 'Irk' : (kind === 'class' ? 'Sınıf' : 'Ünvan');
  if (decision === 'equip') {
    if (kind === 'race') state.raceId = choice.next.id;
    else if (kind === 'class') state.classId = choice.next.id;
    else state.titleId = choice.next.id;
    clampVitals();
    addLog(`Yeni ${labelLog} kuşanıldı: ${choice.next.name} [${choice.next.rarity}]`, 'quest');
    playSystemSound('complete');
    triggerHaptic([16, 28]);
    showToast(`${labelLog.toUpperCase()} KUŞANILDI`, `${choice.next.name} [${choice.next.rarity}] aktif!`);
  } else {
    addLog(`Mevcut ${labelLog} korundu: ${choice.prev.name} [${choice.prev.rarity}]`, 'info');
    playSystemSound('click');
    triggerHaptic(10);
    showToast('MEVCUT KORUNDU', `${choice.prev.name} ile devam ediyorsun.`);
  }
  saveState();
  renderAll();
}

function renderSpinPanel() {
  if (!isSpinning) {
    setStaticSpinDisplay('race', pendingSpinChoices.race ? pendingSpinChoices.race.next : getCurrentRace());
    setStaticSpinDisplay('class', pendingSpinChoices.class ? pendingSpinChoices.class.next : getCurrentClass());
    setStaticSpinDisplay('title', pendingSpinChoices.title ? pendingSpinChoices.title.next : getCurrentTitle());
  }
  renderSpinCompareBox('race');
  renderSpinCompareBox('class');
  renderSpinCompareBox('title');

  const goldDisp = INFINITE_GOLD_TEST ? '∞' : state.gold;
  document.getElementById('spin-gold-1').textContent = goldDisp;
  document.getElementById('spin-gold-2').textContent = goldDisp;
  document.getElementById('spin-gold-3').textContent = goldDisp;

  const costLabel = INFINITE_GOLD_TEST
    ? 'TEST MODU: ∞ ALTIN'
    : (state.freeSpins > 0 ? `ÜCRETSİZ HAK: ${state.freeSpins}` : `MALİYET: ${SPIN_COST} ALTIN`);
  document.getElementById('spin-race-cost').textContent = costLabel;
  document.getElementById('spin-class-cost').textContent = costLabel;
  document.getElementById('spin-title-cost').textContent = costLabel;

  const syncRates = (pool, activeId, elId) => {
    const container = document.getElementById(elId);
    if (!container.dataset.built) {
      container.dataset.built = '1';
      container.innerHTML = pool.map(item => `
        <div data-rid="${item.id}" class="rate-row">
          <span><span class="rate-mark"></span>${escapeHtml(item.name)} <span class="font-status rarity-${item.rarity}" style="font-size:11px;">[${item.rarity}]</span></span>
          <span class="font-status">%${item.chance}</span>
        </div>
      `).join('');
    }
    container.querySelectorAll('.rate-row').forEach(row => {
      const on = row.dataset.rid === activeId;
      row.classList.toggle('is-active', on);
      row.querySelector('.rate-mark').textContent = on ? '▸ ' : '';
    });
  };
  syncRates(RACES, state.raceId, 'race-rates-list');
  syncRates(CLASSES, state.classId, 'class-rates-list');
  syncRates(TITLES, state.titleId, 'title-rates-list');
}

let isSpinning = false;
function rollFromPool(pool) {
  const total = pool.reduce((sum, x) => sum + x.chance, 0);
  let r = Math.random() * total;
  for (const item of pool) {
    r -= item.chance;
    if (r <= 0) return item;
  }
  return pool[0];
}

function spinCategory(kind) {
  if (isSpinning) return;
  if (pendingSpinChoices[kind]) {
    playSystemSound('error');
    showToast('SEÇİM BEKLENİYOR', 'Önce mevcut özelliği koru veya yeni çıkanı kuşan.');
    return;
  }
  if (!INFINITE_GOLD_TEST) {
    if (state.freeSpins > 0) {
      state.freeSpins -= 1;
    } else if (state.gold >= SPIN_COST) {
      state.gold -= SPIN_COST;
    } else {
      playSystemSound('error');
      showToast('YETERSİZ ALTIN', `Çevirmek için ${SPIN_COST} Altın gerekli. Görev tamamlayarak kazan!`);
      return;
    }
  }

  isSpinning = true;
  const pool = kind === 'race' ? RACES : (kind === 'class' ? CLASSES : TITLES);
  const current = kind === 'race' ? getCurrentRace() : (kind === 'class' ? getCurrentClass() : getCurrentTitle());
  const winner = rollFromPool(pool);
  const win = document.getElementById(`roulette-win-${kind}`);
  const reel = document.getElementById(`roulette-reel-${kind}`);

  // Build vertical slot strip: [current, ...14 random items, winner]
  const stripCount = prefersReducedMotion() ? 2 : 16;
  const items = [current];
  for (let i = 1; i < stripCount - 1; i++) {
    items.push(pool[Math.floor(Math.random() * pool.length)]);
  }
  items.push(winner);

  reel.style.transition = 'none';
  reel.style.transform = 'translateY(0)';
  reel.innerHTML = items.map(renderSpinItemHTML).join('');
  win.className = 'roulette-window is-spinning';

  const itemH = 122;
  const targetY = -((items.length - 1) * itemH);
  const spinDuration = prefersReducedMotion() ? 180 : 1850;

  // Tick sounds decelerating during spin
  if (!prefersReducedMotion()) {
    [100, 210, 340, 490, 670, 880, 1120, 1400, 1680].forEach(ms => {
      setTimeout(() => { playSystemSound('spin_tick'); triggerHaptic(6); }, ms);
    });
  }

  requestAnimationFrame(() => {
    requestAnimationFrame(() => {
      reel.style.transition = `transform ${spinDuration}ms cubic-bezier(0.12, 0.86, 0.18, 1)`;
      reel.style.transform = `translateY(${targetY}px)`;
    });
  });

  setTimeout(() => {
    win.className = `roulette-window rarity-border-${winner.rarity}`;
    const isHigh = winner.rarity === 'MYTHIC' || winner.rarity === 'LEGENDARY';
    if (winner.rarity === 'MYTHIC') {
      if (!state.metrics) state.metrics = {};
      state.metrics.mythicRolled = true;
      checkAchievements();
    }
    const labelToast = kind === 'race' ? 'IRK ÇEVRİLDİ' : (kind === 'class' ? 'SINIF ÇEVRİLDİ' : 'ÜNVAN ÇEVRİLDİ');
    playSystemSound(['RARE', 'EPIC', 'LEGENDARY', 'MYTHIC'].includes(winner.rarity) ? 'spin_rare' : 'complete');
    triggerHaptic(isHigh ? [30, 45, 30, 45, 65] : [18, 30]);
    if (isHigh) triggerRarityBurst(winner.rarity);

    if (winner.id === current.id) {
      showToast(labelToast, `Aynı özellik geldi: ${winner.name} [${winner.rarity}]`);
    } else {
      pendingSpinChoices[kind] = { prev: current, next: winner };
      persistPendingSpinsToState();
      showToast(labelToast, `${winner.name} [${winner.rarity}] çıktı! Kuşan veya mevcudu koru.`);
    }

    isSpinning = false;
    saveState();
    renderAll();

    const landedWin = document.getElementById(`roulette-win-${kind}`);
    if (landedWin) {
      landedWin.classList.remove('is-landed');
      void landedWin.offsetWidth;
      landedWin.classList.add('is-landed');
      setTimeout(() => landedWin.classList.remove('is-landed'), 520);
      if (winner.rarity === 'EPIC' || isHigh) {
        const wRect = landedWin.getBoundingClientRect();
        const sparkColor = winner.rarity === 'MYTHIC' ? '#fb7185' : (winner.rarity === 'LEGENDARY' ? '#fbbf24' : '#c084fc');
        spawnManaSparks(
          wRect.left + wRect.width / 2,
          wRect.top + wRect.height / 2,
          sparkColor,
          winner.rarity === 'MYTHIC' ? 12 : (winner.rarity === 'LEGENDARY' ? 10 : 8)
        );
      }
    }
  }, spinDuration + 60);
}

let lastRenderedBossIdx = state.bossIdx || 0;
let lastRenderedBossPct = 100;

function renderShopAndBoss() {
  const bIdx = state.bossIdx || 0;
  const boss = BOSSES[bIdx % BOSSES.length];
  const rawHp = typeof state.bossHp === 'number' ? state.bossHp : boss.maxHp;
  const hp = Math.max(0, Math.min(boss.maxHp, rawHp));
  const pct = Math.round((hp / boss.maxHp) * 100);

  document.getElementById('boss-name').textContent = boss.name;
  document.getElementById('boss-stage-label').textContent = `KAT ${bIdx + 1} • ÖDÜL: +${boss.xp} XP · +${boss.gold} ALTIN · +${boss.spins} HAK`;
  document.getElementById('boss-hp-text').textContent = `${hp} / ${boss.maxHp}`;

  const hpBar = document.getElementById('boss-hp-bar');
  const trailBar = document.getElementById('boss-hp-trail');
  const tookDamage = bIdx === lastRenderedBossIdx && pct < lastRenderedBossPct;

  if (tookDamage && !prefersReducedMotion()) {
    // Animate delayed white damage trail from previous HP% -> new HP% + card shake
    trailBar.style.transition = 'none';
    trailBar.style.width = `${lastRenderedBossPct}%`;
    hpBar.style.width = `${pct}%`;
    void trailBar.offsetWidth;
    trailBar.style.transition = '';
    requestAnimationFrame(() => { trailBar.style.width = `${pct}%`; });
    const bossCard = document.getElementById('boss-raid-card');
    if (bossCard) {
      bossCard.classList.remove('is-boss-hit');
      void bossCard.offsetWidth;
      bossCard.classList.add('is-boss-hit');
    }
  } else {
    hpBar.style.width = `${pct}%`;
    trailBar.style.width = `${pct}%`;
  }
  lastRenderedBossIdx = bIdx;
  lastRenderedBossPct = pct;
  document.getElementById('shop-gold').textContent = INFINITE_GOLD_TEST ? '∞' : state.gold;

  // Render System Potions
  const pList = document.getElementById('potions-list');
  if (pList) {
    pList.innerHTML = SYSTEM_POTIONS.map(p => `
      <div class="potion-card">
        <div>
          <div class="font-status glow-soft" style="font-size:15px;font-weight:700;color:#fff;">${escapeHtml(p.name)}</div>
          <div style="font-size:12px;color:var(--ice-muted);margin-top:3px;">${escapeHtml(p.desc)}</div>
        </div>
        <div class="panel-header-row">
          <span class="font-status" style="font-size:13px;color:var(--ice-bright);">${p.cost} ALTIN</span>
          <button type="button" data-buy-potion="${p.id}" class="holo-btn holo-btn-primary">Satın Al</button>
        </div>
      </div>
    `).join('');
  }

  const rList = document.getElementById('rewards-list');
  const rewards = state.customRewards || [];
  if (!rewards.length) {
    rList.innerHTML = '<div style="font-size:13px;color:var(--ice-muted);padding:16px 0;text-align:center;">Henüz gerçek hayat ödülü eklenmedi.</div>';
  } else {
    rList.innerHTML = rewards.map(r => `
      <div class="reward-row">
        <div style="min-width:0;">
          <div style="font-size:13.5px;color:#f0f9ff;" class="truncate">${escapeHtml(r.name)}</div>
          <div class="font-status" style="font-size:12px;color:var(--ice-muted);">${r.cost} ALTIN</div>
        </div>
        <div class="btn-group" style="flex-shrink:0;">
          <button type="button" data-redeem="${r.id}" class="holo-btn holo-btn-primary">Al</button>
          <button type="button" data-delrw="${r.id}" class="holo-btn holo-btn-subtle" aria-label="Ödülü sil">✕</button>
        </div>
      </div>
    `).join('');
  }

  // Render Coupons (Purchased Real-Life Rewards)
  const cList = document.getElementById('coupons-list');
  const cCount = document.getElementById('coupons-count');
  const coupons = state.coupons || [];
  if (cCount) cCount.textContent = `${coupons.length} KUPON`;
  if (cList) {
    if (!coupons.length) {
      cList.innerHTML = '<div style="font-size:12.5px;color:var(--ice-dim);padding:8px 0;">Henüz alınmış kuponun yok. Yukarıdan ödül aldığında burada birikir.</div>';
    } else {
      cList.innerHTML = coupons.map(cp => `
        <div class="coupon-row">
          <div style="min-width:0;">
            <div style="font-size:13px;font-weight:600;color:#fff;" class="truncate">${escapeHtml(cp.name)}</div>
            <div class="font-status" style="font-size:11px;color:var(--ice-dim);">ALINDI: ${escapeHtml(cp.boughtAt || '')}</div>
          </div>
          <button type="button" data-use-coupon="${cp.id}" class="holo-btn holo-btn-primary" style="flex-shrink:0;">Kullan ✓</button>
        </div>
      `).join('');
    }
  }
}

function buyPotion(potionId) {
  const potion = SYSTEM_POTIONS.find(p => p.id === potionId);
  if (!potion) return;

  if (potionId === 'stat_scroll') {
    const refund = Object.values(state.stats || {}).reduce((sum, v) => sum + Math.max(0, (Number(v) || 10) - 10), 0);
    if (refund <= 0) {
      playSystemSound('error');
      showToast('SIFIRLANACAK PUAN YOK', 'Tüm statların zaten başlangıç (10) seviyesinde.');
      return;
    }
    if (!INFINITE_GOLD_TEST) {
      if (state.gold < potion.cost) { playSystemSound('error'); showToast('YETERSİZ ALTIN', `${potion.name} için ${potion.cost} Altın gerekli.`); return; }
      state.gold -= potion.cost;
    }
    Object.keys(state.stats).forEach(k => { state.stats[k] = 10; });
    state.freePoints = (state.freePoints || 0) + refund;
    clampVitals();
    lastRadarKey = '';
    addLog(`Stat Sıfırlama Parşömeni kullanıldı: +${refund} Serbest Puan iade edildi!`, 'levelup');
    playSystemSound('shop');
    triggerHaptic([18, 30, 22]);
    saveState();
    renderAll();
    showToast('STATLAR SIFIRLANDI', `+${refund} Serbest Puan Durum sekmesinde seni bekliyor!`);
    return;
  }

  if (potionId === 'vital_elixir') {
    const maxHp = getMaxHp(), maxMp = getMaxMp();
    if (state.hp >= maxHp && state.mp >= maxMp && getFatigue() <= 0) {
      playSystemSound('error');
      showToast('ENERJİN ZATEN TAM', 'HP ve MP %100 dolu, yorgunluğun zaten 0.');
      return;
    }
    if (!INFINITE_GOLD_TEST) {
      if (state.gold < potion.cost) { playSystemSound('error'); showToast('YETERSİZ ALTIN', `${potion.name} için ${potion.cost} Altın gerekli.`); return; }
      state.gold -= potion.cost;
    }
    state.hp = maxHp;
    state.mp = maxMp;
    const rawPendingFatigue = state.quests.filter(q => !q.completed).length * 5;
    state.fatigueOffset = Math.min(rawPendingFatigue, (state.fatigueOffset || 0) + 15);
    addLog('HP/MP Yenileme İksiri kullanıldı: HP ve MP %100 doldu!', 'quest');
    playSystemSound('shop');
    triggerHaptic([16, 28]);
    saveState();
    renderAll();
    showToast('ENERJİ YENİLENDİ', 'HP ve MP tamamen doldu, yorgunluk azaldı!');
    return;
  }

  if (!INFINITE_GOLD_TEST) {
    if (state.gold < potion.cost) { playSystemSound('error'); showToast('YETERSİZ ALTIN', `${potion.name} için ${potion.cost} Altın gerekli.`); return; }
    state.gold -= potion.cost;
  }

  if (potionId === 'xp_boost') {
    state.xpBoostUntil = Math.max(Date.now(), state.xpBoostUntil || 0) + 30 * 60000;
    addLog('2× XP İksiri kullanıldı: 30 dakika boyunca tüm XP 2 katına çıktı!', 'levelup');
    playSystemSound('shop');
    triggerHaptic([18, 30, 22]);
    saveState();
    renderAll();
    showToast('2× XP AKTİF', '30 dakika boyunca kazanılan tüm XP 2× olacak!');
  }
}

function renderSettingsUI() {
  const sBtn = document.getElementById('btn-sound-toggle');
  if (sBtn) {
    sBtn.textContent = state.soundEnabled ? 'AÇIK' : 'KAPALI';
    sBtn.classList.toggle('holo-btn-primary', !!state.soundEnabled);
    sBtn.classList.toggle('holo-btn-subtle', !state.soundEnabled);
  }
  const hBtn = document.getElementById('btn-haptic-toggle');
  if (hBtn) {
    hBtn.textContent = state.hapticEnabled ? 'AÇIK' : 'KAPALI';
    hBtn.classList.toggle('holo-btn-primary', !!state.hapticEnabled);
    hBtn.classList.toggle('holo-btn-subtle', !state.hapticEnabled);
  }
  const nBtn = document.getElementById('btn-notif-toggle');
  if (nBtn) {
    nBtn.textContent = state.notifEnabled ? 'AÇIK' : 'KAPALI';
    nBtn.classList.toggle('holo-btn-primary', !!state.notifEnabled);
    nBtn.classList.toggle('holo-btn-subtle', !state.notifEnabled);
  }
  const gBtn = document.getElementById('btn-gyro-toggle');
  if (gBtn) {
    gBtn.textContent = gyro.enabled ? 'AÇIK' : 'KAPALI';
    gBtn.classList.toggle('holo-btn-primary', gyro.enabled);
    gBtn.classList.toggle('holo-btn-subtle', !gyro.enabled);
  }
  const iBtn = document.getElementById('btn-toggle-infgold');
  if (iBtn) {
    iBtn.textContent = INFINITE_GOLD_TEST ? 'AÇIK' : 'KAPALI';
    iBtn.classList.toggle('holo-btn-primary', INFINITE_GOLD_TEST);
    iBtn.classList.toggle('holo-btn-subtle', !INFINITE_GOLD_TEST);
  }
  const tPicker = document.getElementById('theme-picker');
  if (tPicker) {
    tPicker.innerHTML = SYSTEM_THEMES.map(t => {
      const unlocked = state.level >= t.minLevel || INFINITE_GOLD_TEST;
      const active = (state.theme || 'ice') === t.id;
      return `
        <button type="button" data-theme-id="${t.id}" class="sys-chip theme-btn ${active ? 'is-selected' : ''} ${unlocked ? '' : 'is-locked'}">
          <span class="theme-swatch" style="background:${t.swatch};box-shadow:0 0 8px ${t.swatch};"></span>
          <span class="font-status" style="font-size:12px;">${escapeHtml(t.name)}</span>
          <span style="font-size:10px;opacity:0.75;">${unlocked ? (active ? 'AKTİF' : 'SEÇ') : `LV. ${t.minLevel}`}</span>
        </button>
      `;
    }).join('');
  }
}

let lastEnteredTab = null;

function updateTabVisibility() {
  const q = document.getElementById('panel-quests');
  const st = document.getElementById('panel-status');
  const sh = document.getElementById('panel-shadows');
  const sp = document.getElementById('panel-spin');
  const shp = document.getElementById('panel-shop');
  const isDesktop = window.innerWidth >= 1024;

  [q, st, sh, sp, shp].forEach(el => el.classList.add('hidden'));
  st.classList.remove('col-full');
  st.classList.add('col-status');

  if (currentTab === 'quests') {
    q.classList.remove('hidden');
    if (isDesktop) st.classList.remove('hidden');
  } else if (currentTab === 'status') {
    st.classList.remove('hidden', 'col-status');
    st.classList.add('col-full');
  } else if (currentTab === 'spin') {
    sp.classList.remove('hidden');
  } else if (currentTab === 'shop') {
    shp.classList.remove('hidden');
  } else {
    sh.classList.remove('hidden');
  }

  // Lazy-inject armor frames for newly revealed panels
  const activePanel = currentTab === 'quests' ? q : currentTab === 'status' ? st : currentTab === 'spin' ? sp : currentTab === 'shop' ? shp : sh;
  injectArmorFrames(activePanel, true);
  if (currentTab === 'quests' && isDesktop) injectArmorFrames(st, true);

  if (currentTab !== lastEnteredTab) {
    lastEnteredTab = currentTab;
    [q, st, sh, sp, shp].forEach(el => el.classList.remove('panel-enter'));
    void activePanel.offsetWidth;
    activePanel.classList.add('panel-enter');
    if (currentTab === 'status' || (currentTab === 'quests' && isDesktop)) {
      const radar = document.getElementById('stat-radar');
      if (radar) {
        radar.classList.remove('radar-pop');
        void radar.offsetWidth;
        radar.classList.add('radar-pop');
      }
    }
  }
}

function renderAll() {
  updateTabVisibility();
  renderHeader();
  renderSettingsUI();
  const isDesktop = window.innerWidth >= 1024;
  if (currentTab === 'quests') {
    renderQuests();
    if (isDesktop) renderStatusPanel();
  } else if (currentTab === 'status') {
    renderStatusPanel();
  } else if (currentTab === 'spin') {
    renderSpinPanel();
  } else if (currentTab === 'shop') {
    renderShopAndBoss();
  } else {
    renderShadowsAndLog();
  }
  checkDueReminders();
}

// =========================================================================
// 8. MODALS & QUEST FORM HELPERS
// =========================================================================
function openModal(id) {
  const m = document.getElementById(id);
  if (!m) return;
  m.classList.remove('hidden');
  injectArmorFrames(m, true);
  // Retrigger holographic scanline
  const card = m.querySelector('.animate-holo-in');
  if (card) {
    card.classList.remove('animate-holo-in');
    void card.offsetWidth;
    card.classList.add('animate-holo-in');
  }
}

function closeAllModals() {
  ['modal-quest', 'modal-levelup', 'modal-name', 'modal-reset', 'modal-templates', 'modal-backup', 'modal-settings', 'modal-prep-tomorrow'].forEach(id => {
    const el = document.getElementById(id);
    if (el) el.classList.add('hidden');
  });
}

let pickerHH = 14, pickerMM = 0, timeEnabled = false;

function syncChipGroup(containerId, hiddenId, val) {
  document.getElementById(hiddenId).value = val;
  document.querySelectorAll(`#${containerId} .sys-chip`).forEach(btn => {
    btn.classList.toggle('is-selected', btn.dataset.val === val);
  });
  if (hiddenId === 'q-rank') {
    document.getElementById('picker-xp-preview').textContent = `${val}-RANK • +${RANK_XP[val] || 50} XP`;
  }
}

function syncTargetPicker(val) {
  const v = Math.max(1, Math.min(9999, Math.round(Number(val) || 1)));
  document.getElementById('q-target').value = v;
  document.getElementById('picker-target-disp').textContent = v;
  const customInp = document.getElementById('q-target-custom');
  if (customInp && document.activeElement !== customInp) {
    customInp.value = [1, 3, 8, 20, 100].includes(v) ? '' : String(v);
  }
  document.querySelectorAll('#picker-target .sys-chip').forEach(b => b.classList.toggle('is-selected', Number(b.dataset.tval) === v));
}

function renderModalSubtasks() {
  const listEl = document.getElementById('q-subtasks-list');
  const countEl = document.getElementById('subtasks-count-label');
  if (countEl) countEl.textContent = `${modalSubtasks.length} MADDE`;
  if (!listEl) return;
  listEl.innerHTML = modalSubtasks.map((st, idx) => `
    <div class="modal-subtask-item">
      <span class="truncate">${escapeHtml(st.title)}</span>
      <button type="button" data-del-sub-idx="${idx}" class="modal-subtask-del" aria-label="Alt görevi sil">✕</button>
    </div>
  `).join('');
}

function syncDaysPicker(daysArr) {
  const set = new Set(daysArr || []);
  document.querySelectorAll('#picker-days .sys-chip').forEach(b => b.classList.toggle('is-selected', set.has(Number(b.dataset.day))));
}

function syncTimePickerUI() {
  const pad = n => String(n).padStart(2, '0');
  const hhEl = document.getElementById('disp-hh');
  const mmEl = document.getElementById('disp-mm');
  if (hhEl && document.activeElement !== hhEl) hhEl.value = pad(pickerHH);
  if (mmEl && document.activeElement !== mmEl) mmEl.value = pad(pickerMM);
  document.getElementById('q-time').value = timeEnabled ? `${pad(pickerHH)}:${pad(pickerMM)}` : '';
  document.getElementById('btn-time-none').classList.toggle('is-selected', !timeEnabled);
  document.getElementById('btn-time-custom').classList.toggle('is-selected', timeEnabled);
  document.getElementById('sys-time-panel').classList.toggle('hidden', !timeEnabled);
}

function openNewModal() {
  document.getElementById('modal-quest-title').textContent = 'YENİ GÖREV';
  document.getElementById('q-id').value = '';
  document.getElementById('q-title').value = '';
  document.getElementById('q-note').value = '';
  syncChipGroup('picker-rank', 'q-rank', 'C');
  syncChipGroup('picker-stat', 'q-stat', 'VIT');
  syncChipGroup('picker-type', 'q-type', 'daily');
  syncTargetPicker(1);
  syncDaysPicker([]);
  modalSubtasks = [];
  const subInp = document.getElementById('q-subtask-input');
  if (subInp) subInp.value = '';
  renderModalSubtasks();
  const now = new Date();
  pickerHH = now.getHours();
  pickerMM = (Math.ceil(now.getMinutes() / 5) * 5) % 60;
  timeEnabled = false;
  syncTimePickerUI();
  openModal('modal-quest');
  setTimeout(() => document.getElementById('q-title').focus(), 80);
}

function openEditModal(id) {
  const q = state.quests.find(i => i.id === id);
  if (!q) return;
  document.getElementById('modal-quest-title').textContent = 'GÖREVİ DÜZENLE';
  document.getElementById('q-id').value = q.id;
  document.getElementById('q-title').value = q.title;
  document.getElementById('q-note').value = q.note || '';
  syncChipGroup('picker-rank', 'q-rank', q.rank || 'C');
  syncChipGroup('picker-stat', 'q-stat', q.stat || 'VIT');
  syncChipGroup('picker-type', 'q-type', q.type || 'daily');
  syncTargetPicker(q.target || 1);
  syncDaysPicker(q.days || []);
  modalSubtasks = Array.isArray(q.subtasks) ? q.subtasks.map(s => ({ ...s })) : [];
  const subInp = document.getElementById('q-subtask-input');
  if (subInp) subInp.value = '';
  renderModalSubtasks();
  if (q.time && q.time.includes(':')) {
    const [hh, mm] = q.time.split(':').map(Number);
    pickerHH = hh || 0; pickerMM = mm || 0; timeEnabled = true;
  } else {
    timeEnabled = false;
  }
  syncTimePickerUI();
  openModal('modal-quest');
}

// =========================================================================
// 9. TOUCH + POINTER DRAG-AND-DROP REORDERING (WORKS ON MOBILE & DESKTOP)
// =========================================================================
const qListEl = document.getElementById('quest-list');
let activeDrag = null;

qListEl.addEventListener('pointerdown', e => {
  const handle = e.target.closest('.drag-handle');
  if (!handle) return;
  const row = handle.closest('.quest-row');
  if (!row) return;
  const srcQuest = state.quests.find(q => q.id === row.dataset.rowId);
  if (!srcQuest) return;
  e.preventDefault();
  handle.setPointerCapture(e.pointerId);
  activeDrag = {
    qid: row.dataset.rowId,
    pinned: !!srcQuest.pinned,
    isToday: isQuestForToday(srcQuest),
    row,
    handle,
    pointerId: e.pointerId,
    targetId: null
  };
  row.classList.add('is-dragging');
  triggerHaptic(12);
});

qListEl.addEventListener('pointermove', e => {
  if (!activeDrag || e.pointerId !== activeDrag.pointerId) return;
  const rows = Array.from(qListEl.querySelectorAll('.quest-row'));
  rows.forEach(r => r.classList.remove('drag-over-target', 'drag-over-after'));
  activeDrag.targetId = null;

  const dragIdx = rows.indexOf(activeDrag.row);
  for (let i = 0; i < rows.length; i++) {
    const r = rows[i];
    if (r === activeDrag.row) continue;
    const rq = state.quests.find(q => q.id === r.dataset.rowId);
    if (!rq || !!rq.pinned !== activeDrag.pinned || isQuestForToday(rq) !== activeDrag.isToday) continue; // Only drop within same (pinned, day) group
    const rect = r.getBoundingClientRect();
    if (e.clientY >= rect.top && e.clientY <= rect.bottom) {
      r.classList.add(i > dragIdx ? 'drag-over-after' : 'drag-over-target');
      activeDrag.targetId = r.dataset.rowId;
      break;
    }
  }
});

function finishPointerDrag(e) {
  if (!activeDrag || (e && e.pointerId !== activeDrag.pointerId)) return;
  const { qid, row, targetId } = activeDrag;
  row.classList.remove('is-dragging');
  qListEl.querySelectorAll('.drag-over-target, .drag-over-after').forEach(r => r.classList.remove('drag-over-target', 'drag-over-after'));
  activeDrag = null;

  if (targetId && targetId !== qid) {
    const fromIdx = state.quests.findIndex(q => q.id === qid);
    const toIdx = state.quests.findIndex(q => q.id === targetId);
    if (fromIdx !== -1 && toIdx !== -1) {
      const [moved] = state.quests.splice(fromIdx, 1);
      state.quests.splice(toIdx, 0, moved);
      playSystemSound('click');
      triggerHaptic(10);
      saveState();
      renderQuests();
    }
  }
}

qListEl.addEventListener('pointerup', finishPointerDrag);
qListEl.addEventListener('pointercancel', finishPointerDrag);

// =========================================================================
// 10. DATE.NOW()-BASED INSTANT DUNGEON (POMODORO) FOCUS TIMER
// =========================================================================
let dungeonMins = 25;
let dungeonLeft = 25 * 60;
let dungeonEndAt = null;
let dungeonPausedMs = null;
let dungeonInterval = null;
let dungeonQuestId = null;
let dungeonManaBoost = false;

function syncMiniDungeonBar() {
  const mini = document.getElementById('mini-dungeon-bar');
  if (!mini) return;
  const isActive = !!(dungeonEndAt || dungeonPausedMs !== null);
  const dungeonBarHidden = document.getElementById('dungeon-bar').classList.contains('hidden');
  const shouldShow = isActive && (currentTab !== 'quests' || dungeonBarHidden);
  mini.classList.toggle('hidden', !shouldShow);
  mini.classList.toggle('is-paused', !dungeonEndAt && dungeonPausedMs !== null);
  document.body.classList.toggle('has-mini-dungeon', shouldShow);

  if (shouldShow) {
    const total = dungeonMins * 60;
    const m = Math.floor(dungeonLeft / 60);
    const sec = dungeonLeft % 60;
    const pct = total > 0 ? Math.min(100, Math.max(0, ((total - dungeonLeft) / total) * 100)) : 0;
    const q = dungeonQuestId ? state.quests.find(i => i.id === dungeonQuestId) : null;
    document.getElementById('mini-dungeon-time').textContent = `${String(m).padStart(2, '0')}:${String(sec).padStart(2, '0')}`;
    document.getElementById('mini-dungeon-name').textContent = q ? q.title : 'Odak Zindanı';
    document.getElementById('mini-dungeon-progress').style.width = `${pct.toFixed(1)}%`;
  }
}

function renderDungeonClock() {
  const total = dungeonMins * 60;
  const m = Math.floor(dungeonLeft / 60);
  const sec = dungeonLeft % 60;
  document.getElementById('dungeon-timer-disp').textContent = `${String(m).padStart(2, '0')}:${String(sec).padStart(2, '0')}`;
  const pct = total > 0 ? Math.min(100, Math.max(0, ((total - dungeonLeft) / total) * 100)) : 0;
  document.getElementById('dungeon-progress-bar').style.width = `${pct.toFixed(1)}%`;
  syncMiniDungeonBar();
}

function tickDungeon() {
  if (!dungeonEndAt) return;
  const remMs = dungeonEndAt - Date.now();
  dungeonLeft = Math.max(0, Math.ceil(remMs / 1000));
  renderDungeonClock();

  if (remMs <= 0) {
    clearInterval(dungeonInterval);
    dungeonInterval = null;
    dungeonEndAt = null;
    dungeonPausedMs = null;
    document.getElementById('dungeon-bar').classList.remove('is-running');
    document.getElementById('btn-dungeon-toggle').textContent = 'Başlat';
    dungeonLeft = dungeonMins * 60;
    renderDungeonClock();

    // Restore MP & HP + award XP & Gold
    const maxMp = getMaxMp(), maxHp = getMaxHp();
    state.mp = Math.min(maxMp, (state.mp || 0) + Math.round(maxMp * 0.30));
    state.hp = Math.min(maxHp, (state.hp || 0) + Math.round(maxHp * 0.15));
    state.gold += 40;
    if (!state.metrics) state.metrics = {};
    state.metrics.focusCompleted = (state.metrics.focusCompleted || 0) + 1;
    const baseXp = dungeonManaBoost ? 88 : 75;
    dungeonManaBoost = false;
    addLog(`Odak Zindanı (${dungeonMins} dk) tamamlandı! (+${baseXp} XP, +40 Altın)`, 'levelup');
    playSystemSound('dungeon_clear');
    grantXp(baseXp, `Odak Zindanı (${dungeonMins} dk) temizlendi!`);
    sendBrowserNotif('ODAK ZİNDANI TAMAMLANDI', `${dungeonMins} dakikalık odak tamamlandı! +${baseXp} XP`);
    if (dungeonQuestId) completeQuest(dungeonQuestId);
    saveState();
    renderAll();
  }
}

function openDungeonForQuest(qid = null) {
  dungeonQuestId = qid;
  const q = qid ? state.quests.find(i => i.id === qid) : null;
  document.getElementById('dungeon-quest-name').textContent = q ? q.title : 'Serbest Odak Zindanı';
  document.getElementById('dungeon-bar').classList.remove('hidden');
  if (!dungeonEndAt && !dungeonPausedMs) {
    dungeonLeft = dungeonMins * 60;
    renderDungeonClock();
  } else {
    syncMiniDungeonBar();
  }
  playSystemSound('click');
}

// =========================================================================
// 11. EVENT LISTENERS
// =========================================================================
function switchTab(tab) {
  currentTab = tab;
  document.querySelectorAll('.tab-btn').forEach(b => {
    const on = b.dataset.tab === tab;
    b.classList.toggle('active', on);
    b.classList.toggle('holo-btn-primary', on);
    b.classList.toggle('holo-btn-subtle', !on);
  });
  document.querySelectorAll('.bnav-btn').forEach(b => {
    b.classList.toggle('active', b.dataset.tab === tab);
  });
  playSystemSound('click');
  triggerHaptic(8);
  renderAll();
  syncMiniDungeonBar();
  window.scrollTo({ top: 0, behavior: prefersReducedMotion() ? 'auto' : 'smooth' });
}

document.getElementById('mini-dungeon-bar').addEventListener('click', () => {
  document.getElementById('dungeon-bar').classList.remove('hidden');
  switchTab('quests');
});

document.querySelectorAll('.tab-btn, .bnav-btn').forEach(btn => {
  btn.addEventListener('click', () => switchTab(btn.dataset.tab));
});

qListEl.addEventListener('click', e => {
  const btn = e.target.closest('[data-action]');
  if (!btn) return;
  e.stopPropagation();
  const action = btn.dataset.action;
  const qid = btn.dataset.qid;
  if (action === 'complete') completeQuest(qid, btn);
  else if (action === 'decrement') decrementQuestProgress(qid);
  else if (action === 'subtask') toggleSubtask(qid, btn.dataset.subid, btn);
  else if (action === 'toggle-other-days') {
    otherDaysExpanded = btn.dataset.expanded !== '1';
    playSystemSound('click');
    renderQuests();
  }
  else if (action === 'reopen') reopenQuest(qid);
  else if (action === 'edit') openEditModal(qid);
  else if (action === 'delete') deleteQuest(qid);
  else if (action === 'focus') openDungeonForQuest(qid);
  else if (action === 'pin') {
    const q = state.quests.find(i => i.id === qid);
    if (q) { q.pinned = !q.pinned; playSystemSound('click'); triggerHaptic(8); saveState(); renderQuests(); }
  }
});

// Bulk Stat Allocation (+1, +5 & Hold-to-repeat on +1)
let statHoldTimeout = null;
let statHoldInterval = null;
let lastStatHoldAt = 0;
function clearStatHold() {
  if (statHoldInterval) lastStatHoldAt = Date.now();
  clearTimeout(statHoldTimeout);
  clearInterval(statHoldInterval);
  statHoldTimeout = null;
  statHoldInterval = null;
}

const statsListEl = document.getElementById('stats-list');
statsListEl.addEventListener('pointerdown', e => {
  const btn = e.target.closest('[data-stat]');
  if (!btn || Number(btn.dataset.amt) !== 1) return;
  if (e.button !== 0 && e.pointerType === 'mouse') return;
  const statKey = btn.dataset.stat;
  clearStatHold();
  statHoldTimeout = setTimeout(() => {
    lastStatHoldAt = Date.now();
    statHoldInterval = setInterval(() => {
      if (state.freePoints <= 0) { clearStatHold(); return; }
      lastStatHoldAt = Date.now();
      allocateStat(statKey, 1);
    }, 95);
  }, 380);
});
['pointerup', 'pointercancel', 'blur'].forEach(ev => {
  window.addEventListener(ev, clearStatHold, { passive: true });
});
statsListEl.addEventListener('pointerleave', clearStatHold, { passive: true });
statsListEl.addEventListener('click', e => {
  const btn = e.target.closest('[data-stat]');
  if (!btn) return;
  e.stopPropagation();
  if (Number(btn.dataset.amt) === 1 && Date.now() - lastStatHoldAt < 120) return;
  allocateStat(btn.dataset.stat, Number(btn.dataset.amt) || 1);
});

// Dungeon controls
document.getElementById('btn-open-dungeon').addEventListener('click', () => openDungeonForQuest(null));
document.getElementById('btn-dungeon-close').addEventListener('click', () => {
  clearInterval(dungeonInterval);
  dungeonInterval = null;
  dungeonEndAt = null;
  dungeonPausedMs = null;
  dungeonManaBoost = false;
  document.getElementById('dungeon-bar').classList.remove('is-running');
  document.getElementById('btn-dungeon-toggle').textContent = 'Başlat';
  document.getElementById('dungeon-bar').classList.add('hidden');
  syncMiniDungeonBar();
});

document.querySelectorAll('.dmin-btn').forEach(b => {
  b.addEventListener('click', () => {
    clearInterval(dungeonInterval);
    dungeonInterval = null;
    dungeonEndAt = null;
    dungeonPausedMs = null;
    document.getElementById('dungeon-bar').classList.remove('is-running');
    document.getElementById('btn-dungeon-toggle').textContent = 'Başlat';
    document.querySelectorAll('.dmin-btn').forEach(x => x.classList.remove('is-selected'));
    b.classList.add('is-selected');
    dungeonMins = Number(b.dataset.dmin);
    dungeonLeft = dungeonMins * 60;
    renderDungeonClock();
    playSystemSound('click');
  });
});

document.getElementById('btn-dungeon-toggle').addEventListener('click', () => {
  const btn = document.getElementById('btn-dungeon-toggle');
  const bar = document.getElementById('dungeon-bar');
  if (dungeonEndAt) {
    // Pause accurately
    dungeonPausedMs = Math.max(0, dungeonEndAt - Date.now());
    dungeonEndAt = null;
    clearInterval(dungeonInterval);
    dungeonInterval = null;
    bar.classList.remove('is-running');
    btn.textContent = 'Devam';
    syncMiniDungeonBar();
    playSystemSound('click');
  } else {
    const startMs = dungeonPausedMs !== null ? dungeonPausedMs : dungeonMins * 60 * 1000;
    if (dungeonPausedMs === null && state.mp >= 15) {
      state.mp -= 15;
      dungeonManaBoost = true;
      showToast('MANA AKIŞI', '15 MP harcandı: Odak Zindanı +%15 XP bonusu aktif!');
      saveState();
      if (window.innerWidth >= 1024 || currentTab === 'status') renderStatusPanel();
    }
    dungeonPausedMs = null;
    dungeonEndAt = Date.now() + startMs;
    bar.classList.add('is-running');
    btn.textContent = 'Duraklat';
    playSystemSound('dungeon_start');
    triggerHaptic(14);
    tickDungeon();
    dungeonInterval = setInterval(tickDungeon, 250);
  }
});

// Settings Modal & Controls
document.getElementById('btn-open-settings').addEventListener('click', () => { renderSettingsUI(); openModal('modal-settings'); });
document.getElementById('btn-log-settings').addEventListener('click', () => { renderSettingsUI(); openModal('modal-settings'); });
document.getElementById('btn-close-settings').addEventListener('click', closeAllModals);

document.getElementById('btn-sound-toggle').addEventListener('click', () => {
  state.soundEnabled = !state.soundEnabled;
  saveState();
  renderSettingsUI();
  if (state.soundEnabled) playSystemSound('click');
});

document.getElementById('btn-haptic-toggle').addEventListener('click', () => {
  state.hapticEnabled = !state.hapticEnabled;
  saveState();
  renderSettingsUI();
  if (state.hapticEnabled) triggerHaptic(15);
});

document.getElementById('btn-gyro-toggle').addEventListener('click', toggleGyroscope);

document.getElementById('btn-notif-toggle').addEventListener('click', async () => {
  if (state.notifEnabled) {
    state.notifEnabled = false;
    saveState();
    renderSettingsUI();
    showToast('BİLDİRİMLER', 'Tarayıcı bildirimleri kapatıldı.');
    return;
  }
  try {
    if (typeof Notification === 'undefined') { showToast('BİLDİRİMLER', 'Bu tarayıcı bildirim desteklemiyor.'); return; }
    const perm = Notification.permission === 'granted' ? 'granted' : await Notification.requestPermission();
    if (perm === 'granted') {
      state.notifEnabled = true;
      saveState();
      renderSettingsUI();
      playSystemSound('complete');
      showToast('BİLDİRİMLER AÇIK', 'Saatli görevlerde cihaz bildirimi gönderilecek.');
    } else {
      showToast('İZİN GEREKLİ', 'Tarayıcı bildirim izni verilmedi.');
    }
  } catch (e) {
    showToast('BİLDİRİMLER', 'Bildirim izni bu ortamda açılamadı; yayınlanan sitede çalışır.');
  }
});

document.getElementById('btn-toggle-infgold').addEventListener('click', () => {
  INFINITE_GOLD_TEST = !INFINITE_GOLD_TEST;
  state.infiniteGold = INFINITE_GOLD_TEST;
  playSystemSound('click');
  flushSaveState();
  renderAll();
  showToast('ALTIN MODU', INFINITE_GOLD_TEST ? 'Sonsuz Altın test modu açıldı.' : 'Normal Altın ekonomisine geçildi.');
});

// Theme Picker
document.getElementById('theme-picker').addEventListener('click', e => {
  const btn = e.target.closest('[data-theme-id]');
  if (!btn) return;
  const theme = SYSTEM_THEMES.find(t => t.id === btn.dataset.themeId);
  if (!theme) return;
  const unlocked = state.level >= theme.minLevel || INFINITE_GOLD_TEST;
  if (!unlocked) {
    playSystemSound('error');
    showToast('TEMA KİLİTLİ', `${theme.name} teması Seviye ${theme.minLevel}'de açılır!`);
    return;
  }
  state.theme = theme.id;
  applyTheme(theme.id);
  playSystemSound('complete');
  triggerHaptic(12);
  saveState();
  renderSettingsUI();
  showToast('TEMA DEĞİŞTİ', `${theme.name} atmosferi aktif!`);
});

// Achievements claim
document.getElementById('achievements-grid').addEventListener('click', e => {
  const btn = e.target.closest('[data-claim-ach]');
  if (!btn) return;
  claimAchievement(btn.dataset.claimAch);
});

// Spin Keep / Equip choice
document.getElementById('panel-spin').addEventListener('click', e => {
  const btn = e.target.closest('[data-spin-choice]');
  if (!btn) return;
  resolveSpinChoice(btn.dataset.spinKind, btn.dataset.spinChoice);
});

// System Potions
document.getElementById('potions-list').addEventListener('click', e => {
  const btn = e.target.closest('[data-buy-potion]');
  if (!btn) return;
  buyPotion(btn.dataset.buyPotion);
});

// Rewards shop & Coupons
document.getElementById('form-add-reward').addEventListener('submit', e => {
  e.preventDefault();
  const name = document.getElementById('input-reward-name').value.trim();
  const cost = Math.max(10, Number(document.getElementById('input-reward-cost').value) || 100);
  if (!name) return;
  state.customRewards.unshift({ id: 'rw_' + Date.now(), name, cost });
  document.getElementById('input-reward-name').value = '';
  playSystemSound('click');
  saveState();
  renderShopAndBoss();
});

document.getElementById('rewards-list').addEventListener('click', e => {
  const red = e.target.closest('[data-redeem]');
  if (red) {
    const rw = state.customRewards.find(r => r.id === red.dataset.redeem);
    if (!rw) return;
    if (!INFINITE_GOLD_TEST) {
      if (state.gold < rw.cost) { playSystemSound('error'); showToast('YETERSİZ ALTIN', `${rw.name} için ${rw.cost} Altın gerekli.`); return; }
      state.gold -= rw.cost;
    }
    if (!Array.isArray(state.coupons)) state.coupons = [];
    state.coupons.unshift({ id: 'cp_' + Date.now(), name: rw.name, boughtAt: getDateKey(0) });
    addLog(`Gerçek hayat ödülü kupona eklendi: "${rw.name}" (-${rw.cost} Altın)`, 'quest');
    playSystemSound('shop');
    triggerHaptic([16, 30]);
    saveState();
    renderAll();
    showToast('KUPON EKLENDİ', `"${rw.name}" Kuponlarım bölümüne eklendi.`);
    return;
  }
  const del = e.target.closest('[data-delrw]');
  if (del) {
    const idx = state.customRewards.findIndex(r => r.id === del.dataset.delrw);
    if (idx === -1) return;
    const [removed] = state.customRewards.splice(idx, 1);
    playSystemSound('delete');
    triggerHaptic(12);
    saveState();
    renderShopAndBoss();
    showToast('ÖDÜL SİLİNDİ', `"${removed.name}" silindi.`, () => {
      state.customRewards.splice(Math.min(idx, state.customRewards.length), 0, removed);
      playSystemSound('click');
      saveState();
      renderShopAndBoss();
    });
  }
});

document.getElementById('coupons-list').addEventListener('click', e => {
  const btn = e.target.closest('[data-use-coupon]');
  if (!btn) return;
  const idx = (state.coupons || []).findIndex(c => c.id === btn.dataset.useCoupon);
  if (idx === -1) return;
  const [used] = state.coupons.splice(idx, 1);
  addLog(`Ödül kuponu kullanıldı: "${used.name}"`, 'quest');
  playSystemSound('complete');
  triggerHaptic([14, 24]);
  saveState();
  renderShopAndBoss();
  showToast('KUPON KULLANILDI', `Keyfini çıkar: ${used.name}`, () => {
    state.coupons.splice(Math.min(idx, state.coupons.length), 0, used);
    playSystemSound('click');
    saveState();
    renderShopAndBoss();
  });
});

// Spin buttons
document.getElementById('btn-spin-race').addEventListener('click', () => spinCategory('race'));
document.getElementById('btn-spin-class').addEventListener('click', () => spinCategory('class'));
document.getElementById('btn-spin-title').addEventListener('click', () => spinCategory('title'));

// Add/Edit quest modal triggers
document.getElementById('btn-new-quest').addEventListener('click', openNewModal);
document.getElementById('btn-mobile-fab').addEventListener('click', openNewModal);
document.getElementById('btn-cancel-quest').addEventListener('click', closeAllModals);

document.getElementById('form-quest').addEventListener('submit', e => {
  e.preventDefault();
  const id = document.getElementById('q-id').value;
  const title = document.getElementById('q-title').value.trim();
  if (!title) return;
  // Auto-add pending subtask text if user forgot to click + Ekle
  const pendingSubInp = document.getElementById('q-subtask-input');
  if (pendingSubInp && pendingSubInp.value.trim()) {
    modalSubtasks.push({ id: 'st_' + Date.now() + '_' + modalSubtasks.length, title: pendingSubInp.value.trim(), done: false });
    pendingSubInp.value = '';
  }
  const hasSubs = modalSubtasks.length > 0;
  const targetVal = hasSubs ? modalSubtasks.length : Math.max(1, Number(document.getElementById('q-target').value) || 1);
  const selectedDays = Array.from(document.querySelectorAll('#picker-days .sys-chip.is-selected')).map(b => Number(b.dataset.day));
  const payload = {
    title,
    stat: document.getElementById('q-stat').value,
    rank: document.getElementById('q-rank').value,
    type: document.getElementById('q-type').value,
    time: document.getElementById('q-time').value,
    target: targetVal,
    days: selectedDays,
    subtasks: modalSubtasks.map(s => ({ ...s })),
    note: document.getElementById('q-note').value.trim()
  };
  let autoCompleteEditedId = null;
  let prevSubsBeforeEdit = null;
  if (id) {
    const idx = state.quests.findIndex(q => q.id === id);
    if (idx !== -1) {
      const prev = state.quests[idx];
      const clampedProg = hasSubs
        ? payload.subtasks.filter(s => s.done).length
        : (prev.completed ? payload.target : Math.min(Number(prev.progress) || 0, Math.max(0, payload.target - 1)));
      if (hasSubs && !prev.completed && clampedProg >= payload.target) {
        prevSubsBeforeEdit = payload.subtasks.map((s, i) => i === payload.subtasks.length - 1 ? { ...s, done: false } : { ...s });
        autoCompleteEditedId = id;
      }
      state.quests[idx] = { ...prev, ...payload, progress: clampedProg, snoozedUntil: null };
    }
    if (!autoCompleteEditedId) showToast('SYSTEM', 'Görev güncellendi.');
  } else {
    state.quests.unshift({ id: 'q_' + Date.now(), ...payload, progress: 0, deferredUntil: null, completed: false, snoozedUntil: null });
    addLog(`Yeni görev eklendi: "${title}" (${payload.rank}-Rank)`, 'quest');
    showToast('GÖREV EKLENDİ', `"${title}" listene eklendi.`);
  }
  playSystemSound('click');
  triggerHaptic(12);
  closeAllModals();
  saveState();
  renderAll();
  if (autoCompleteEditedId) {
    completeQuest(autoCompleteEditedId, null, prevSubsBeforeEdit);
  }
});

// Filters & Search
document.querySelectorAll('.filter-btn').forEach(btn => {
  btn.addEventListener('click', () => {
    document.querySelectorAll('.filter-btn').forEach(b => {
      b.classList.remove('active', 'holo-btn-primary');
      b.classList.add('holo-btn-subtle');
    });
    btn.classList.remove('holo-btn-subtle');
    btn.classList.add('active', 'holo-btn-primary');
    currentFilter = btn.dataset.filter;
    playSystemSound('click');
    renderQuests();
  });
});

let searchTimer = null;
document.getElementById('input-search').addEventListener('input', e => {
  searchQuery = e.target.value;
  clearTimeout(searchTimer);
  searchTimer = setTimeout(renderQuests, 110);
});

document.getElementById('stat-filter-chips').addEventListener('click', e => {
  const b = e.target.closest('.sfilter-btn');
  if (!b) return;
  document.querySelectorAll('.sfilter-btn').forEach(x => x.classList.remove('is-selected'));
  b.classList.add('is-selected');
  statFilter = b.dataset.sfilter;
  playSystemSound('click');
  renderQuests();
});

// Modal Pickers
document.getElementById('picker-rank').addEventListener('click', e => {
  const b = e.target.closest('.sys-chip'); if (!b) return;
  syncChipGroup('picker-rank', 'q-rank', b.dataset.val); playSystemSound('click');
});
document.getElementById('picker-stat').addEventListener('click', e => {
  const b = e.target.closest('.sys-chip'); if (!b) return;
  syncChipGroup('picker-stat', 'q-stat', b.dataset.val); playSystemSound('click');
});
document.getElementById('picker-type').addEventListener('click', e => {
  const b = e.target.closest('.sys-chip'); if (!b) return;
  syncChipGroup('picker-type', 'q-type', b.dataset.val); playSystemSound('click');
});
document.getElementById('picker-target').addEventListener('click', e => {
  const b = e.target.closest('.sys-chip'); if (!b) return;
  syncTargetPicker(b.dataset.tval); playSystemSound('click');
});
document.getElementById('q-target-custom').addEventListener('input', e => {
  const raw = parseInt(e.target.value, 10);
  if (!Number.isNaN(raw) && raw >= 1) syncTargetPicker(raw);
});

// Modal Subtasks Builder
function addModalSubtaskFromInput() {
  const inp = document.getElementById('q-subtask-input');
  const text = inp.value.trim();
  if (!text) return;
  if (modalSubtasks.length >= 10) {
    showToast('LİMİT', 'Bir göreve en fazla 10 alt madde ekleyebilirsin.');
    return;
  }
  modalSubtasks.push({ id: 'st_' + Date.now() + '_' + modalSubtasks.length, title: text, done: false });
  inp.value = '';
  renderModalSubtasks();
  playSystemSound('click');
  inp.focus();
}
document.getElementById('btn-add-subtask').addEventListener('click', addModalSubtaskFromInput);
document.getElementById('q-subtask-input').addEventListener('keydown', e => {
  if (e.key === 'Enter') { e.preventDefault(); addModalSubtaskFromInput(); }
});
document.getElementById('q-subtasks-list').addEventListener('click', e => {
  const btn = e.target.closest('[data-del-sub-idx]');
  if (!btn) return;
  const idx = Number(btn.dataset.delSubIdx);
  if (!Number.isNaN(idx)) {
    modalSubtasks.splice(idx, 1);
    renderModalSubtasks();
    playSystemSound('click');
  }
});

document.getElementById('picker-days').addEventListener('click', e => {
  const b = e.target.closest('.sys-chip'); if (!b) return;
  b.classList.toggle('is-selected'); playSystemSound('click');
});

// Time Picker: Direct Input + Press-and-Hold Auto-Repeat
document.getElementById('btn-time-none').addEventListener('click', () => { timeEnabled = false; syncTimePickerUI(); playSystemSound('click'); });
document.getElementById('btn-time-custom').addEventListener('click', () => { timeEnabled = true; syncTimePickerUI(); playSystemSound('click'); });

function bindHoldStepper(btnId, stepFn) {
  const btn = document.getElementById(btnId);
  if (!btn) return;
  let holdT = null, holdI = null, lastHoldAt = 0;
  const clear = () => {
    if (holdI) lastHoldAt = Date.now();
    clearTimeout(holdT);
    clearInterval(holdI);
    holdT = null;
    holdI = null;
  };
  btn.addEventListener('pointerdown', e => {
    if (e.button !== 0 && e.pointerType === 'mouse') return;
    clear();
    holdT = setTimeout(() => {
      lastHoldAt = Date.now();
      holdI = setInterval(() => {
        lastHoldAt = Date.now();
        stepFn();
      }, 75);
    }, 360);
  });
  btn.addEventListener('pointerleave', clear, { passive: true });
  ['pointerup', 'pointercancel', 'blur'].forEach(ev => window.addEventListener(ev, clear, { passive: true }));
  btn.addEventListener('click', () => {
    if (Date.now() - lastHoldAt < 120) return;
    stepFn();
    playSystemSound('click');
  });
}

bindHoldStepper('btn-hh-inc', () => { timeEnabled = true; pickerHH = (pickerHH + 1) % 24; syncTimePickerUI(); });
bindHoldStepper('btn-hh-dec', () => { timeEnabled = true; pickerHH = (pickerHH + 23) % 24; syncTimePickerUI(); });
bindHoldStepper('btn-mm-inc', () => { timeEnabled = true; pickerMM = (pickerMM + 5) % 60; syncTimePickerUI(); });
bindHoldStepper('btn-mm-dec', () => { timeEnabled = true; pickerMM = (pickerMM + 55) % 60; syncTimePickerUI(); });

const dispHhInput = document.getElementById('disp-hh');
const dispMmInput = document.getElementById('disp-mm');
dispHhInput.addEventListener('input', () => {
  const digits = dispHhInput.value.replace(/\D/g, '').slice(0, 2);
  dispHhInput.value = digits;
  if (digits.length > 0) {
    pickerHH = Math.max(0, Math.min(23, parseInt(digits, 10) || 0));
    timeEnabled = true;
    document.getElementById('q-time').value = `${String(pickerHH).padStart(2, '0')}:${String(pickerMM).padStart(2, '0')}`;
  }
});
dispHhInput.addEventListener('blur', () => { syncTimePickerUI(); });
dispMmInput.addEventListener('input', () => {
  const digits = dispMmInput.value.replace(/\D/g, '').slice(0, 2);
  dispMmInput.value = digits;
  if (digits.length > 0) {
    pickerMM = Math.max(0, Math.min(59, parseInt(digits, 10) || 0));
    timeEnabled = true;
    document.getElementById('q-time').value = `${String(pickerHH).padStart(2, '0')}:${String(pickerMM).padStart(2, '0')}`;
  }
});
dispMmInput.addEventListener('blur', () => { syncTimePickerUI(); });

document.getElementById('time-presets').addEventListener('click', e => {
  const b = e.target.closest('.sys-chip'); if (!b) return;
  timeEnabled = true;
  if (b.dataset.offset) {
    const d = new Date(Date.now() + Number(b.dataset.offset) * 60000);
    pickerHH = d.getHours(); pickerMM = d.getMinutes();
  } else if (b.dataset.fixed) {
    const [hh, mm] = b.dataset.fixed.split(':').map(Number);
    pickerHH = hh; pickerMM = mm;
  }
  syncTimePickerUI();
  playSystemSound('click');
});

// Smart Quick-add form (Auto HH:MM detection + One-tap Günlük/Tek Sefer toggle)
const btnQuickType = document.getElementById('btn-quick-type');
if (btnQuickType) {
  btnQuickType.addEventListener('click', () => {
    quickAddType = quickAddType === 'daily' ? 'once' : 'daily';
    btnQuickType.textContent = quickAddType === 'daily' ? 'Günlük' : 'Tek Sefer';
    btnQuickType.classList.toggle('is-selected', quickAddType === 'once');
    playSystemSound('click');
  });
}

document.getElementById('form-quick-add').addEventListener('submit', e => {
  e.preventDefault();
  const inp = document.getElementById('input-quick-add');
  const raw = inp.value.trim();
  if (!raw) return;

  let detectedTime = '';
  let title = raw;
  const timeMatch = raw.match(/(?:^|\s)([01]?\d|2[0-3]):([0-5]\d)(?=\s|$)/);
  if (timeMatch) {
    const hh = String(Number(timeMatch[1])).padStart(2, '0');
    const mm = timeMatch[2];
    detectedTime = `${hh}:${mm}`;
    const cleaned = raw.replace(timeMatch[0], ' ').replace(/\s+/g, ' ').trim();
    if (cleaned) title = cleaned;
  }

  state.quests.unshift({
    id: 'q_' + Date.now(), title, note: '', stat: 'INT', rank: 'C', type: quickAddType,
    time: detectedTime, target: 1, progress: 0, days: [], subtasks: [], deferredUntil: null, completed: false, snoozedUntil: null
  });
  inp.value = '';
  const typeLbl = quickAddType === 'daily' ? 'Günlük' : 'Tek Sefer';
  const metaLbl = detectedTime ? `${detectedTime} • ${typeLbl}` : typeLbl;
  addLog(`Hızlı görev eklendi: "${title}" (${metaLbl})`, 'quest');
  playSystemSound('click');
  triggerHaptic(10);
  saveState();
  renderAll();
  showToast('GÖREV EKLENDİ', `"${title}" (${metaLbl}) eklendi.`);
});

// Tomorrow Prep & Daily Routine Refresh
function openPrepTomorrowModal() {
  const incompleteOnce = state.quests.filter(q => !q.completed && q.type === 'once' && isQuestForToday(q));
  const doneOnce = state.quests.filter(q => q.completed && q.type === 'once');
  const doneDaily = state.quests.filter(q => (q.completed || (q.progress || 0) > 0) && q.type === 'daily');
  document.getElementById('prep-defer-count').textContent = `${incompleteOnce.length} GÖREV`;
  document.getElementById('prep-clear-count').textContent = `${doneOnce.length} GÖREV`;
  document.getElementById('prep-daily-count').textContent = `${doneDaily.length} GÖREV`;
  openModal('modal-prep-tomorrow');
}

document.getElementById('btn-prep-tomorrow').addEventListener('click', openPrepTomorrowModal);
document.getElementById('btn-close-prep').addEventListener('click', closeAllModals);

document.getElementById('btn-prep-defer-once').addEventListener('click', () => {
  const targets = state.quests.filter(q => !q.completed && q.type === 'once' && isQuestForToday(q));
  if (!targets.length) { showToast('YARINA AKTAR', 'Bugün için bekleyen tek seferlik görev yok.'); return; }
  const tomorrow = getDateKey(1);
  const prevMap = targets.map(q => ({ id: q.id, prev: q.deferredUntil || null }));
  targets.forEach(q => { q.deferredUntil = tomorrow; q.snoozedUntil = null; });
  addLog(`${targets.length} tek seferlik görev yarına aktarıldı.`, 'quest');
  playSystemSound('complete');
  triggerHaptic(12);
  closeAllModals();
  saveState();
  renderAll();
  showToast('YARINA AKTARILDI', `${targets.length} görev yarın için planlandı.`, () => {
    prevMap.forEach(({ id, prev }) => {
      const q = state.quests.find(x => x.id === id);
      if (q) q.deferredUntil = prev;
    });
    saveState();
    renderAll();
  });
});

document.getElementById('btn-prep-clear-done').addEventListener('click', () => {
  const doneOnce = state.quests.filter(q => q.completed && q.type === 'once');
  if (!doneOnce.length) { showToast('TEMİZLE', 'Temizlenecek tamamlanmış tek seferlik görev yok.'); return; }
  const backupQuests = state.quests.map(q => ({ ...q }));
  state.quests = state.quests.filter(q => !(q.completed && q.type === 'once'));
  addLog(`${doneOnce.length} tamamlanan tek seferlik görev temizlendi.`, 'info');
  playSystemSound('click');
  triggerHaptic(12);
  closeAllModals();
  saveState();
  renderAll();
  showToast('TEMİZLENDİ', `${doneOnce.length} bitmiş görev listeden kaldırıldı.`, () => {
    state.quests = backupQuests;
    saveState();
    renderAll();
  });
});

document.getElementById('btn-prep-reset-daily').addEventListener('click', () => {
  const dailyToReset = state.quests.filter(q => q.type === 'daily' && (q.completed || (q.progress || 0) > 0));
  if (!dailyToReset.length) { showToast('GÜNLÜK RUTİN', 'Sıfırlanacak günlük görev yok.'); return; }
  const prevSnaps = dailyToReset.map(q => ({
    id: q.id, completed: q.completed, progress: q.progress,
    subtasks: Array.isArray(q.subtasks) ? q.subtasks.map(s => ({ ...s })) : []
  }));
  dailyToReset.forEach(q => {
    q.completed = false;
    q.progress = 0;
    q.snoozedUntil = null;
    if (Array.isArray(q.subtasks)) q.subtasks = q.subtasks.map(s => ({ ...s, done: false }));
  });
  addLog(`${dailyToReset.length} günlük görev yeni rutin için sıfırlandı.`, 'quest');
  playSystemSound('complete');
  triggerHaptic(12);
  closeAllModals();
  saveState();
  renderAll();
  showToast('RUTİN YENİLENDİ', `${dailyToReset.length} günlük görev sıfırlandı.`, () => {
    prevSnaps.forEach(sn => {
      const q = state.quests.find(x => x.id === sn.id);
      if (q) { q.completed = sn.completed; q.progress = sn.progress; q.subtasks = sn.subtasks; }
    });
    saveState();
    renderAll();
  });
});

// Daily Bonus, Due Alarm, Shields
document.getElementById('btn-claim-daily').addEventListener('click', () => {
  if (state.dailyBonusClaimed) return;
  state.dailyBonusClaimed = true;
  state.gold += 50;
  state.hp = getMaxHp();
  state.mp = getMaxMp();
  addLog('Günlük görev bonusu alındı: +100 XP, +50 Altın, HP/MP yenilendi!', 'levelup');
  grantXp(100, 'Günlük Görev Bonusu Alındı!');
  saveState();
  renderAll();
});

document.getElementById('btn-due-complete').addEventListener('click', () => {
  if (activeDueQuestId) completeQuest(activeDueQuestId);
});
document.getElementById('btn-due-snooze').addEventListener('click', () => {
  if (!activeDueQuestId) return;
  const q = state.quests.find(i => i.id === activeDueQuestId);
  if (q) {
    q.snoozedUntil = Date.now() + 10 * 60000;
    showToast('SYSTEM', `"${q.title}" 10 dk ertelendi.`);
    saveState();
    checkDueReminders();
  }
});

document.getElementById('btn-buy-shield').addEventListener('click', () => {
  if (!INFINITE_GOLD_TEST) {
    if (state.gold < 60) { playSystemSound('error'); showToast('YETERSİZ ALTIN', 'Seri Kalkanı için 60 Altın gerekli.'); return; }
    state.gold -= 60;
  }
  state.streakShields = (state.streakShields || 0) + 1;
  addLog('Seri Kalkanı satın alındı (-60 Altın).', 'quest');
  playSystemSound('shop');
  triggerHaptic(14);
  saveState();
  renderAll();
  showToast('SERİ KALKANI', 'Kalkan eklendi! Eksik günlerde serini otomatik korur.');
});

// Level up, Name, Reset modals
document.getElementById('btn-close-levelup').addEventListener('click', closeAllModals);
document.getElementById('btn-edit-name').addEventListener('click', () => {
  document.getElementById('input-player-name').value = state.playerName;
  openModal('modal-name');
  setTimeout(() => document.getElementById('input-player-name').focus(), 60);
});
document.getElementById('btn-cancel-name').addEventListener('click', closeAllModals);
document.getElementById('form-name').addEventListener('submit', e => {
  e.preventDefault();
  const val = document.getElementById('input-player-name').value.trim();
  if (val) { state.playerName = val; saveState(); renderHeader(); if (window.innerWidth >= 1024 || currentTab === 'status') renderStatusPanel(); }
  closeAllModals();
});

document.getElementById('btn-reset-data').addEventListener('click', () => { closeAllModals(); openModal('modal-reset'); });
document.getElementById('btn-cancel-reset').addEventListener('click', closeAllModals);
document.getElementById('btn-confirm-reset').addEventListener('click', () => {
  state = getDefaultState();
  INFINITE_GOLD_TEST = false;
  pendingSpinChoices.race = null;
  pendingSpinChoices.class = null;
  pendingSpinChoices.title = null;
  lastRadarKey = '';
  penalizedOverdueIds.clear();
  applyTheme('ice');
  flushSaveState();
  closeAllModals();
  playSystemSound('error');
  showToast('SYSTEM', 'Sistem sıfırlandı.');
  renderAll();
});

// Templates & Drawers
const TEMPLATES = {
  morning: [
    { title: 'Sabah Suyu İç (4 Bardak)', note: 'Güne hidrasyonla başla', stat: 'VIT', rank: 'D', target: 4 },
    { title: 'Yatağı Topla & Odayı Havalandır', note: 'İlk küçük zafer', stat: 'PER', rank: 'E', target: 1 },
    { title: '10 Dakika Esneme', note: 'Sabah mobilite rutini', stat: 'AGI', rank: 'D', target: 1 }
  ],
  focus: [
    { title: 'Derin Çalışma Bloğu (2x25 Dk)', note: 'Odak Zindanı ile tamamla', stat: 'INT', rank: 'B', target: 2 },
    { title: 'Günlük Öncelikleri Planla', note: 'En kritik 3 hedefi seç', stat: 'PER', rank: 'D', target: 1 },
    { title: 'Mesaj & E-posta Temizliği', note: 'Bekleyen yanıtları bitir', stat: 'AGI', rank: 'D', target: 1 }
  ],
  jinwoo: [
    { title: 'Şınav (Push-ups)', note: 'Günlük güç eğitimi', stat: 'STR', rank: 'B', target: 100 },
    { title: 'Mekik (Sit-ups)', note: 'Karın dayanıklılığı', stat: 'VIT', rank: 'B', target: 100 },
    { title: 'Squat (Çömelme)', note: 'Bacak gücü', stat: 'AGI', rank: 'B', target: 100 },
    { title: 'Koşu 10km (Running)', note: 'Tamamlanmazsa ceza bölgesi!', stat: 'VIT', rank: 'A', target: 1 }
  ]
};

document.getElementById('btn-dismiss-hint').addEventListener('click', () => {
  state.onboardingDismissed = true;
  saveState();
  document.getElementById('onboarding-hint').classList.add('hidden');
});
document.getElementById('btn-toggle-filters').addEventListener('click', () => {
  const dr = document.getElementById('advanced-filters-drawer');
  const hidden = dr.classList.toggle('hidden');
  document.getElementById('btn-toggle-filters').textContent = hidden ? 'Filtrele ▾' : 'Filtrele ▴';
  playSystemSound('click');
});
document.getElementById('btn-toggle-q-adv').addEventListener('click', () => {
  const dr = document.getElementById('q-adv-drawer');
  const hidden = dr.classList.toggle('hidden');
  document.getElementById('q-adv-arrow').textContent = hidden ? '▾' : '▴';
  playSystemSound('click');
});

document.getElementById('btn-open-templates').addEventListener('click', () => openModal('modal-templates'));
document.getElementById('btn-close-templates').addEventListener('click', closeAllModals);
document.querySelectorAll('.tpl-btn').forEach(btn => {
  btn.addEventListener('click', () => {
    const list = TEMPLATES[btn.dataset.tpl] || [];
    list.slice().reverse().forEach((t, idx) => {
      state.quests.unshift({
        id: 'q_' + Date.now() + '_' + idx, title: t.title, note: t.note, stat: t.stat, rank: t.rank,
        type: 'daily', time: '', target: t.target, progress: 0, days: [], completed: false, snoozedUntil: null
      });
    });
    addLog(`Şablon paketi eklendi (${list.length} görev).`, 'quest');
    playSystemSound('complete');
    closeAllModals();
    saveState();
    renderAll();
    showToast('ŞABLON EKLENDİ', `${list.length} yeni görev listene eklendi.`);
  });
});

// Backup & Restore
document.getElementById('btn-open-backup').addEventListener('click', () => {
  closeAllModals();
  document.getElementById('backup-textarea').value = JSON.stringify(state);
  openModal('modal-backup');
});
document.getElementById('btn-close-backup').addEventListener('click', closeAllModals);
document.getElementById('btn-copy-backup').addEventListener('click', () => {
  const ta = document.getElementById('backup-textarea');
  ta.select();
  try { navigator.clipboard.writeText(ta.value); } catch (e) { document.execCommand('copy'); }
  playSystemSound('click');
  showToast('KOPYALANDI', 'Sistem yedeğin panoya kopyalandı.');
});
document.getElementById('btn-download-backup').addEventListener('click', () => {
  flushSaveState();
  const blob = new Blob([JSON.stringify(state, null, 2)], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `solo-leveling-yedek-${new Date().toISOString().slice(0, 10)}.json`;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
  playSystemSound('complete');
  showToast('KAYDEDİLDİ', 'JSON yedek dosyası cihazına indirildi.');
});
document.getElementById('btn-upload-backup').addEventListener('click', () => {
  document.getElementById('input-backup-file').click();
});
document.getElementById('input-backup-file').addEventListener('change', e => {
  const file = e.target.files && e.target.files[0];
  if (!file) return;
  const reader = new FileReader();
  reader.onload = () => {
    document.getElementById('backup-textarea').value = String(reader.result || '');
    document.getElementById('btn-import-backup').click();
  };
  reader.readAsText(file);
  e.target.value = '';
});
document.getElementById('btn-import-backup').addEventListener('click', () => {
  try {
    const parsed = JSON.parse(document.getElementById('backup-textarea').value.trim());
    if (!parsed || typeof parsed.level !== 'number' || !Array.isArray(parsed.quests)) throw new Error('invalid');
    state = normalizeState(parsed);
    syncPendingSpinsFromState();
    INFINITE_GOLD_TEST = state.infiniteGold === true;
    applyTheme(state.theme || 'ice');
    clampVitals();
    lastRadarKey = '';
    flushSaveState();
    renderAll();
    closeAllModals();
    playSystemSound('levelup');
    showToast('YEDEK YÜKLENDİ', 'Tüm verilerin başarıyla geri yüklendi.');
  } catch (e) {
    playSystemSound('error');
    showToast('HATA', 'Geçersiz yedek verisi. Tam JSON metnini yapıştırdığından emin ol.');
  }
});

// Backdrop click, Escape key & VisualViewport keyboard adaptation
document.querySelectorAll('.modal-backdrop').forEach(backdrop => {
  let downOnBackdrop = false;
  backdrop.addEventListener('pointerdown', e => { downOnBackdrop = (e.target === backdrop); });
  backdrop.addEventListener('click', e => {
    if (downOnBackdrop && e.target === backdrop) closeAllModals();
    downOnBackdrop = false;
  });
});
document.addEventListener('keydown', e => { if (e.key === 'Escape') closeAllModals(); });

if (window.visualViewport) {
  const syncViewport = () => {
    const h = window.visualViewport.height;
    document.querySelectorAll('.modal-backdrop').forEach(m => { m.style.height = h + 'px'; });
  };
  window.visualViewport.addEventListener('resize', syncViewport, { passive: true });
}

window.addEventListener('resize', () => {
  updateTabVisibility();
  if (window.innerWidth >= 1024 && currentTab === 'quests') renderStatusPanel();
  document.querySelectorAll('.holo-card[data-frame-injected="1"]').forEach(updateArmorSvgGeometry);
}, { passive: true });

// =========================================================================
// 12. INITIALIZATION & PWA SERVICE WORKER REGISTRATION
// =========================================================================
applyTheme(state.theme || 'ice');
clampVitals();
registerHoloCards();
renderAll();
injectArmorFrames(document, false); // Only visible cards on startup!
startReminderLoop();

if ('serviceWorker' in navigator && window.location.protocol.startsWith('http')) {
  window.addEventListener('load', () => {
    const hadController = !!navigator.serviceWorker.controller;
    if (hadController) {
      navigator.serviceWorker.addEventListener('controllerchange', () => {
        window.location.reload();
      }, { once: true });
    }
    navigator.serviceWorker.register('./sw.js').then(reg => {
      try { reg.update(); } catch (e) {}
    }).catch(() => {});
  });
}
