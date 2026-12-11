import './style.css';
import { CATEGORIES, CATEGORY_LABEL, PIECES, bustSVG, uid, type Category } from './pieces';
import { preloadVoices, sfx, speak, unlockAudio, voiceState } from './audio';

// ═════════════════════════ utilidades ═════════════════════════
const NS = 'http://www.w3.org/2000/svg';
const INK = '#2b1d3a';
type Attrs = Record<string, string | number>;

function el<K extends keyof SVGElementTagNameMap>(tag: K, attrs: Attrs = {}, parent?: Element): SVGElementTagNameMap[K] {
  const e = document.createElementNS(NS, tag);
  for (const k in attrs) e.setAttribute(k, String(attrs[k]));
  if (parent) parent.appendChild(e);
  return e;
}

function g(parent: Element, attrs: Attrs = {}, html = ''): SVGGElement {
  const e = el('g', attrs, parent);
  if (html) e.innerHTML = html;
  return e;
}

interface TextOpts {
  anchor?: 'start' | 'middle' | 'end';
  stroke?: string;
  sw?: number;
}
function txt(parent: Element, x: number, y: number, s: string, size: number, fill = '#fff', o: TextOpts = {}): SVGTextElement {
  const t = el(
    'text',
    {
      x,
      y,
      'font-size': size,
      fill,
      'text-anchor': o.anchor ?? 'middle',
      'dominant-baseline': 'central',
      ...(o.stroke ? { stroke: o.stroke, 'stroke-width': o.sw ?? 4, 'paint-order': 'stroke', 'stroke-linejoin': 'round' } : {}),
    },
    parent,
  );
  t.textContent = s.toLocaleUpperCase('es');
  return t;
}
const setTxt = (t: SVGTextElement, s: string) => (t.textContent = s.toLocaleUpperCase('es'));

const ease = {
  inOut: (t: number) => (t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2),
  out: (t: number) => 1 - Math.pow(1 - t, 3),
  in: (t: number) => t * t * t,
  outBack: (t: number) => {
    const c1 = 1.70158,
      c3 = c1 + 1;
    return 1 + c3 * Math.pow(t - 1, 3) + c1 * Math.pow(t - 1, 2);
  },
  linear: (t: number) => t,
};
function tween(ms: number, fn: (t: number) => void, e: (t: number) => number = ease.inOut): Promise<void> {
  return new Promise((res) => {
    const t0 = performance.now();
    const step = (now: number) => {
      const p = Math.min(1, (now - t0) / ms);
      fn(e(p));
      if (p < 1) requestAnimationFrame(step);
      else res();
    };
    requestAnimationFrame(step);
  });
}
const wait = (ms: number) => new Promise<void>((r) => setTimeout(r, ms));
const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
const rand = (a: number, b: number) => a + Math.floor(Math.random() * (b - a + 1));
const pick = <T,>(arr: T[]): T => arr[Math.floor(Math.random() * arr.length)];
function sample(n: number, total: number): number[] {
  const a = Array.from({ length: total }, (_, i) => i);
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a.slice(0, n);
}

// ═════════════════════════ niveles ═════════════════════════
interface LevelDef {
  coins: number[];
  price: () => number;
}
const LEVELS: LevelDef[] = [
  { coins: [1, 5, 10], price: () => pick([3, 4, 5, 6, 7, 8, 9, 10, 20, 30, 40]) },
  { coins: [1, 5, 10], price: () => 5 * rand(1, 12) },
  { coins: [1, 2, 5, 10, 20], price: () => rand(12, 75) },
  { coins: [1, 2, 5, 10, 20, 50], price: () => rand(35, 99) },
];

// ═════════════════════════ guardado ═════════════════════════
interface Costume {
  parts: number[]; // índice de pieza por categoría, en el orden de CATEGORIES
  prices: number[];
  total: number;
}
interface LevelSave {
  slots: (Costume | null)[];
  progress: number;
  won: boolean;
}
interface SaveData {
  unlocked: number; // nivel más alto desbloqueado (1..4)
  current: number; // índice 0..3
  levels: LevelSave[];
  finished: boolean;
  welcomed: boolean;
}
const SAVE_KEY = 'fabrica-disfraces-locos-v1';
const freshSave = (): SaveData => ({
  unlocked: 1,
  current: 0,
  levels: [0, 1, 2, 3].map(() => ({ slots: [null, null, null, null], progress: 0, won: false })),
  finished: false,
  welcomed: false,
});
function loadSave(): SaveData {
  try {
    const raw = localStorage.getItem(SAVE_KEY);
    if (raw) {
      const d = JSON.parse(raw) as SaveData;
      if (d && Array.isArray(d.levels) && d.levels.length === 4) {
        d.unlocked = Math.min(4, Math.max(1, d.unlocked | 0));
        d.current = Math.min(d.unlocked - 1, Math.max(0, d.current | 0));
        return d;
      }
    }
  } catch {
    /* sin almacenamiento: se juega igual */
  }
  return freshSave();
}
const save = loadSave();
function persist(): void {
  try {
    localStorage.setItem(SAVE_KEY, JSON.stringify(save));
  } catch {
    /* ignorar */
  }
}

// ═════════════════════════ estado de la tanda ═════════════════════════
interface Round {
  options: Record<Category, number[]>;
  prices: Record<Category, number[]>;
  shown: Record<Category, number>;
  bought: Record<Category, boolean>;
}
let round: Round;
let selected: Category | null = null;
let inserted = 0; // lo que ya se tocó (incluye monedas en vuelo)
let displayed = 0; // lo que muestra el visor
let overpaid = false;
let busy = false;
let gen = 0; // invalida monedas en vuelo al devolver
let handVisible = false;
let stackCount = 0;

const BUST = { x: 247, y: 162, s: 1.15 };
const SLOT = { x: 100, y: 324 };
const BOOK_BTN = { x: 83, y: 35 };
const HAND_HIDDEN = 200;

const priceOf = (c: Category) => round.prices[c][round.shown[c]];
const pieceOf = (c: Category) => round.options[c][round.shown[c]];

// ═════════════════════════ SVG raíz ═════════════════════════
const app = document.getElementById('app')!;
const svg = el('svg', { id: 'game', viewBox: '0 0 800 600', preserveAspectRatio: 'xMidYMid meet' }, app);
const defs = el('defs', {}, svg);
defs.innerHTML = `
  <radialGradient id="gBg" cx="50%" cy="40%" r="75%"><stop offset="0" stop-color="#4a2a86"/><stop offset="1" stop-color="#170b30"/></radialGradient>
  <linearGradient id="gGold" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#ffe48a"/><stop offset=".5" stop-color="#f2b631"/><stop offset="1" stop-color="#c47f12"/></linearGradient>
  <radialGradient id="gStage" cx="50%" cy="35%" r="70%"><stop offset="0" stop-color="#3550c8"/><stop offset="1" stop-color="#0f1748"/></radialGradient>
  <linearGradient id="gMachine" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#3fd6c8"/><stop offset="1" stop-color="#14857c"/></linearGradient>
  <linearGradient id="gRow" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fff7dc"/><stop offset="1" stop-color="#ffdf94"/></linearGradient>
  <linearGradient id="gRowSel" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fff0fa"/><stop offset="1" stop-color="#ffb7e0"/></linearGradient>
  <linearGradient id="gRowDone" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#eaffea"/><stop offset="1" stop-color="#b6f0b0"/></linearGradient>
  <linearGradient id="gWin" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#26408f"/><stop offset="1" stop-color="#121c52"/></linearGradient>
  <linearGradient id="gCurtain" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#8c0a18"/><stop offset=".5" stop-color="#e0283a"/><stop offset="1" stop-color="#8c0a18"/></linearGradient>
  <filter id="fShadow" x="-20%" y="-20%" width="140%" height="140%"><feDropShadow dx="0" dy="3" stdDeviation="2.5" flood-color="#000" flood-opacity=".35"/></filter>
`;

// ═════════════════════════ fondo ═════════════════════════
el('rect', { x: 0, y: 0, width: 800, height: 600, fill: 'url(#gBg)' }, svg);
{
  const bg = g(svg, { opacity: 0.35 });
  for (let i = 0; i < 40; i++) {
    el('circle', { cx: rand(0, 800), cy: rand(70, 600), r: Math.random() * 1.8 + 0.6, fill: '#fff' }, bg);
  }
}

// ═════════════════════════ barra superior ═════════════════════════
el('rect', { x: 0, y: 0, width: 800, height: 70, fill: '#2a1650' }, svg);
el('rect', { x: 0, y: 68, width: 800, height: 4, fill: 'url(#gGold)' }, svg);

// Botón LIBRO
const bookBtnOuter = g(svg);
const bookBtn = g(bookBtnOuter, { class: 'btn', transform: 'translate(8,6)' });
el('rect', { x: 0, y: 0, width: 150, height: 58, rx: 14, fill: '#ffd23f', stroke: INK, 'stroke-width': 3, class: 'hov', filter: 'url(#fShadow)' }, bookBtn);
g(
  bookBtn,
  { transform: 'translate(12,7)' },
  `<rect x="0" y="0" width="36" height="44" rx="5" fill="#e63946" stroke="${INK}" stroke-width="2.5"/>
   <rect x="8" y="4" width="24" height="36" rx="3" fill="#fff4d6" stroke="${INK}" stroke-width="1.5"/>
   <path d="M13,12 L28,12 M13,19 L28,19 M13,26 L24,26" stroke="#c9b48a" stroke-width="2" stroke-linecap="round"/>
   ${[6, 15, 24, 33].map((y) => `<circle cx="2" cy="${y + 3}" r="3.2" fill="#fff" stroke="${INK}" stroke-width="1.5"/>`).join('')}
   <polygon points="27,30 29,35 34,35 30,38 32,43 27,40 22,43 24,38 20,35 25,35" fill="#ffd23f" stroke="${INK}" stroke-width="1.2"/>`,
);
txt(bookBtn, 100, 29, 'LIBRO', 23, INK);
bookBtn.addEventListener('click', () => {
  unlockAudio();
  openBook(save.current, true);
});

// Selector de niveles
const levelBtns: SVGGElement[] = [];
for (let i = 0; i < 4; i++) {
  const b = g(svg, { transform: `translate(${170 + i * 94},8)` });
  b.addEventListener('click', () => onLevel(i));
  levelBtns.push(b);
}
function lockIcon(x: number, y: number, s = 1): string {
  return `<g transform="translate(${x},${y}) scale(${s})"><path d="M-7,-2 L-7,-8 Q-7,-15 0,-15 Q7,-15 7,-8 L7,-2" fill="none" stroke="${INK}" stroke-width="6"/><path d="M-7,-2 L-7,-8 Q-7,-15 0,-15 Q7,-15 7,-8 L7,-2" fill="none" stroke="#c0c6cf" stroke-width="3"/><rect x="-11" y="-3" width="22" height="18" rx="4" fill="#ffc928" stroke="${INK}" stroke-width="2.5"/><circle cx="0" cy="5" r="2.6" fill="${INK}"/><rect x="-1.2" y="5" width="2.4" height="6" fill="${INK}"/></g>`;
}
function renderLevels(): void {
  levelBtns.forEach((b, i) => {
    b.innerHTML = '';
    const locked = i + 1 > save.unlocked;
    const cur = i === save.current;
    b.setAttribute('class', locked ? 'disabled' : 'btn');
    const fill = locked ? '#5d5273' : cur ? '#ff5fa2' : '#3a86ff';
    el('rect', { x: 0, y: 0, width: 88, height: 54, rx: 12, fill, stroke: cur ? '#fff' : INK, 'stroke-width': cur ? 4 : 3, class: 'hov', filter: 'url(#fShadow)' }, b);
    txt(b, 44, 14, 'NIVEL', 13, locked ? '#b9b0cc' : '#fff');
    txt(b, locked ? 30 : 44, 36, String(i + 1), 26, locked ? '#b9b0cc' : '#fff', { stroke: INK, sw: 4 });
    if (locked) g(b, {}, lockIcon(62, 36, 1.05));
    else if (save.levels[i].won) g(b, {}, `<polygon points="${starPts(76, 12, 10)}" fill="#ffd23f" stroke="${INK}" stroke-width="2"/>`);
  });
}
function starPts(cx: number, cy: number, r: number): string {
  const p: string[] = [];
  for (let i = 0; i < 10; i++) {
    const rr = i % 2 ? r * 0.45 : r;
    const a = ((-90 + i * 36) * Math.PI) / 180;
    p.push(`${(cx + Math.cos(a) * rr).toFixed(1)},${(cy + Math.sin(a) * rr).toFixed(1)}`);
  }
  return p.join(' ');
}

// Medallones
const medals: SVGGElement[] = [];
for (let i = 0; i < 4; i++) medals.push(g(svg, { transform: `translate(${572 + i * 60},36)` }));
const giftIcon = (s = 1) =>
  `<g transform="scale(${s})"><rect x="-13" y="-6" width="26" height="20" rx="3" fill="#ff5fa2" stroke="${INK}" stroke-width="2"/><rect x="-15" y="-11" width="30" height="7" rx="2" fill="#ff8fc7" stroke="${INK}" stroke-width="2"/><rect x="-3" y="-11" width="6" height="25" fill="#ffe14d" stroke="${INK}" stroke-width="1.5"/><path d="M0,-11 Q-12,-22 -12,-13 Q-10,-9 0,-11 Q12,-22 12,-13 Q10,-9 0,-11Z" fill="#ffe14d" stroke="${INK}" stroke-width="1.5"/></g>`;
function renderMedals(popIndex = -1): void {
  const lv = save.levels[save.current];
  medals.forEach((m, i) => {
    const done = i < lv.progress;
    m.innerHTML = done
      ? `<circle r="25" fill="url(#gGold)" stroke="${INK}" stroke-width="3"/><circle r="19" fill="#fff4c2" stroke="#d4a017" stroke-width="2"/>${giftIcon(1)}`
      : `<circle r="25" fill="#1d0f3a" stroke="#7a68a3" stroke-width="3" stroke-dasharray="6 4"/>`;
    if (!done) txt(m, 0, 1, String(i + 1), 20, '#5d4d82');
    if (i === popIndex) {
      void tween(500, (t) => m.setAttribute('transform', `translate(${572 + i * 60},36) scale(${t})`), ease.outBack);
    }
  });
}

// ═════════════════════════ máquina de monedas (izquierda) ═════════════════════════
const machine = g(svg);
el('rect', { x: 14, y: 80, width: 172, height: 512, rx: 22, fill: 'url(#gMachine)', stroke: INK, 'stroke-width': 4, filter: 'url(#fShadow)' }, machine);
el('rect', { x: 24, y: 90, width: 152, height: 492, rx: 16, fill: 'none', stroke: '#fff', 'stroke-opacity': 0.25, 'stroke-width': 3 }, machine);
// Cara del anfitrión
el('rect', { x: 34, y: 88, width: 132, height: 60, rx: 28, fill: '#1b2a4a', stroke: INK, 'stroke-width': 3 }, machine);
const eyes = g(machine, {}, `<circle cx="72" cy="110" r="11" fill="#fff"/><circle cx="128" cy="110" r="11" fill="#fff"/>`);
const pupils = g(machine, {}, `<circle cx="74" cy="112" r="5.5" fill="${INK}"/><circle cx="130" cy="112" r="5.5" fill="${INK}"/>`);
const lids = g(machine, { opacity: 0 }, `<rect x="58" y="98" width="28" height="24" rx="10" fill="#1b2a4a"/><rect x="114" y="98" width="28" height="24" rx="10" fill="#1b2a4a"/>`);
const mouth = el('ellipse', { cx: 100, cy: 133, rx: 16, ry: 3, fill: '#ff6f91', stroke: '#fff', 'stroke-width': 2 }, machine);
void eyes;
// Visor
el('rect', { x: 26, y: 156, width: 148, height: 80, rx: 12, fill: '#0b1f12', stroke: INK, 'stroke-width': 4 }, machine);
txt(machine, 100, 172, 'PUSISTE', 13, '#7cff6b');
const displayText = txt(machine, 100, 208, '$0', 42, '#7cff6b');
// Precio objetivo
el('rect', { x: 26, y: 244, width: 148, height: 32, rx: 10, fill: '#fff8dc', stroke: INK, 'stroke-width': 3 }, machine);
const priceLabel = txt(machine, 100, 260, 'ELEGÍ PRENDA', 15, INK);
// Ranura
el('rect', { x: 40, y: 284, width: 120, height: 62, rx: 14, fill: '#c0c6cf', stroke: INK, 'stroke-width': 3 }, machine);
el('rect', { x: 58, y: 318, width: 84, height: 12, rx: 6, fill: '#111' }, machine);
const slotGlow = el('rect', { x: 55, y: 315, width: 90, height: 18, rx: 9, fill: 'none', stroke: '#ffe14d', 'stroke-width': 3, class: 'glow', opacity: 0 }, machine);
const slotArrows = g(machine, { opacity: 0 });
g(slotArrows, { class: 'bob' }, `<path d="M88,290 L100,302 L112,290" fill="none" stroke="#ffe14d" stroke-width="5" stroke-linecap="round" stroke-linejoin="round"/><path d="M88,300 L100,312 L112,300" fill="none" stroke="#ff7b00" stroke-width="5" stroke-linecap="round" stroke-linejoin="round"/>`);
// Ventana de monedas ingresadas
el('rect', { x: 34, y: 356, width: 132, height: 96, rx: 14, fill: '#0d1440', stroke: INK, 'stroke-width': 3 }, machine);
el('clipPath', { id: 'cStack' }, defs).innerHTML = '<rect x="36" y="358" width="128" height="92" rx="12"/>';
const stackOuter = g(machine, { 'clip-path': 'url(#cStack)' });
let stackG = g(stackOuter);
el('path', { d: 'M44,366 Q60,360 76,366', stroke: '#fff', 'stroke-opacity': 0.3, 'stroke-width': 4, fill: 'none', 'stroke-linecap': 'round' }, machine);
// Cartel
el('rect', { x: 30, y: 462, width: 140, height: 30, rx: 8, fill: '#ffd23f', stroke: INK, 'stroke-width': 3 }, machine);
txt(machine, 100, 477, 'NO DA VUELTO', 14, '#c1121f');
// DEVOLVER
const devBtn = g(machine, { class: 'btn' });
const devInner = g(devBtn);
el('rect', { x: 24, y: 502, width: 152, height: 80, rx: 18, fill: '#e63946', stroke: INK, 'stroke-width': 4, class: 'hov', filter: 'url(#fShadow)' }, devInner);
el('rect', { x: 32, y: 508, width: 136, height: 22, rx: 11, fill: '#fff', opacity: 0.22 }, devInner);
txt(devInner, 100, 542, 'DEVOLVER', 24, '#fff', { stroke: INK, sw: 4 });
devBtn.addEventListener('click', onDevolver);
function setDevolverAlert(on: boolean): void {
  devInner.setAttribute('class', on ? 'pulse' : '');
}

function coinStyle(v: number): { rim: string; face: string; r: number } {
  switch (v) {
    case 1:
      return { rim: '#b5793a', face: '#e6ae6e', r: 26 };
    case 2:
      return { rim: '#8e98a6', face: '#dfe3ea', r: 27 };
    case 5:
      return { rim: '#c99400', face: '#ffd23f', r: 29 };
    case 10:
      return { rim: '#b8c0cc', face: '#ffd23f', r: 31 };
    case 20:
      return { rim: '#2fa8d8', face: '#ffe27a', r: 32 };
    default:
      return { rim: '#9b5de5', face: '#ffd23f', r: 34 };
  }
}
function coinSVG(v: number, scale = 1): string {
  const c = coinStyle(v);
  const r = c.r * scale;
  const fs = (v >= 10 ? 0.62 : 0.72) * r;
  return `<circle r="${r}" fill="${c.rim}" stroke="${INK}" stroke-width="2.5"/>
    <circle r="${r * 0.78}" fill="${c.face}" stroke="${INK}" stroke-width="1.2" stroke-opacity=".5"/>
    <path d="M${-r * 0.5},${-r * 0.45} A${r * 0.68},${r * 0.68} 0 0 1 ${r * 0.2},${-r * 0.66}" fill="none" stroke="#fff" stroke-opacity=".7" stroke-width="${Math.max(1.5, r * 0.09)}" stroke-linecap="round"/>
    <text x="0" y="${r * 0.04}" font-size="${fs}" fill="${INK}" text-anchor="middle" dominant-baseline="central">$${v}</text>`;
}

function updateDisplay(): void {
  setTxt(displayText, `$${displayed}`);
  displayText.setAttribute('fill', overpaid ? '#ff4d4d' : '#7cff6b');
}
function updatePriceLabel(): void {
  if (selected) {
    setTxt(priceLabel, `PRECIO $${priceOf(selected)}`);
    priceLabel.setAttribute('font-size', '18');
  } else {
    setTxt(priceLabel, 'ELEGÍ PRENDA');
    priceLabel.setAttribute('font-size', '15');
  }
}
function addCoinToStack(v: number): void {
  const i = stackCount++;
  const col = i % 5;
  const layer = Math.floor(i / 5);
  const x = 52 + col * 24 + (layer % 2) * 6;
  const y = 436 - Math.min(layer, 5) * 13;
  const c = g(stackG, {}, coinSVG(v, 0.42));
  void tween(250, (t) => c.setAttribute('transform', `translate(${x},${lerp(360, y, t)})`), ease.in);
}
async function clearStack(animate: boolean): Promise<void> {
  stackCount = 0;
  const old = stackG;
  stackG = g(stackOuter);
  if (animate && old.childNodes.length) {
    await tween(350, (t) => {
      old.setAttribute('transform', `translate(0,${t * 110})`);
      old.setAttribute('opacity', String(1 - t));
    });
  }
  old.remove();
}

// ═════════════════════════ escenario (centro) ═════════════════════════
const stage = g(svg);
el('path', { d: 'M204,470 L204,150 Q204,78 362,78 Q520,78 520,150 L520,470 Z', fill: 'url(#gGold)', stroke: INK, 'stroke-width': 4, filter: 'url(#fShadow)' }, stage);
el('path', { d: 'M220,444 L220,156 Q220,96 362,96 Q504,96 504,156 L504,444 Z', fill: 'url(#gStage)', stroke: INK, 'stroke-width': 3 }, stage);
g(
  stage,
  { opacity: 0.1 },
  [-60, -30, 0, 30, 60].map((a) => `<polygon points="362,96 ${362 + Math.tan(((a - 9) * Math.PI) / 180) * 340},444 ${362 + Math.tan(((a + 9) * Math.PI) / 180) * 340},444" fill="#fff"/>`).join(''),
);
el('ellipse', { cx: 362, cy: 436, rx: 120, ry: 12, fill: '#fff', opacity: 0.15 }, stage);
const curtain = `<path d="M220,112 Q262,100 300,98 Q262,128 252,200 Q244,320 252,444 L220,444 Z" fill="url(#gCurtain)" stroke="${INK}" stroke-width="3"/><path d="M232,140 Q236,300 232,440 M244,130 Q240,280 244,440" stroke="#7a0712" stroke-width="2" fill="none" opacity=".7"/><circle cx="246" cy="270" r="7" fill="#ffd23f" stroke="${INK}" stroke-width="2"/>`;
g(stage, {}, curtain + `<g transform="translate(724,0) scale(-1,1)">${curtain}</g>`);
// guirnalda de lamparitas en el arco
{
  const bulbs = g(stage);
  for (let i = 0; i <= 16; i++) {
    const a = Math.PI + (i / 16) * Math.PI;
    const x = 362 + Math.cos(a) * 150;
    const y = 160 + Math.sin(a) * 74;
    el('circle', { cx: x.toFixed(1), cy: y.toFixed(1), r: 4.5, fill: i % 2 ? '#ffe14d' : '#ff8fc7', stroke: INK, 'stroke-width': 1.5, class: i % 2 ? 'blink' : '' }, bulbs);
  }
  g(stage, {}, `<polygon points="${starPts(362, 86, 14)}" fill="#ffe14d" stroke="${INK}" stroke-width="2.5"/>`);
}
// Cartel con el título sobre el pie del escenario
el('rect', { x: 214, y: 446, width: 296, height: 24, rx: 8, fill: '#5b2a86', stroke: INK, 'stroke-width': 3 }, stage);
txt(stage, 362, 458, 'FÁBRICA DE DISFRACES LOCOS', 14, '#ffe14d');

const bustG = g(stage, { transform: `translate(${BUST.x},${BUST.y}) scale(${BUST.s})` });
g(bustG, {}, bustSVG());
// Capas: Cuerpo, Cabeza, Ojos, Nariz/Boca
const bustLayers: Record<Category, SVGGElement> = {
  body: g(bustG),
  head: g(bustG),
  eyes: g(bustG),
  nose: g(bustG),
};

// ═════════════════════════ cartel de ayuda + mano (abajo al centro) ═════════════════════════
const hint = g(svg);
el('rect', { x: 214, y: 482, width: 296, height: 104, rx: 18, fill: '#fff8dc', stroke: INK, 'stroke-width': 3, filter: 'url(#fShadow)' }, hint);
const hint1 = txt(hint, 362, 516, '', 19, '#5b2a86');
const hint2 = txt(hint, 362, 548, '', 19, '#e63946');
const hintArrow = g(hint);
function setHint(a: string, b: string, arrow: 'left' | 'right' | null): void {
  setTxt(hint1, a);
  setTxt(hint2, b);
  hintArrow.innerHTML = '';
  const shift = arrow === 'right' ? -14 : arrow === 'left' ? 16 : 0;
  hint1.setAttribute('x', String(362 + shift));
  hint2.setAttribute('x', String(362 + shift));
  if (arrow === 'right') g(hintArrow, { class: 'bob' }, `<polygon points="488,520 488,500 506,534 488,568 488,548 470,548 470,520" fill="#ff7b00" stroke="${INK}" stroke-width="2.5" stroke-linejoin="round"/>`);
  if (arrow === 'left') g(hintArrow, { class: 'bob' }, `<polygon points="236,520 236,500 218,534 236,568 236,548 254,548 254,520" fill="#e63946" stroke="${INK}" stroke-width="2.5" stroke-linejoin="round"/>`);
}

const handG = g(svg, { transform: `translate(0,${HAND_HIDDEN})` });
handG.style.pointerEvents = 'none';
{
  const skin = '#ffc795';
  const o = `stroke="${INK}" stroke-width="3" stroke-linejoin="round"`;
  const fingers = [
    [290, 510, -16],
    [336, 498, -5],
    [384, 498, 5],
    [430, 510, 16],
  ]
    .map(([x, y, r]) => `<rect x="-18" y="-46" width="36" height="66" rx="18" fill="${skin}" ${o} transform="translate(${x},${y}) rotate(${r})"/>`)
    .join('');
  g(
    handG,
    {},
    `${fingers}
    <ellipse cx="236" cy="566" rx="18" ry="40" fill="${skin}" ${o} transform="rotate(-48 236 566)"/>
    <ellipse cx="362" cy="556" rx="130" ry="60" fill="${skin}" ${o}/>
    <path d="M280,520 Q362,540 444,520 M300,590 Q362,570 424,590" fill="none" stroke="#e8a06a" stroke-width="3" stroke-linecap="round"/>`,
  );
}
const handCoins = g(handG);
function buildHandCoins(): void {
  handCoins.innerHTML = '';
  const coins = LEVELS[save.current].coins;
  let pos: [number, number][];
  let scale = 1;
  if (coins.length <= 3) pos = [[296, 552], [362, 552], [428, 552]];
  else {
    scale = 0.82;
    pos =
      coins.length === 5
        ? [[300, 528], [362, 528], [424, 528], [331, 578], [393, 578]]
        : [[300, 528], [362, 528], [424, 528], [300, 578], [362, 578], [424, 578]];
  }
  coins.forEach((v, i) => {
    const [x, y] = pos[i];
    const c = g(handCoins, { class: 'btn', transform: `translate(${x},${y})` }, `<g class="hov" filter="url(#fShadow)">${coinSVG(v, scale)}</g>`);
    c.addEventListener('click', (ev) => {
      ev.stopPropagation();
      insertCoin(v, x, y, scale);
    });
  });
}
let handAnim = 0;
function showHand(): void {
  if (handVisible) return;
  handVisible = true;
  const my = ++handAnim;
  hint.style.display = 'none';
  slotGlow.setAttribute('opacity', '1');
  slotArrows.setAttribute('opacity', '1');
  handG.style.pointerEvents = '';
  void tween(
    420,
    (t) => {
      if (my === handAnim) handG.setAttribute('transform', `translate(0,${lerp(HAND_HIDDEN, 0, t)})`);
    },
    ease.outBack,
  );
}
function hideHand(): void {
  handG.style.pointerEvents = 'none'; // inmediato: no se pueden tocar más monedas
  slotGlow.setAttribute('opacity', '0');
  slotArrows.setAttribute('opacity', '0');
  if (!handVisible) return;
  handVisible = false;
  const my = ++handAnim;
  const from = Number((handG.getAttribute('transform') || '').match(/,([\d.-]+)\)/)?.[1] ?? 0);
  void tween(
    200,
    (t) => {
      if (my === handAnim) handG.setAttribute('transform', `translate(0,${lerp(from, HAND_HIDDEN, t)})`);
    },
    ease.in,
  ).then(() => {
    if (my === handAnim) hint.style.display = '';
  });
}

// ═════════════════════════ filas de prendas (derecha) ═════════════════════════
interface RowUI {
  root: SVGGElement;
  bg: SVGRectElement;
  outline: SVGRectElement;
  price: SVGTextElement;
  preview: SVGGElement;
  previewInner: SVGGElement;
  dots: SVGGElement;
  stamp: SVGGElement;
  arrow: SVGGElement;
  y0: number;
  fit: { tx: number; ty: number; s: number };
}
const rows = {} as Record<Category, RowUI>;
CATEGORIES.forEach((cat, i) => {
  const y0 = 80 + i * 130;
  const root = g(svg, { transform: `translate(530,${y0})`, class: 'btn' });
  const bg = el('rect', { x: 0, y: 0, width: 264, height: 124, rx: 14, fill: 'url(#gRow)', stroke: INK, 'stroke-width': 3, filter: 'url(#fShadow)' }, root);
  txt(root, 10, 14, CATEGORY_LABEL[cat], 14, '#5b2a86', { anchor: 'start' });
  // cartel de precio
  g(root, {}, `<path d="M6,52 L18,40 L68,40 Q72,40 72,44 L72,92 Q72,96 68,96 L18,96 L6,84 Z" fill="#fff" stroke="${INK}" stroke-width="3" stroke-linejoin="round"/><circle cx="15" cy="68" r="3.5" fill="none" stroke="${INK}" stroke-width="2"/>`);
  const price = txt(root, 44, 69, '$0', 21, '#1b7f3b');
  // ventana
  el('rect', { x: 78, y: 26, width: 130, height: 92, rx: 10, fill: 'url(#gWin)', stroke: INK, 'stroke-width': 3 }, root);
  el('clipPath', { id: `cw${i}` }, defs).innerHTML = `<rect x="${530 + 80}" y="${y0 + 28}" width="126" height="88" rx="8"/>`;
  const clipWrap = g(svg, { 'clip-path': `url(#cw${i})`, 'pointer-events': 'none' });
  const preview = g(clipWrap);
  const previewInner = g(preview);
  const dots = g(root);
  const stamp = g(root, { display: 'none' });
  stamp.innerHTML = `<g transform="translate(143,72) rotate(-14)"><rect x="-58" y="-15" width="116" height="30" rx="6" fill="#fff" fill-opacity=".85" stroke="#1b9e3e" stroke-width="4"/></g>`;
  txt(g(stamp, { transform: 'translate(143,72) rotate(-14)' }), 0, 1, 'COMPRADO', 17, '#1b9e3e');
  // flecha
  const arrow = g(root, { class: 'btn' });
  const outline = el('rect', { x: -3, y: -3, width: 270, height: 130, rx: 16, fill: 'none', stroke: '#ff2d8a', 'stroke-width': 6, class: 'glow', display: 'none' }, root);
  root.addEventListener('click', () => onRowClick(cat));
  arrow.addEventListener('click', (ev) => {
    ev.stopPropagation();
    onArrow(cat);
  });
  rows[cat] = { root, bg, outline, price, preview, previewInner, dots, stamp, arrow, y0, fit: { tx: 0, ty: 0, s: 1 } };
});
// La ventana de preview se dibuja después de las filas, así que hay que subir las filas detrás: reordenar
CATEGORIES.forEach((cat) => {
  const r = rows[cat];
  const wrap = r.preview.parentNode as SVGGElement;
  svg.insertBefore(r.root, wrap); // fila debajo de su preview
  // el sello COMPRADO va por encima del dibujo de la prenda
  const holder = el('g', { transform: `translate(530,${r.y0})`, 'pointer-events': 'none' });
  svg.insertBefore(holder, wrap.nextSibling);
  holder.appendChild(r.stamp);
});

function renderArrow(cat: Category): void {
  const r = rows[cat];
  const off = round.bought[cat];
  r.arrow.innerHTML = `<rect class="hov" x="214" y="30" width="44" height="84" rx="12" fill="${off ? '#b9b0cc' : '#ff7b00'}" stroke="${INK}" stroke-width="3"/>
    <polygon points="226,48 248,72 226,96" fill="#fff" stroke="${INK}" stroke-width="3" stroke-linejoin="round"/>`;
  r.arrow.setAttribute('class', off ? 'disabled' : 'btn');
}
function renderRowPreview(cat: Category, animate = false): void {
  const r = rows[cat];
  const p = PIECES[cat][pieceOf(cat)];
  r.previewInner.innerHTML = p.svg(uid());
  const bb = r.previewInner.getBBox();
  const W = 126,
    H = 88,
    pad = 8;
  const s = Math.min((W - pad * 2) / Math.max(bb.width, 1), (H - pad * 2) / Math.max(bb.height, 1), 1.9);
  const wx = 530 + 80,
    wy = r.y0 + 28;
  const tx = wx + W / 2 - (bb.x + bb.width / 2) * s;
  const ty = wy + H / 2 - (bb.y + bb.height / 2) * s;
  r.fit = { tx, ty, s };
  if (animate) {
    void tween(
      260,
      (t) => {
        const k = lerp(0.3, 1, t);
        const cx = wx + W / 2,
          cy = wy + H / 2;
        r.preview.setAttribute('transform', `translate(${cx + (tx - cx) * k},${cy + (ty - cy) * k}) scale(${s * k})`);
      },
      ease.outBack,
    );
  } else r.preview.setAttribute('transform', `translate(${tx},${ty}) scale(${s})`);
  setTxt(r.price, `$${priceOf(cat)}`);
  r.price.setAttribute('font-size', priceOf(cat) >= 10 ? '21' : '24');
  r.dots.innerHTML = [0, 1, 2, 3]
    .map((i) => `<circle cx="${125 + i * 12}" cy="111" r="3.6" fill="${i === round.shown[cat] ? '#ffe14d' : '#fff'}" fill-opacity="${i === round.shown[cat] ? 1 : 0.4}"/>`)
    .join('');
}
function renderRowState(cat: Category): void {
  const r = rows[cat];
  const isSel = selected === cat;
  const done = round.bought[cat];
  r.bg.setAttribute('fill', done ? 'url(#gRowDone)' : isSel ? 'url(#gRowSel)' : 'url(#gRow)');
  r.outline.setAttribute('display', isSel ? '' : 'none');
  r.stamp.setAttribute('display', done ? '' : 'none');
  r.root.setAttribute('class', done ? '' : 'btn');
  renderArrow(cat);
}
const renderAllRows = () =>
  CATEGORIES.forEach((c) => {
    renderRowPreview(c);
    renderRowState(c);
  });

// capa de efectos y overlays (siempre arriba)
const fx = g(svg, { 'pointer-events': 'none' });

// ═════════════════════════ lógica ═════════════════════════
function newRound(): void {
  const lv = LEVELS[save.current];
  const mk = <T,>(f: (c: Category) => T) => Object.fromEntries(CATEGORIES.map((c) => [c, f(c)])) as Record<Category, T>;
  round = {
    options: mk(() => sample(4, 20)),
    prices: mk(() => {
      const ps: number[] = [];
      for (let i = 0; i < 4; i++) {
        let p = lv.price();
        for (let k = 0; k < 8 && ps.includes(p); k++) p = lv.price();
        ps.push(p);
      }
      return ps;
    }),
    shown: mk(() => 0),
    bought: mk(() => false),
  };
  const ls = save.levels[save.current];
  if (ls.progress >= 4) {
    ls.progress = 0;
    persist();
  }
  CATEGORIES.forEach((c) => (bustLayers[c].innerHTML = ''));
  selected = null;
  inserted = 0;
  displayed = 0;
  overpaid = false;
  gen++;
  setDevolverAlert(false);
  void clearStack(false);
  hideHand();
  updateDisplay();
  updatePriceLabel();
  renderAllRows();
  renderMedals();
  setHint('TOCÁ UNA PRENDA', 'PARA COMPRARLA', 'right');
}

function remindDevolver(): void {
  sfx.error();
  setDevolverAlert(true);
  void speak(['recordar_devolver']);
}

function sayPrice(c: Category): void {
  void speak(['cuesta', `pesos_${priceOf(c)}`]);
}

function returnCoins(withSound: boolean): void {
  gen++;
  inserted = 0;
  displayed = 0;
  void clearStack(true);
  if (withSound) sfx.giveBack();
  updateDisplay();
}

function onRowClick(cat: Category): void {
  unlockAudio();
  if (busy) return;
  if (overpaid) return remindDevolver();
  if (round.bought[cat]) {
    sfx.locked();
    void speak(['ya_comprada']);
    return;
  }
  if (selected === cat) {
    sayPrice(cat);
    return;
  }
  if (inserted > 0) returnCoins(true);
  selected = cat;
  sfx.click();
  CATEGORIES.forEach(renderRowState);
  updatePriceLabel();
  showHand();
  void speak(['cuesta', `pesos_${priceOf(cat)}`, ...(firstSelection ? ['pagar_justo'] : [])]);
  firstSelection = false;
}
let firstSelection = true;

function onArrow(cat: Category): void {
  unlockAudio();
  if (busy) return;
  if (overpaid) return remindDevolver();
  if (round.bought[cat]) {
    sfx.locked();
    return;
  }
  round.shown[cat] = (round.shown[cat] + 1) % 4;
  sfx.arrow();
  renderRowPreview(cat, true);
  if (selected === cat) {
    if (inserted > 0) returnCoins(true);
    updatePriceLabel();
    sayPrice(cat);
  }
}

function insertCoin(v: number, x: number, y: number, scale: number): void {
  unlockAudio();
  if (busy || overpaid || !selected || !handVisible) return;
  const cat = selected;
  const price = priceOf(cat);
  inserted += v;
  const exact = inserted === price;
  const over = inserted > price;
  if (exact || over) hideHand(); // la mano se retira en el acto
  if (exact) busy = true;
  if (over) overpaid = true;
  const my = gen;
  void flyCoin(v, x, y, scale).then(() => {
    if (my !== gen) return;
    displayed += v;
    sfx.coin();
    addCoinToStack(v);
    updateDisplay();
    if (exact) void onExact(cat);
    else if (over && displayed === inserted) onOver();
  });
}

async function flyCoin(v: number, x: number, y: number, scale: number): Promise<void> {
  const c = g(fx, {}, coinSVG(v, scale));
  await tween(
    520,
    (t) => {
      const px = lerp(x, SLOT.x, t);
      const py = lerp(y, SLOT.y, t) - Math.sin(Math.PI * t) * 140;
      const s = lerp(1, 0.55, t);
      c.setAttribute('transform', `translate(${px},${py}) scale(${s})`);
    },
    ease.inOut,
  );
  await tween(110, (t) => c.setAttribute('transform', `translate(${SLOT.x},${SLOT.y + t * 6}) scale(0.55,${0.55 * (1 - t)})`), ease.in);
  c.remove();
}

function onOver(): void {
  sfx.error();
  setDevolverAlert(true);
  updateDisplay();
  setHint('¡TE PASASTE!', 'TOCÁ DEVOLVER', 'left');
  void speak([pick(['se_paso_1', 'se_paso_2'])]);
}

async function onExact(cat: Category): Promise<void> {
  sfx.cash();
  const last = CATEGORIES.filter((c) => !round.bought[c]).length === 1;
  void speak([pick(['festejo_1', 'festejo_2', 'festejo_3', 'festejo_4']), ...(last ? [] : ['elegir_otra'])]);
  setTxt(priceLabel, '¡JUSTO!');
  setHint('¡PRECIO', 'JUSTO!', null);
  displayText.setAttribute('fill', '#ffe14d');
  await flyPiece(cat);
  round.bought[cat] = true;
  selected = null;
  CATEGORIES.forEach(renderRowState);
  await wait(500);
  inserted = 0;
  displayed = 0;
  await clearStack(true);
  updateDisplay();
  updatePriceLabel();
  if (CATEGORIES.every((c) => round.bought[c])) {
    await packageSequence();
  } else {
    busy = false;
    setHint('¡MUY BIEN!', 'ELEGÍ OTRA PRENDA', 'right');
  }
}

async function flyPiece(cat: Category): Promise<void> {
  const r = rows[cat];
  const html = PIECES[cat][pieceOf(cat)].svg(uid());
  const p = g(fx, {}, html);
  sfx.whoosh();
  await tween(
    700,
    (t) => {
      const s = lerp(r.fit.s, BUST.s, t);
      const x = lerp(r.fit.tx, BUST.x, t);
      const y = lerp(r.fit.ty, BUST.y, t) - Math.sin(Math.PI * t) * 70;
      p.setAttribute('transform', `translate(${x},${y}) scale(${s})`);
    },
    ease.inOut,
  );
  p.remove();
  bustLayers[cat].innerHTML = PIECES[cat][pieceOf(cat)].svg(uid());
  sparkle(362, 280, 10);
}

function sparkle(cx: number, cy: number, n: number): void {
  for (let i = 0; i < n; i++) {
    const a = (i / n) * Math.PI * 2 + Math.random();
    const d = 80 + Math.random() * 60;
    const s = g(fx, {}, `<polygon points="${starPts(0, 0, 9)}" fill="${pick(['#ffe14d', '#ff8fc7', '#7ad7f0', '#fff'])}" stroke="${INK}" stroke-width="1.5"/>`);
    void tween(
      650,
      (t) => {
        s.setAttribute('transform', `translate(${cx + Math.cos(a) * d * t},${cy + Math.sin(a) * d * t}) scale(${1 - t * 0.8}) rotate(${t * 180})`);
        s.setAttribute('opacity', String(1 - t));
      },
      ease.out,
    ).then(() => s.remove());
  }
}

function confetti(n = 90, ms = 2800): void {
  const cols = ['#ff595e', '#ffca3a', '#8ac926', '#1982c4', '#6a4c93', '#ff8fc7', '#fff'];
  const parts = Array.from({ length: n }, () => ({
    x: Math.random() * 800,
    y: -20 - Math.random() * 200,
    vx: (Math.random() - 0.5) * 120,
    vy: 260 + Math.random() * 260,
    r: Math.random() * 360,
    vr: (Math.random() - 0.5) * 720,
    e: el('rect', { width: 9, height: 14, rx: 2, fill: pick(cols) }, fx),
  }));
  void tween(
    ms,
    (t) => {
      const sec = (t * ms) / 1000;
      parts.forEach((p) =>
        p.e.setAttribute('transform', `translate(${p.x + p.vx * sec + Math.sin(sec * 4 + p.r) * 12},${p.y + p.vy * sec}) rotate(${p.r + p.vr * sec})`),
      );
    },
    ease.linear,
  ).then(() => parts.forEach((p) => p.e.remove()));
}

async function packageSequence(): Promise<void> {
  busy = true;
  setHint('¡DISFRAZ', 'TERMINADO!', null);
  await wait(400);
  void speak([pick(['paquete_1', 'paquete_2'])]);
  sfx.wrap();
  // origen de la caja: centro inferior (362, 432)
  const box = g(fx, { transform: 'translate(362,432)' });
  const walls = g(box, { transform: 'scale(1,0)' });
  walls.innerHTML = `<rect x="-108" y="-250" width="216" height="250" rx="8" fill="#ff5fa2" stroke="${INK}" stroke-width="4"/>
    ${[[-70, -200], [-30, -150], [60, -210], [80, -90], [-80, -60], [30, -40], [-20, -230], [70, -150]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="9" fill="#fff" opacity=".85"/>`).join('')}`;
  const lid = g(box, { transform: 'translate(0,-260)', opacity: 0 });
  lid.innerHTML = `<rect x="-120" y="-276" width="240" height="40" rx="8" fill="#ff8fc7" stroke="${INK}" stroke-width="4"/>`;
  const ribbon = g(box, { opacity: 0 });
  ribbon.innerHTML = `<rect x="-16" y="-276" width="32" height="276" fill="#ffe14d" stroke="${INK}" stroke-width="3"/>
    <rect x="-108" y="-140" width="216" height="28" fill="#ffe14d" stroke="${INK}" stroke-width="3"/>
    <path d="M0,-276 Q-70,-340 -70,-290 Q-64,-262 0,-276 Z" fill="#ffd23f" stroke="${INK}" stroke-width="4"/>
    <path d="M0,-276 Q70,-340 70,-290 Q64,-262 0,-276 Z" fill="#ffd23f" stroke="${INK}" stroke-width="4"/>
    <path d="M-6,-272 L-30,-224 L-14,-230 L-8,-214 Z M6,-272 L30,-224 L14,-230 L8,-214 Z" fill="#ffd23f" stroke="${INK}" stroke-width="3"/>
    <circle cx="0" cy="-276" r="14" fill="#ffc928" stroke="${INK}" stroke-width="4"/>`;
  await tween(550, (t) => walls.setAttribute('transform', `scale(1,${t})`), ease.outBack);
  lid.setAttribute('opacity', '1');
  await tween(300, (t) => lid.setAttribute('transform', `translate(0,${lerp(-260, 0, t)})`), ease.in);
  sfx.pop();
  CATEGORIES.forEach((c) => (bustLayers[c].innerHTML = ''));
  ribbon.setAttribute('opacity', '1');
  await tween(380, (t) => ribbon.setAttribute('transform', `translate(0,-138) scale(${t}) translate(0,138)`), ease.outBack);
  sparkle(362, 300, 12);
  await wait(650);
  sfx.whoosh();
  // vuela hacia el botón LIBRO
  const s1 = 0.16;
  const tx = BOOK_BTN.x,
    ty = BOOK_BTN.y + 138 * s1;
  await tween(
    850,
    (t) => {
      const s = lerp(1, s1, t);
      const x = lerp(362, tx, t);
      const y = lerp(432, ty, t) - Math.sin(Math.PI * t) * 120;
      box.setAttribute('transform', `translate(${x},${y}) scale(${s}) rotate(${Math.sin(t * Math.PI) * -20})`);
    },
    ease.inOut,
  );
  box.remove();
  sfx.pop();
  void tween(
    400,
    (t) => {
      const k = 1 + Math.sin(t * Math.PI) * 0.25;
      bookBtnOuter.setAttribute('transform', `translate(${BOOK_BTN.x},${BOOK_BTN.y}) scale(${k}) translate(${-BOOK_BTN.x},${-BOOK_BTN.y})`);
    },
    ease.linear,
  );
  // guardar en el libro
  const lsv = save.levels[save.current];
  const parts = CATEGORIES.map((c) => pieceOf(c));
  const prices = CATEGORIES.map((c) => priceOf(c));
  lsv.slots[lsv.progress] = { parts, prices, total: prices.reduce((a, b) => a + b, 0) };
  lsv.progress++;
  persist();
  renderMedals(lsv.progress - 1);
  await wait(900);
  if (lsv.progress >= 4) await levelWon();
  else {
    newRound();
    busy = false;
  }
}

async function levelWon(): Promise<void> {
  const L = save.current;
  const firstTime = !save.levels[L].won;
  save.levels[L].won = true;
  sfx.fanfare();
  confetti();
  if (L < 3) {
    if (save.unlocked < L + 2) save.unlocked = L + 2;
    persist();
    renderLevels();
    setHint(`¡GANASTE EL`, `NIVEL ${L + 1}!`, null);
    await speak([firstTime ? `desbloqueo_nivel_${L + 2}` : 'festejo_3']);
    await wait(500);
    busy = false;
    switchLevel(L + 1, !firstTime); // la felicitación ya anunció el nivel nuevo
  } else {
    save.finished = true;
    persist();
    renderLevels();
    setHint('¡COMPLETASTE', 'LOS 4 NIVELES!', null);
    confetti(140, 3600);
    await wait(700);
    sfx.fanfare();
    void speak(['final']);
    await wait(1200);
    openBook(3, false);
    newRound();
    busy = false;
  }
}

function switchLevel(i: number, announce = true): void {
  save.current = i;
  persist();
  renderLevels();
  buildHandCoins();
  const replay = save.levels[i].won;
  newRound();
  if (announce) void speak([replay ? 'nivel_repetido' : `inicio_nivel_${i + 1}`]);
}

function onLevel(i: number): void {
  unlockAudio();
  if (i + 1 > save.unlocked) {
    sfx.locked();
    const b = levelBtns[i];
    void tween(
      400,
      (t) => b.setAttribute('transform', `translate(${170 + i * 94 + Math.sin(t * Math.PI * 6) * 5 * (1 - t)},8)`),
      ease.linear,
    );
    void speak(['nivel_bloqueado']);
    return;
  }
  if (busy) return;
  if (overpaid) return remindDevolver();
  if (i === save.current) return;
  sfx.click();
  switchLevel(i);
}

function onDevolver(): void {
  unlockAudio();
  void tween(
    220,
    (t) => {
      const k = 1 - Math.sin(t * Math.PI) * 0.07;
      devBtn.setAttribute('transform', `translate(100,542) scale(${k}) translate(-100,-542)`);
    },
    ease.linear,
  );
  if (busy) return;
  if (inserted === 0 && !overpaid) {
    sfx.click();
    if (!selected) void speak(['elegir_pieza']);
    return;
  }
  const wasOver = overpaid;
  overpaid = false;
  setDevolverAlert(false);
  returnCoins(true);
  if (selected) showHand();
  if (wasOver) void speak(['devolver_ok']);
}

// ═════════════════════════ libro ═════════════════════════
const bookG = g(svg, { display: 'none' });
let bookPage = 0;
function costumeSVG(c: Costume | null): string {
  if (!c) return bustSVG(true);
  // orden de capas: busto, cuerpo, cabeza, ojos, nariz/boca
  const idx = (cat: Category) => c.parts[CATEGORIES.indexOf(cat)];
  return (
    bustSVG() +
    (['body', 'head', 'eyes', 'nose'] as Category[]).map((cat) => PIECES[cat][idx(cat)]?.svg(uid()) ?? '').join('')
  );
}
function renderBook(): void {
  bookG.innerHTML = '';
  const dim = el('rect', { x: 0, y: 0, width: 800, height: 600, fill: '#0a0519', opacity: 0.78 }, bookG);
  dim.addEventListener('click', closeBook);
  const book = g(bookG);
  el('rect', { x: 50, y: 20, width: 700, height: 560, rx: 24, fill: '#8b4a1f', stroke: INK, 'stroke-width': 4, filter: 'url(#fShadow)' }, book);
  el('rect', { x: 66, y: 34, width: 668, height: 532, rx: 16, fill: '#fff8e6', stroke: INK, 'stroke-width': 2 }, book);
  for (let x = 110; x <= 690; x += 58) g(book, {}, `<rect x="${x - 5}" y="24" width="10" height="22" rx="5" fill="#c0c6cf" stroke="${INK}" stroke-width="2"/>`);
  txt(book, 400, 72, 'LIBRO DE DISFRACES LOCOS', 28, '#5b2a86', { stroke: '#fff', sw: 4 });
  txt(book, 400, 106, `PÁGINA ${bookPage + 1} - NIVEL ${bookPage + 1}`, 18, '#e63946');
  const lv = save.levels[bookPage];
  for (let i = 0; i < 4; i++) {
    const sx = 84 + i * 160;
    const slot = g(book, { transform: `translate(${sx},128)` });
    const c = lv.slots[i];
    el('rect', { x: 0, y: 0, width: 150, height: 392, rx: 14, fill: c ? '#ffe9b8' : '#efe9f7', stroke: c ? '#d4a017' : '#b9b0cc', 'stroke-width': 3 }, slot);
    txt(slot, 75, 20, `DISFRAZ ${i + 1}`, 14, c ? '#5b2a86' : '#9a90b3');
    const s = 0.64;
    g(slot, { transform: `translate(${75 - 100 * s},${44 + 56 * s}) scale(${s})` }, costumeSVG(c));
    if (c) {
      const pr = c.prices.map((p) => `$${p}`);
      txt(slot, 75, 254, `${pr[0]} + ${pr[1]} +`, 15, '#3d3d3d');
      txt(slot, 75, 276, `${pr[2]} + ${pr[3]}`, 15, '#3d3d3d');
      el('rect', { x: 14, y: 298, width: 122, height: 80, rx: 12, fill: '#fff', stroke: '#1b9e3e', 'stroke-width': 3 }, slot);
      txt(slot, 75, 318, 'TOTAL', 15, '#1b9e3e');
      txt(slot, 75, 352, `$${c.total}`, 32, '#1b7f3b');
    } else {
      txt(slot, 75, 150, '?', 64, '#9a90b3', { stroke: '#fff', sw: 5 });
      txt(slot, 75, 300, 'VACÍO', 16, '#9a90b3');
    }
  }
  // puntos de página
  for (let i = 0; i < 4; i++) el('circle', { cx: 370 + i * 20, cy: 546, r: 6, fill: i === bookPage ? '#e63946' : '#d8cfe8', stroke: INK, 'stroke-width': 1.5 }, book);
  // flechas
  const arrowBtn = (x: number, dir: -1 | 1) => {
    const enabled = dir < 0 ? bookPage > 0 : bookPage < 3;
    const a = g(bookG, { class: enabled ? 'btn' : 'disabled', opacity: enabled ? 1 : 0.35 });
    el('circle', { cx: x, cy: 310, r: 36, fill: '#ff7b00', stroke: INK, 'stroke-width': 4, class: 'hov', filter: 'url(#fShadow)' }, a);
    el('polygon', { points: dir > 0 ? `${x - 10},${290} ${x + 16},${310} ${x - 10},${330}` : `${x + 10},${290} ${x - 16},${310} ${x + 10},${330}`, fill: '#fff', stroke: INK, 'stroke-width': 3, 'stroke-linejoin': 'round' }, a);
    a.addEventListener('click', () => {
      if (!enabled) return;
      bookPage += dir;
      sfx.arrow();
      renderBook();
    });
  };
  arrowBtn(46, -1);
  arrowBtn(754, 1);
  // cerrar
  const close = g(bookG, { class: 'btn' });
  el('circle', { cx: 738, cy: 34, r: 24, fill: '#e63946', stroke: INK, 'stroke-width': 4, class: 'hov' }, close);
  el('path', { d: 'M728,24 L748,44 M748,24 L728,44', stroke: '#fff', 'stroke-width': 6, 'stroke-linecap': 'round' }, close);
  close.addEventListener('click', closeBook);
}
function openBook(page: number, talk: boolean): void {
  bookPage = page;
  renderBook();
  bookG.setAttribute('display', '');
  sfx.pop();
  if (talk) void speak(['libro']);
  void tween(300, (t) => bookG.setAttribute('opacity', String(t)), ease.out);
}
function closeBook(): void {
  sfx.click();
  bookG.setAttribute('display', 'none');
}

// ═════════════════════════ animación de la cara del anfitrión ═════════════════════════
{
  let nextBlink = performance.now() + 2500;
  const loop = (now: number) => {
    const ry = voiceState.speaking ? 3 + Math.abs(Math.sin(now / 75)) * 7 + Math.random() * 1.5 : 3;
    mouth.setAttribute('ry', ry.toFixed(1));
    if (now > nextBlink) {
      lids.setAttribute('opacity', '1');
      if (now > nextBlink + 130) {
        lids.setAttribute('opacity', '0');
        nextBlink = now + 2000 + Math.random() * 3000;
      }
    }
    const px = selected ? 2.5 : 0;
    pupils.setAttribute('transform', `translate(${px},0)`);
    requestAnimationFrame(loop);
  };
  requestAnimationFrame(loop);
}

// ═════════════════════════ pantalla de inicio ═════════════════════════
function startScreen(): void {
  const s = g(svg);
  el('rect', { x: 0, y: 0, width: 800, height: 600, fill: '#120a24', opacity: 0.88 }, s);
  txt(s, 400, 92, 'FÁBRICA DE', 46, '#ffe14d', { stroke: INK, sw: 10 });
  txt(s, 400, 150, 'DISFRACES LOCOS', 56, '#ff5fa2', { stroke: INK, sw: 10 });
  // un busto de muestra con piezas al azar
  const demo: Costume = { parts: CATEGORIES.map(() => rand(0, 19)), prices: [0, 0, 0, 0], total: 0 };
  el('circle', { cx: 400, cy: 330, r: 130, fill: '#2a3f9e', stroke: '#ffe14d', 'stroke-width': 6 }, s);
  g(s, { transform: `translate(${400 - 100 * 0.78},${200 + 52 * 0.78}) scale(0.78)` }, costumeSVG(demo));
  const play = g(s, { class: 'btn' });
  const inner = g(play, { class: 'pulse' });
  el('rect', { x: 270, y: 482, width: 260, height: 84, rx: 26, fill: '#2bb673', stroke: INK, 'stroke-width': 5, class: 'hov', filter: 'url(#fShadow)' }, inner);
  txt(inner, 400, 524, '¡A JUGAR!', 38, '#fff', { stroke: INK, sw: 6 });
  play.addEventListener('click', () => {
    unlockAudio();
    sfx.fanfare();
    s.remove();
    if (!save.welcomed) {
      save.welcomed = true;
      persist();
      void speak(['bienvenida', 'instrucciones']);
    } else {
      void speak([`inicio_nivel_${save.current + 1}`]);
    }
  });
}

// ═════════════════════════ arranque ═════════════════════════
preloadVoices([
  'bienvenida', 'instrucciones', 'cuesta', 'se_paso_1', 'se_paso_2', 'recordar_devolver', 'devolver_ok',
  'festejo_1', 'festejo_2', 'festejo_3', 'festejo_4', 'paquete_1', 'paquete_2', 'libro', 'ya_comprada',
]);
renderLevels();
buildHandCoins();
newRound();
startScreen();
