import { Stage, hsvColor } from './stage.js';
import { STRINGS, SUMMER } from './i18n.js';

// Requests are delivered to the studio inbox through FormSubmit.
// The first request triggers a one-time activation email to this address.
const FORM_ENDPOINT = 'https://formsubmit.co/ajax/gerardocampos.estudio@gmail.com';

// Each page declares its collection on <body data-collection="love|summer">.
const COLLECTION = document.body.dataset.collection === 'summer' ? 'summer' : 'love';
const COLLECTIONS = {
  love:   { name: 'Penguin Endless Love',   model: 'stand', env: 'polar',  other: 'summer.html' },
  summer: { name: 'Penguin Endless Summer', model: 'rest',  env: 'summer', other: 'index.html' },
};
const C = COLLECTIONS[COLLECTION];

// Commercial line: open editions. Visual scale is for the 3D viewer only.
const SIZES = [
  { cm: 14, scale: 0.5 },
  { cm: 24, scale: 0.62 },
  { cm: 48, scale: 0.78 },
  { cm: 60, scale: 0.88 },
  { cm: 90, scale: 1.0 },
];
const FINISH_KEYS = ['silver', 'gold', 'onyx', 'emerald', 'ruby', 'custom'];

const state = {
  lang: 'es', for: 'love', size: 48, finish: 'silver', surface: 'gloss', engrave: '',
  hsv: { h: 200, s: 0.55, v: 0.7 },
};

const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];

// ---------- language ----------
function t(key, vars, lang = state.lang) {
  const over = COLLECTION === 'summer' ? SUMMER[lang] || {} : {};
  let s = over[key] ?? STRINGS[lang]?.[key] ?? STRINGS.es[key] ?? key;
  if (vars) for (const k in vars) s = s.replaceAll(`{${k}}`, vars[k]);
  return s;
}
function storageGet(k) { try { return localStorage.getItem(k); } catch { return null; } }
function storageSet(k, v) { try { localStorage.setItem(k, v); } catch { /* storage unavailable */ } }

function applyLanguage(lang) {
  state.lang = lang;
  document.documentElement.lang = lang;
  document.title = t('meta.title');
  $$('[data-i18n]').forEach((el) => { el.textContent = t(el.dataset.i18n); });
  $$('.lang button').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.lang === lang)));
  storageSet('pel-lang', lang);
  renderConfig();
}

// ---------- header ----------
const header = $('#siteHeader');
const onScroll = () => header.classList.toggle('scrolled', window.scrollY > 40);
window.addEventListener('scroll', onScroll, { passive: true });
onScroll();
$('#navOther').setAttribute('href', window.PEL_OTHER_URL || C.other);

$('#menuToggle').addEventListener('click', () => {
  const open = header.classList.toggle('open');
  $('#menuToggle').setAttribute('aria-expanded', String(open));
});
$$('#siteNav a').forEach((a) => a.addEventListener('click', () => {
  header.classList.remove('open');
  $('#menuToggle').setAttribute('aria-expanded', 'false');
}));
$$('.lang button').forEach((b) => b.addEventListener('click', () => applyLanguage(b.dataset.lang)));

// ---------- hero stage ----------
const heroCanvas = $('#heroCanvas');
const hero = new Stage(heroCanvas, {
  model: C.model, env: C.env, intro: true,
  frameHeight: COLLECTION === 'summer' ? 2.1 : 1.22,
  frameWidth: COLLECTION === 'summer' ? 1.05 : undefined,
  cameraY: COLLECTION === 'summer' ? 0.42 : 0.5,
  baseYaw: COLLECTION === 'summer' ? 0.45 : 0, yawRange: 0.7,
  baseElevation: COLLECTION === 'summer' ? 0.16 : 0.1,
  elevationRange: 0.42, // wide, slow vertical orbit
  onReady: () => document.body.classList.add('stage-ready'),
});

let heroInView = true;
new IntersectionObserver(([e]) => { heroInView = e.isIntersecting; }).observe($('.hero'));
window.addEventListener('pointermove', (e) => {
  if (!heroInView || e.pointerType === 'touch') return;
  hero.steer((e.clientX / window.innerWidth) * 2 - 1, (e.clientY / window.innerHeight) * 2 - 1);
}, { passive: true });

// Touch: dragging on the hero turns the sculpture; vertical page scroll stays native.
let touchStart = null;
heroCanvas.addEventListener('pointerdown', (e) => { if (e.pointerType === 'touch') touchStart = { x: e.clientX, base: hero.target.x }; });
heroCanvas.addEventListener('pointermove', (e) => {
  if (!touchStart || e.pointerType !== 'touch') return;
  hero.steer(touchStart.base + (e.clientX - touchStart.x) / 160, hero.target.y);
});
['pointerup', 'pointercancel'].forEach((ev) => heroCanvas.addEventListener(ev, () => { touchStart = null; }));

// Gyroscope: Android starts automatically; iOS needs a tap to grant permission.
function onOrientation(e) {
  if (e.gamma == null) return;
  hero.steer(e.gamma / 28, (e.beta - 50) / 30);
}
const motionBtn = $('#motionBtn');
const isTouch = window.matchMedia('(pointer: coarse)').matches;
if (isTouch && 'DeviceOrientationEvent' in window) {
  if (typeof DeviceOrientationEvent.requestPermission === 'function') {
    motionBtn.hidden = false;
    motionBtn.addEventListener('click', async () => {
      try {
        const res = await DeviceOrientationEvent.requestPermission();
        if (res === 'granted') {
          window.addEventListener('deviceorientation', onOrientation);
          motionBtn.textContent = t('hero.motionOn');
          motionBtn.disabled = true;
        }
      } catch { motionBtn.hidden = true; }
    });
  } else {
    window.addEventListener('deviceorientation', onOrientation);
  }
}

// ---------- heart (awakening section) ----------
// The penguin with its magnetic heart: the heart floats beside it and snaps onto
// the chest the first time the section comes into view; the button toggles it.
const awakenCanvas = $('#awakenCanvas');
const heartToggle = $('#heartToggle');
const awaken = new Stage(awakenCanvas, {
  model: C.model, env: C.env, heart: true, heartDocked: false,
  frameHeight: COLLECTION === 'summer' ? 1.6 : 1.25, frameWidth: COLLECTION === 'summer' ? 1.25 : 1.7,
  cameraY: 0.5, baseYaw: COLLECTION === 'summer' ? 0.95 : 0.25, yawRange: 0.5,
  baseElevation: 0.1, elevationRange: 0.2,
});
function syncHeartToggle() {
  const on = awaken.heartDocked;
  heartToggle.setAttribute('aria-pressed', String(on));
  heartToggle.textContent = t(on ? 'heart.undock' : 'heart.dock');
}
heartToggle.addEventListener('click', () => { awaken.setHeartDocked(!awaken.heartDocked); syncHeartToggle(); });
let awakenShown = false;
new IntersectionObserver(([e]) => {
  if (e.isIntersecting && !awakenShown) {
    awakenShown = true;
    setTimeout(() => { awaken.setHeartDocked(true); syncHeartToggle(); }, 1400);
  }
}, { threshold: 0.5 }).observe(awakenCanvas);
awakenCanvas.addEventListener('pointermove', (e) => {
  if (e.pointerType === 'touch') return;
  const r = awakenCanvas.getBoundingClientRect();
  awaken.steer(((e.clientX - r.left) / r.width) * 2 - 1, ((e.clientY - r.top) / r.height) * 2 - 1);
});

// ---------- configurator ----------
const configCanvas = $('#configCanvas');
const config = new Stage(configCanvas, {
  model: C.model, env: C.env, heart: true, frameHeight: 1.16, cameraY: 0.5,
  yawRange: Math.PI, baseYaw: COLLECTION === 'summer' ? 0.85 : 0.35, baseElevation: 0.1, elevationRange: 0.3,
});

let drag = null;
configCanvas.addEventListener('pointerdown', (e) => {
  drag = { x: e.clientX, y: e.clientY, bx: config.target.x, by: config.target.y };
  configCanvas.setPointerCapture(e.pointerId);
});
configCanvas.addEventListener('pointermove', (e) => {
  if (!drag) return;
  config.steer(drag.bx + (e.clientX - drag.x) / 220, drag.by + (e.clientY - drag.y) / 300);
});
['pointerup', 'pointercancel'].forEach((ev) => configCanvas.addEventListener(ev, () => { drag = null; }));

const viewerHeart = $('#viewerHeart');
function syncViewerHeart() {
  viewerHeart.setAttribute('aria-pressed', String(config.heartDocked));
  viewerHeart.textContent = t(config.heartDocked ? 'viewer.heartOff' : 'viewer.heartOn');
}
viewerHeart.addEventListener('click', () => { config.setHeartDocked(!config.heartDocked); syncViewerHeart(); });

const sizeWrap = $('#sizeOptions');
const finishWrap = $('#finishOptions');

function buildOptions() {
  sizeWrap.innerHTML = SIZES.map((s) => `
    <label class="size">
      <input type="radio" name="size" value="${s.cm}" ${s.cm === state.size ? 'checked' : ''}>
      <span class="size-body">
        <span class="size-cm">${s.cm}<small> cm</small></span>
        <span class="size-place" data-size-place="${s.cm}"></span>
        <span class="size-ed" data-size-in="${s.cm}"></span>
      </span>
    </label>`).join('');
  finishWrap.innerHTML = FINISH_KEYS.map((k) => `
    <label class="finish">
      <input type="radio" name="finish" value="${k}" ${k === state.finish ? 'checked' : ''}>
      <span class="swatch swatch-${k}" aria-hidden="true"></span>
      <span class="sr-only" data-finish-name="${k}"></span>
    </label>`).join('');
}

const hex = (c) => `#${c.getHexString()}`;
function hsvHex() { const { h, s, v } = state.hsv; return hex(hsvColor(h, s, v)).toUpperCase(); }

function renderHsv() {
  const { h, s, v } = state.hsv;
  const full = hex(hsvColor(h, 1, 1));
  const cur = hsvHex();
  $('#hsvS').style.setProperty('--track', `linear-gradient(90deg, ${hex(hsvColor(h, 0, v))}, ${hex(hsvColor(h, 1, v))})`);
  $('#hsvV').style.setProperty('--track', `linear-gradient(90deg, #000, ${hex(hsvColor(h, s, 1))})`);
  $('#hsvH').style.setProperty('--thumb', full);
  $('#hsvChip').style.background = cur;
  $('#hsvHex').textContent = cur;
  const sw = $('.swatch-custom');
  if (sw && state.finish === 'custom') sw.style.background = `radial-gradient(circle at 34% 28%, #ffffff 0, ${cur} 30%, ${hex(hsvColor(h, s, v * 0.45))} 100%)`;
}

function finishLabel(lang = state.lang) {
  return state.finish === 'custom' ? `${t('finish.custom', null, lang)} ${hsvHex()}` : t(`finish.${state.finish}`, null, lang);
}

// ---------- size reference scenes ----------
// Each size is shown next to an everyday object, drawn at true scale.
// k = px per cm inside a 320×180 viewBox; G = the surface the piece stands on.
// Profile silhouettes traced from the sculpture's own 3D models, in unit space:
// origin at the base centre, y up is negative. Standing: 1 = height. Resting: 1 = length.
const SILHOUETTE = {
  stand: { d: 'M-0.115 -1.000 L-0.118 -0.997 L-0.116 -0.993 L-0.083 -0.976 L-0.064 -0.963 L-0.052 -0.951 L-0.039 -0.927 L-0.038 -0.904 L-0.044 -0.878 L-0.056 -0.849 L-0.112 -0.740 L-0.137 -0.674 L-0.146 -0.641 L-0.157 -0.592 L-0.167 -0.526 L-0.173 -0.465 L-0.174 -0.379 L-0.169 -0.325 L-0.160 -0.275 L-0.140 -0.208 L-0.127 -0.171 L-0.106 -0.136 L-0.085 -0.108 L-0.056 -0.078 L-0.048 -0.066 L-0.048 -0.061 L-0.052 -0.053 L-0.067 -0.042 L-0.094 -0.033 L-0.170 -0.020 L-0.180 -0.013 L-0.180 -0.004 L-0.171 -0.001 L-0.142 0.000 L0.022 -0.002 L0.025 -0.007 L0.033 -0.047 L0.037 -0.054 L0.042 -0.056 L0.061 -0.047 L0.076 -0.028 L0.093 -0.011 L0.105 -0.003 L0.121 0.000 L0.173 -0.001 L0.180 -0.005 L0.180 -0.012 L0.156 -0.024 L0.140 -0.036 L0.131 -0.047 L0.125 -0.059 L0.122 -0.077 L0.122 -0.104 L0.141 -0.192 L0.156 -0.284 L0.163 -0.357 L0.167 -0.431 L0.167 -0.507 L0.161 -0.600 L0.151 -0.656 L0.142 -0.697 L0.126 -0.747 L0.103 -0.802 L0.090 -0.838 L0.081 -0.874 L0.070 -0.940 L0.066 -0.953 L0.058 -0.965 L0.043 -0.979 L0.030 -0.985 L-0.000 -0.985 L-0.021 -0.981 L-0.035 -0.981 L-0.054 -0.985 L-0.090 -0.999Z', top: 1 },
  rest:  { d: 'M-0.491 -0.565 L-0.500 -0.540 L-0.500 -0.516 L-0.492 -0.465 L-0.485 -0.350 L-0.475 -0.293 L-0.464 -0.260 L-0.427 -0.184 L-0.366 -0.093 L-0.353 -0.077 L-0.333 -0.057 L-0.330 -0.024 L-0.337 0.000 L0.375 0.000 L0.426 -0.005 L0.458 -0.003 L0.464 -0.008 L0.463 -0.015 L0.458 -0.020 L0.400 -0.049 L0.399 -0.053 L0.416 -0.081 L0.469 -0.181 L0.492 -0.214 L0.500 -0.232 L0.499 -0.239 L0.490 -0.246 L0.482 -0.245 L0.469 -0.237 L0.456 -0.225 L0.425 -0.186 L0.408 -0.169 L0.395 -0.158 L0.372 -0.151 L0.349 -0.152 L0.322 -0.164 L0.231 -0.237 L0.204 -0.255 L0.168 -0.273 L0.110 -0.293 L-0.007 -0.325 L-0.075 -0.347 L-0.155 -0.367 L-0.276 -0.414 L-0.302 -0.427 L-0.323 -0.444 L-0.362 -0.499 L-0.380 -0.537 L-0.381 -0.556 L-0.379 -0.565 L-0.367 -0.594 L-0.347 -0.619 L-0.322 -0.646 L-0.323 -0.650 L-0.334 -0.649 L-0.351 -0.642 L-0.367 -0.631 L-0.392 -0.608 L-0.406 -0.601 L-0.447 -0.592 L-0.472 -0.584Z', top: 0.650 },
};
const SIL = SILHOUETTE[COLLECTION === 'summer' ? 'rest' : 'stand'];
const penguinShape = (cx, h, g) => `<path class="scale-penguin" transform="translate(${cx} ${g}) scale(${h})" d="${SIL.d}"/>`;
const penguinTop = (h) => h * SIL.top;

const SCENES = {
  // 14 cm: on a dining table, next to a 26 cm vase with stems
  14: { k: 120 / 46, g: 138, px: 205, draw: (k, g) => {
    const vx = 118, vh = 26 * k, vw = 11 * k;
    const stems = [[-9, 44], [2, 46], [11, 40]].map(([dx, hh]) =>
      `<path class="sc-line" d="M${vx} ${g - vh + 4} Q${vx + dx * k * 0.4} ${g - (vh + hh * k) / 2} ${vx + dx * k} ${g - hh * k}"/>` +
      `<circle class="sc-obj" cx="${vx + dx * k}" cy="${g - hh * k}" r="${2.6 * k}"/>`).join('');
    return `<rect class="sc-obj" x="24" y="${g}" width="272" height="${3 * k}" rx="1.5"/>` +
      `<rect class="sc-obj" x="44" y="${g}" width="${4 * k}" height="60"/><rect class="sc-obj" x="${276 - 4 * k}" y="${g}" width="${4 * k}" height="60"/>` +
      stems +
      `<path class="sc-obj" d="M${vx - vw * 0.28} ${g - vh} L${vx + vw * 0.28} ${g - vh} C${vx + vw * 0.3} ${g - vh * 0.7} ${vx + vw * 0.62} ${g - vh * 0.55} ${vx + vw * 0.5} ${g}` +
      ` L${vx - vw * 0.5} ${g} C${vx - vw * 0.62} ${g - vh * 0.55} ${vx - vw * 0.3} ${g - vh * 0.7} ${vx - vw * 0.28} ${g - vh} Z"/>`;
  } },
  // 24 cm: on a nightstand, next to a 50 cm lamp
  24: { k: 120 / 54, g: 128, px: 196, draw: (k, g) => {
    const lx = 124, x0 = 160 - 30 * k, w = 60 * k;
    return `<rect class="sc-obj" x="${x0}" y="${g}" width="${w}" height="80" rx="2"/>` +
      `<line class="sc-cut" x1="${x0 + 6}" y1="${g + 18 * k}" x2="${x0 + w - 6}" y2="${g + 18 * k}"/>` +
      `<circle class="sc-cut-dot" cx="160" cy="${g + 9 * k}" r="1.8"/>` +
      `<rect class="sc-obj" x="${lx - 7 * k}" y="${g - 2 * k}" width="${14 * k}" height="${2 * k}" rx="1"/>` +
      `<rect class="sc-obj" x="${lx - 0.7 * k}" y="${g - 30 * k}" width="${1.4 * k}" height="${28 * k}"/>` +
      `<path class="sc-obj" d="M${lx - 9 * k} ${g - 50 * k} L${lx + 9 * k} ${g - 50 * k} L${lx + 15 * k} ${g - 30 * k} L${lx - 15 * k} ${g - 30 * k} Z"/>`;
  } },
  // 48 cm: on the floor, next to an 85 cm armchair
  48: { k: 128 / 88, g: 164, px: 238, draw: (k, g) => {
    const x0 = 46, w = 82 * k;
    return `<path class="sc-obj" d="M${x0 + 8 * k} ${g - 85 * k} Q${x0 + w / 2} ${g - 90 * k} ${x0 + w - 8 * k} ${g - 85 * k} L${x0 + w - 8 * k} ${g - 45 * k} L${x0 + 8 * k} ${g - 45 * k} Z"/>` +
      `<rect class="sc-obj" x="${x0 + 6 * k}" y="${g - 46 * k}" width="${w - 12 * k}" height="${16 * k}" rx="${3 * k}"/>` +
      `<rect class="sc-obj" x="${x0}" y="${g - 62 * k}" width="${12 * k}" height="${34 * k}" rx="${4 * k}"/>` +
      `<rect class="sc-obj" x="${x0 + w - 12 * k}" y="${g - 62 * k}" width="${12 * k}" height="${34 * k}" rx="${4 * k}"/>` +
      `<rect class="sc-obj" x="${x0 + 3 * k}" y="${g - 30 * k}" width="${3 * k}" height="${30 * k}"/>` +
      `<rect class="sc-obj" x="${x0 + w - 6 * k}" y="${g - 30 * k}" width="${3 * k}" height="${30 * k}"/>`;
  } },
  // 60 cm: in the entrance, next to an 80 cm console with books and a bowl
  60: { k: 128 / 96, g: 164, px: 244, draw: (k, g) => {
    const x0 = 34, w = 100 * k, top = g - 80 * k;
    return `<rect class="sc-obj" x="${x0}" y="${top}" width="${w}" height="${4 * k}" rx="1"/>` +
      `<rect class="sc-obj" x="${x0 + 4 * k}" y="${top}" width="${2.5 * k}" height="${80 * k}"/>` +
      `<rect class="sc-obj" x="${x0 + w - 6.5 * k}" y="${top}" width="${2.5 * k}" height="${80 * k}"/>` +
      `<rect class="sc-obj" x="${x0 + 4 * k}" y="${g - 22 * k}" width="${w - 8 * k}" height="${2 * k}"/>` +
      `<rect class="sc-obj" x="${x0 + 14 * k}" y="${top - 4 * k}" width="${26 * k}" height="${4 * k}" rx="0.6"/>` +
      `<rect class="sc-obj" x="${x0 + 16 * k}" y="${top - 7.5 * k}" width="${22 * k}" height="${3.5 * k}" rx="0.6"/>` +
      `<path class="sc-obj" d="M${x0 + 58 * k} ${top - 9 * k} L${x0 + 86 * k} ${top - 9 * k} Q${x0 + 80 * k} ${top} ${x0 + 72 * k} ${top} Q${x0 + 64 * k} ${top} ${x0 + 58 * k} ${top - 9 * k} Z"/>`;
  } },
  // 90 cm: on the floor, next to a 1.75 m person
  90: { k: 128 / 178, g: 164, px: 214, person: true, draw: (k, g) => {
    // original silhouette: 96 units = 175 cm, feet at y=110, centred at x=70
    const s = (175 * k) / 96;
    return `<g class="sc-obj" transform="translate(${96 - 70 * s} ${g - 110 * s}) scale(${s})">` +
      `<circle cx="70" cy="22" r="8"/><path d="M58 34 h24 l5 40 h-7 l-2 36 h-7 l-1-30 h-2 l-1 30 h-7 l-2-36 h-7 z"/></g>` +
      `<text class="scale-label" x="96" y="${g - 175 * k - 6}" text-anchor="middle">${t('scale.person')}</text>`;
  } },
};

let shownScene = null;
function renderScale() {
  const sc = SCENES[state.size];
  const { k, g, px } = sc;
  const h = state.size * k;
  const svg = $('#scaleSvg');
  const paint = () => {
    svg.innerHTML = `<line class="scale-ground" x1="0" y1="${g}" x2="320" y2="${g}"/>` + sc.draw(k, g) +
      penguinShape(px, h, g) +
      `<text class="scale-label scale-label-piece" x="${px}" y="${g - penguinTop(h) - 7}" text-anchor="middle">${state.size} cm</text>`;
  };
  $('#scaleCaption').textContent = t(`scale.${state.size}`);
  const key = `${state.size}-${state.lang}`;
  if (shownScene === key) return;
  const first = shownScene === null;
  shownScene = key;
  if (first || matchMedia('(prefers-reduced-motion: reduce)').matches) { paint(); return; }
  svg.classList.add('is-swapping');
  setTimeout(() => { paint(); svg.classList.remove('is-swapping'); }, 180);
}

function renderConfig() {
  const size = SIZES.find((s) => s.cm === state.size);
  $$('[data-size-place]').forEach((el) => { el.textContent = t(`size.${el.dataset.sizePlace}`); });
  $$('[data-size-in]').forEach((el) => {
    el.textContent = state.lang === 'en' ? `${(+el.dataset.sizeIn / 2.54).toFixed(1)} in` : '';
  });
  $$('[data-finish-name]').forEach((el) => {
    el.textContent = t(`finish.${el.dataset.finishName}`);
    el.closest('label').title = t(`finish.${el.dataset.finishName}`);
  });
  $('#finishName').textContent = finishLabel();
  $('#finishLine').textContent = t(`finishline.${state.finish}`);
  $('#hsvPanel').hidden = state.finish !== 'custom';
  renderHsv();

  $('#engraveInput').placeholder = t(`engrave.${state.for}`);
  const words = state.engrave.trim() || t(`engrave.${state.for}`);
  $('#plinthWords').textContent = `“${words}”`;
  $('#plinthWords').classList.toggle('is-example', !state.engrave.trim());
  $('#plinthLine').textContent = t(`forline.${state.for}`);
  $('#summaryText').textContent = summary();

  renderScale();

  syncViewerHeart();
  if (typeof syncHeartToggle === 'function') syncHeartToggle();
  config.setScale(size.scale);
  config.setFinish(state.finish, state.hsv, state.surface);
}

// lang defaults to the visitor's language; the studio email always uses Spanish.
function summary(lang = state.lang) {
  return t('summary.text', {
    collection: C.name,
    size: state.size,
    finish: finishLabel(lang),
    surface: t(`surface.${state.surface}`, null, lang).toLowerCase(),
  }, lang);
}

$('#configForm').addEventListener('change', (e) => {
  const { name, value } = e.target;
  if (name === 'for') state.for = value;
  if (name === 'size') state.size = +value;
  if (name === 'finish') state.finish = value;
  if (name === 'surface') state.surface = value;
  renderConfig();
});
['hsvH', 'hsvS', 'hsvV'].forEach((id) => $(`#${id}`).addEventListener('input', () => {
  state.hsv = { h: +$('#hsvH').value, s: $('#hsvS').value / 100, v: $('#hsvV').value / 100 };
  renderConfig();
}));
$('#engraveInput').addEventListener('input', (e) => { state.engrave = e.target.value; renderConfig(); });

// ---------- request dialog ----------
const dialog = $('#requestDialog');
const form = $('#requestForm');
const errorBox = $('#formError');

let merchItem = null; // set when the dialog was opened from the merch section
function requestPiece(lang = state.lang) {
  return merchItem ? t('merch.request', { item: t(`merch.${merchItem}`, null, lang) }, lang) : summary(lang);
}
function openRequest() {
  $('#requestPiece').textContent = requestPiece();
  $('#requestEngrave').textContent = !merchItem && state.engrave.trim() ? `“${state.engrave.trim()}”` : '';
  $('#fGift').checked = !merchItem && state.for !== 'self';
  $('#requestFormWrap').hidden = false;
  $('#requestSuccess').hidden = true;
  errorBox.hidden = true;
  dialog.showModal();
  document.body.classList.add('dialog-open');
}
function closeRequest() { dialog.close(); }
dialog.addEventListener('close', () => document.body.classList.remove('dialog-open'));
$$('.js-open-request').forEach((b) => b.addEventListener('click', () => { merchItem = null; openRequest(); }));
$$('.js-merch').forEach((b) => b.addEventListener('click', () => { merchItem = b.dataset.item; openRequest(); }));
$('#dialogClose').addEventListener('click', closeRequest);
$('#successClose').addEventListener('click', closeRequest);
dialog.addEventListener('click', (e) => { if (e.target === dialog) closeRequest(); });

form.addEventListener('submit', async (e) => {
  e.preventDefault();
  errorBox.hidden = true;
  if (!form.checkValidity()) { form.reportValidity(); return; }
  if ($('#fHoney').value) return;

  const btn = $('#submitBtn');
  btn.disabled = true;
  btn.textContent = t('form.sending');
  const piece = requestPiece('es');
  const { h, s, v } = state.hsv;
  const payload = {
    _subject: t('form.subject', { piece }, 'es'),
    _template: 'table',
    _captcha: 'false',
    _autoresponse: t('form.autoresponse'),
    Nombre: $('#fName').value.trim(),
    email: $('#fEmail').value.trim(),
    Telefono: $('#fPhone').value.trim(),
    Ubicacion: $('#fLocation').value.trim(),
    Coleccion: C.name,
    Pieza: piece,
    Tamano: `${state.size} cm${COLLECTION === 'summer' ? ' de largo' : ''}`,
    Acabado: t(`finish.${state.finish}`, null, 'es'),
    Color: state.finish === 'custom' ? `${hsvHex()} (H ${h}°, S ${Math.round(s * 100)}%, V ${Math.round(v * 100)}%)` : '—',
    Superficie: t(`surface.${state.surface}`, null, 'es'),
    Para: t(`for.${state.for}`, null, 'es'),
    Grabado: merchItem ? '—' : (state.engrave.trim() || t('form.none', null, 'es')),
    Regalo: $('#fGift').checked ? 'Sí' : 'No',
    Mensaje: $('#fMessage').value.trim(),
    Idioma: state.lang.toUpperCase(),
  };
  try {
    const res = await fetch(FORM_ENDPOINT, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
      body: JSON.stringify(payload),
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok || String(data.success) !== 'true') throw new Error(data.message || res.status);
    $('#successBody').textContent = t('form.successBody', { email: payload.email });
    $('#requestFormWrap').hidden = true;
    $('#requestSuccess').hidden = false;
    form.reset();
  } catch {
    errorBox.textContent = t('form.error');
    errorBox.hidden = false;
  } finally {
    btn.disabled = false;
    btn.textContent = t('form.submit');
  }
});

// ---------- boot ----------
buildOptions();
const saved = storageGet('pel-lang');
applyLanguage(saved || ((navigator.language || 'es').toLowerCase().startsWith('es') ? 'es' : 'en'));
