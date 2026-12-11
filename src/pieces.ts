// Banco de 80 piezas originales (20 por categoría).
// Todas usan el sistema de coordenadas del busto: 200 × 240.
// Cabeza: elipse centrada en (100,85), rx 42, ry 52 → arriba y=33, mentón y=137.
// Ojos en (83,78) y (117,78). Nariz ~ (100,98). Boca ~ (100,116). Torso desde y=158.

export type Category = 'head' | 'eyes' | 'nose' | 'body';
export const CATEGORIES: Category[] = ['head', 'eyes', 'nose', 'body'];
export const CATEGORY_LABEL: Record<Category, string> = {
  head: '1. CABEZA',
  eyes: '2. OJOS',
  nose: '3. NARIZ / BOCA',
  body: '4. CUERPO',
};

export interface Piece {
  name: string;
  /** u = identificador único para clipPaths dentro de esta instancia */
  svg: (u: string) => string;
}

const INK = '#2b1d3a';
const O = `stroke="${INK}" stroke-width="2.5" stroke-linejoin="round" stroke-linecap="round"`;
const O2 = `stroke="${INK}" stroke-width="2" stroke-linejoin="round" stroke-linecap="round"`;
export const TORSO = 'M20,240 C20,186 52,162 100,160 C148,162 180,186 180,240 Z';

const mirror = (s: string) => `<g transform="translate(200,0) scale(-1,1)">${s}</g>`;
const both = (s: string) => s + mirror(s);
const pupil = (x: number, y: number, r = 5) =>
  `<circle cx="${x}" cy="${y}" r="${r}" fill="${INK}"/><circle cx="${x - r * 0.35}" cy="${y - r * 0.35}" r="${r * 0.35}" fill="#fff"/>`;
const eyeWhite = (x: number, y: number, r = 9) =>
  `<circle cx="${x}" cy="${y}" r="${r}" fill="#fff" ${O2}/>` + pupil(x, y + 1, r * 0.5);
const headband = (c: string) => `<path d="M58,58 Q60,22 100,20 Q140,22 142,58" fill="none" stroke="${INK}" stroke-width="11" stroke-linecap="round"/><path d="M58,58 Q60,22 100,20 Q140,22 142,58" fill="none" stroke="${c}" stroke-width="6.5" stroke-linecap="round"/>`;
const smallNose = `<path d="M96,96 Q100,102 104,96" fill="none" ${O2}/>`;

function star(cx: number, cy: number, ro: number, ri: number, n = 5, rot = -90): string {
  const pts: string[] = [];
  for (let i = 0; i < n * 2; i++) {
    const r = i % 2 ? ri : ro;
    const a = ((rot + (i * 180) / n) * Math.PI) / 180;
    pts.push(`${(cx + r * Math.cos(a)).toFixed(1)},${(cy + r * Math.sin(a)).toFixed(1)}`);
  }
  return pts.join(' ');
}
const starShape = (cx: number, cy: number, ro: number, fill: string, extra = O2) =>
  `<polygon points="${star(cx, cy, ro, ro * 0.45)}" fill="${fill}" ${extra}/>`;

function heart(cx: number, cy: number, s: number): string {
  return `M${cx},${cy + s * 0.9} C${cx - s * 1.4},${cy + s * 0.1} ${cx - s * 1.1},${cy - s * 1.1} ${cx},${cy - s * 0.4} C${cx + s * 1.1},${cy - s * 1.1} ${cx + s * 1.4},${cy + s * 0.1} ${cx},${cy + s * 0.9} Z`;
}

function flower(cx: number, cy: number, r: number, petal: string, center: string): string {
  let s = '';
  for (let i = 0; i < 5; i++) {
    const a = (i * 72 * Math.PI) / 180;
    s += `<circle cx="${(cx + Math.cos(a) * r).toFixed(1)}" cy="${(cy + Math.sin(a) * r).toFixed(1)}" r="${r * 0.75}" fill="${petal}" ${O2}/>`;
  }
  return s + `<circle cx="${cx}" cy="${cy}" r="${r * 0.6}" fill="${center}" ${O2}/>`;
}

function spiral(cx: number, cy: number, turns: number, rmax: number): string {
  let d = `M${cx},${cy}`;
  const steps = turns * 24;
  for (let i = 1; i <= steps; i++) {
    const t = i / steps;
    const a = t * turns * Math.PI * 2;
    const r = t * rmax;
    d += ` L${(cx + Math.cos(a) * r).toFixed(1)},${(cy + Math.sin(a) * r).toFixed(1)}`;
  }
  return d;
}

const clip = (u: string, d = TORSO) => `<clipPath id="k${u}"><path d="${d}"/></clipPath>`;
const torso = (fill: string) => `<path d="${TORSO}" fill="${fill}" ${O}/>`;
const torsoLine = `<path d="${TORSO}" fill="none" ${O}/>`;

// ───────────────────────────── CABEZA ─────────────────────────────
const HEAD: Piece[] = [
  {
    name: 'GALERA CON FLOR',
    svg: () => `
      <path d="M70,42 L74,-14 Q100,-22 126,-14 L130,42 Z" fill="#7b3fb0" ${O}/>
      <path d="M72,22 L128,22 L129,34 L71,34 Z" fill="#ffcf33" ${O2}/>
      <ellipse cx="100" cy="42" rx="58" ry="10" fill="#5b2a86" ${O}/>
      ${flower(122, 20, 7, '#ff6fb5', '#ffe14d')}
      <path d="M80,-10 L84,14" stroke="#fff" stroke-opacity=".5" stroke-width="4" stroke-linecap="round"/>`,
  },
  {
    name: 'CORONA CON JOYAS',
    svg: () => `
      <path d="M62,50 L56,6 L78,28 L90,-4 L100,22 L110,-4 L122,28 L144,6 L138,50 Z" fill="#ffc928" ${O}/>
      <rect x="60" y="38" width="80" height="14" rx="4" fill="#f2a900" ${O2}/>
      <circle cx="80" cy="45" r="5" fill="#e63946" ${O2}/><circle cx="100" cy="45" r="6" fill="#3a86ff" ${O2}/><circle cx="120" cy="45" r="5" fill="#2ec4b6" ${O2}/>
      <circle cx="56" cy="6" r="5" fill="#ff6fb5" ${O2}/><circle cx="90" cy="-4" r="5" fill="#ff6fb5" ${O2}/><circle cx="110" cy="-4" r="5" fill="#ff6fb5" ${O2}/><circle cx="144" cy="6" r="5" fill="#ff6fb5" ${O2}/>
      <path d="M70,20 L72,34" stroke="#fff" stroke-width="3" stroke-linecap="round" opacity=".7"/>`,
  },
  {
    name: 'OREJAS DE CONEJO',
    svg: () => both(`
      <ellipse cx="80" cy="-2" rx="13" ry="40" transform="rotate(-12 80 -2)" fill="#fff" ${O}/>
      <ellipse cx="80" cy="0" rx="6" ry="29" transform="rotate(-12 80 0)" fill="#ffb3cf"/>`) + headband('#ff6fb5'),
  },
  {
    name: 'OREJAS DE GATO',
    svg: () => both(`
      <path d="M58,52 L62,0 L94,30 Z" fill="#ff9d3c" ${O}/>
      <path d="M65,42 L67,14 L85,31 Z" fill="#ffc2d6"/>
      <path d="M62,8 L70,16" stroke="${INK}" stroke-width="2"/>`) + headband('#ff9d3c'),
  },
  {
    name: 'ANTENAS DE MARCIANO',
    svg: () => both(`
      <path d="M84,30 Q78,8 66,-12" fill="none" stroke="${INK}" stroke-width="7" stroke-linecap="round"/>
      <path d="M84,30 Q78,8 66,-12" fill="none" stroke="#7bdc3a" stroke-width="3.5" stroke-linecap="round"/>
      <circle cx="64" cy="-16" r="10" fill="#b4ff3a" ${O}/><circle cx="61" cy="-19" r="3" fill="#fff"/>`) + headband('#7bdc3a'),
  },
  {
    name: 'GORRO DE CUMPLEAÑOS',
    svg: () => `
      <path d="M74,42 L100,-28 L126,42 Z" fill="#3fc1f0" ${O}/>
      <circle cx="96" cy="20" r="5" fill="#ffe14d"/><circle cx="110" cy="30" r="4" fill="#ff5fa2"/><circle cx="104" cy="4" r="4" fill="#ff5fa2"/><circle cx="88" cy="34" r="4" fill="#9b5de5"/><circle cx="100" cy="-12" r="3" fill="#ffe14d"/>
      <path d="M74,42 Q100,50 126,42" fill="none" ${O}/>
      <circle cx="92" cy="-30" r="8" fill="#ff5fa2" ${O2}/><circle cx="108" cy="-30" r="8" fill="#ffe14d" ${O2}/><circle cx="100" cy="-38" r="9" fill="#9b5de5" ${O2}/>`,
  },
  {
    name: 'CASCO VIKINGO',
    svg: () => `
      ${both(`<path d="M60,42 Q28,34 32,-6 Q44,20 66,26 Z" fill="#fff4d6" ${O}/><path d="M38,8 Q44,16 52,20" fill="none" stroke="#d9c39a" stroke-width="3"/>`)}
      <path d="M56,60 Q56,8 100,6 Q144,8 144,60 Z" fill="#b8c0cc" ${O}/>
      <path d="M100,6 L100,52" stroke="#8a93a3" stroke-width="5"/>
      <path d="M54,50 Q100,60 146,50 L146,62 Q100,72 54,62 Z" fill="#d9a441" ${O2}/>
      <circle cx="68" cy="58" r="3" fill="${INK}"/><circle cx="84" cy="62" r="3" fill="${INK}"/><circle cx="116" cy="62" r="3" fill="${INK}"/><circle cx="132" cy="58" r="3" fill="${INK}"/>
      <path d="M72,24 Q80,14 92,12" fill="none" stroke="#fff" stroke-width="4" stroke-linecap="round" opacity=".7"/>`,
  },
  {
    name: 'SOMBRERO PIRATA',
    svg: () => `
      <path d="M46,48 Q54,4 100,8 Q146,4 154,48 Q126,34 100,42 Q74,34 46,48 Z" fill="#26232e" ${O}/>
      <path d="M50,44 Q74,32 100,40 Q126,32 150,44" fill="none" stroke="#ffc928" stroke-width="3"/>
      <circle cx="100" cy="22" r="9" fill="#fff" ${O2}/><circle cx="96" cy="21" r="2.2" fill="${INK}"/><circle cx="104" cy="21" r="2.2" fill="${INK}"/>
      <path d="M86,34 L114,28 M86,28 L114,34" stroke="#fff" stroke-width="3.5" stroke-linecap="round"/>`,
  },
  {
    name: 'GORRO DE CHEF',
    svg: () => `
      <circle cx="74" cy="6" r="20" fill="#fff" ${O}/><circle cx="126" cy="6" r="20" fill="#fff" ${O}/><circle cx="100" cy="-6" r="25" fill="#fff" ${O}/>
      <circle cx="88" cy="14" r="16" fill="#fff"/><circle cx="112" cy="14" r="16" fill="#fff"/>
      <path d="M64,22 L136,22 L134,48 Q100,54 66,48 Z" fill="#fff" ${O}/>
      <path d="M80,26 L80,46 M100,26 L100,48 M120,26 L120,46" stroke="#d6dbe3" stroke-width="3"/>`,
  },
  {
    name: 'GORRA CON HÉLICE',
    svg: () => `
      <path d="M58,52 Q58,10 100,8 Q142,10 142,52 Z" fill="#e63946" ${O}/>
      <path d="M86,9 Q82,30 84,52 L100,52 L100,8 Z" fill="#ffe14d"/>
      <path d="M100,8 L100,52 L116,52 Q118,30 114,9 Z" fill="#3a86ff"/>
      <path d="M58,52 Q58,10 100,8 Q142,10 142,52 Z" fill="none" ${O}/>
      <path d="M52,52 Q100,62 148,52 Q100,46 52,52 Z" fill="#1d3557" ${O2}/>
      <rect x="97" y="-10" width="6" height="18" fill="#888" ${O2}/>
      <ellipse cx="80" cy="-12" rx="20" ry="5" fill="#ffe14d" ${O2}/><ellipse cx="120" cy="-12" rx="20" ry="5" fill="#2ec4b6" ${O2}/>
      <circle cx="100" cy="-12" r="5" fill="#e63946" ${O2}/>`,
  },
  {
    name: 'OREJAS DE OSO',
    svg: () => both(`<circle cx="64" cy="32" r="17" fill="#8d5a34" ${O}/><circle cx="64" cy="32" r="8" fill="#e2b48a"/>`) + headband('#8d5a34'),
  },
  {
    name: 'CUERNO DE UNICORNIO',
    svg: () => `
      ${both(`<path d="M66,50 L68,22 L86,40 Z" fill="#fff" ${O2}/>`)}
      <circle cx="62" cy="56" r="11" fill="#c77dff" ${O2}/><circle cx="64" cy="40" r="11" fill="#ff8fc7" ${O2}/><circle cx="74" cy="28" r="11" fill="#7ad7f0" ${O2}/><circle cx="88" cy="22" r="10" fill="#ffe14d" ${O2}/>
      <path d="M90,40 L100,-28 L110,40 Z" fill="#ffd86b" ${O}/>
      <path d="M92,30 L108,24 M94,16 L106,10 M96,2 L104,-4" stroke="#e0a800" stroke-width="3" stroke-linecap="round"/>`,
  },
  {
    name: 'SOMBRERO DE MAGO',
    svg: () => `
      <path d="M62,44 L94,-38 Q104,-52 118,-40 Q110,-36 106,-28 L138,44 Z" fill="#283593" ${O}/>
      ${starShape(98, 6, 9, '#ffe14d')}${starShape(116, 26, 6, '#ffe14d')}${starShape(84, 28, 5, '#fff')}${starShape(104, -18, 5, '#fff')}
      <ellipse cx="100" cy="44" rx="58" ry="10" fill="#1a237e" ${O}/>`,
  },
  {
    name: 'PELUCA ARCOÍRIS',
    svg: () => {
      const cols = ['#ff595e', '#ff924c', '#ffca3a', '#8ac926', '#1982c4', '#6a4c93'];
      let s = '';
      let i = 0;
      for (let a = 175; a <= 365; a += 15) {
        const r = (a * Math.PI) / 180;
        s += `<circle cx="${(100 + Math.cos(r) * 50).toFixed(1)}" cy="${(84 + Math.sin(r) * 58).toFixed(1)}" r="16" fill="${cols[i++ % 6]}" ${O2}/>`;
      }
      for (let a = 205; a <= 335; a += 26) {
        const r = (a * Math.PI) / 180;
        s += `<circle cx="${(100 + Math.cos(r) * 38).toFixed(1)}" cy="${(80 + Math.sin(r) * 44).toFixed(1)}" r="13" fill="${cols[i++ % 6]}" ${O2}/>`;
      }
      return s;
    },
  },
  {
    name: 'CRESTA DE DINOSAURIO',
    svg: () => {
      let s = '';
      for (let a = 196; a <= 344; a += 21) {
        const r = (a * Math.PI) / 180;
        const bx = 100 + Math.cos(r) * 42, by = 85 + Math.sin(r) * 52;
        const tx = 100 + Math.cos(r) * 70, ty = 85 + Math.sin(r) * 82;
        const r1 = ((a - 9) * Math.PI) / 180, r2 = ((a + 9) * Math.PI) / 180;
        const x1 = 100 + Math.cos(r1) * 42, y1 = 85 + Math.sin(r1) * 52;
        const x2 = 100 + Math.cos(r2) * 42, y2 = 85 + Math.sin(r2) * 52;
        s += `<path d="M${x1.toFixed(1)},${y1.toFixed(1)} L${tx.toFixed(1)},${ty.toFixed(1)} L${x2.toFixed(1)},${y2.toFixed(1)} Q${bx.toFixed(1)},${(by + 4).toFixed(1)} ${x1.toFixed(1)},${y1.toFixed(1)} Z" fill="#4cc552" ${O2}/>`;
      }
      return s + `<path d="M58,70 Q60,28 100,26 Q140,28 142,70" fill="none" stroke="#2e8b3a" stroke-width="7" stroke-linecap="round"/>`;
    },
  },
  {
    name: 'SOMBRERO DE VAQUERO',
    svg: () => `
      <path d="M64,44 Q60,2 80,0 Q100,12 120,0 Q140,2 136,44 Z" fill="#c97c36" ${O}/>
      <path d="M64,32 Q100,40 136,32 L136,42 Q100,50 64,42 Z" fill="#5a2e10"/>
      <path d="M26,40 Q38,26 60,40 Q100,52 140,40 Q162,26 174,40 Q156,60 100,58 Q44,60 26,40 Z" fill="#b06a2c" ${O}/>
      ${starShape(100, 20, 8, '#ffd23f')}`,
  },
  {
    name: 'GORRO DE RANA',
    svg: () => `
      <path d="M56,58 Q56,16 100,14 Q144,16 144,58 Q100,48 56,58 Z" fill="#5cc85c" ${O}/>
      ${both(`<circle cx="76" cy="12" r="17" fill="#5cc85c" ${O}/><circle cx="76" cy="12" r="11" fill="#fff" ${O2}/>${pupil(78, 13, 5)}`)}
      <path d="M84,40 Q100,50 116,40" fill="none" ${O}/>
      <circle cx="70" cy="44" r="4" fill="#ff8fab" opacity=".8"/><circle cx="130" cy="44" r="4" fill="#ff8fab" opacity=".8"/>`,
  },
  {
    name: 'MOÑO GIGANTE',
    svg: () => `
      ${both(`<path d="M100,22 Q58,-26 46,16 Q52,56 100,22 Z" fill="#ff5fa2" ${O}/><circle cx="66" cy="8" r="4" fill="#fff"/><circle cx="58" cy="26" r="3.5" fill="#fff"/><circle cx="78" cy="22" r="3" fill="#fff"/>`)}
      <ellipse cx="100" cy="22" rx="11" ry="13" fill="#e0367f" ${O}/>`,
  },
  {
    name: 'SOMBRERO CUPCAKE',
    svg: () => `
      <path d="M70,44 L76,12 L124,12 L130,44 Z" fill="#ffd6a5" ${O}/>
      <path d="M84,12 L82,44 M100,12 L100,44 M116,12 L118,44" stroke="#e8a85f" stroke-width="3"/>
      <path d="M64,14 Q62,-4 80,-2 Q84,-16 100,-14 Q116,-16 120,-2 Q138,-4 136,14 Q100,22 64,14 Z" fill="#ff9ecf" ${O}/>
      <rect x="80" y="2" width="7" height="3" rx="1.5" fill="#3a86ff" transform="rotate(30 83 3)"/><rect x="108" y="-6" width="7" height="3" rx="1.5" fill="#ffe14d"/><rect x="118" y="6" width="7" height="3" rx="1.5" fill="#2ec4b6" transform="rotate(-40 121 7)"/><rect x="92" y="-6" width="7" height="3" rx="1.5" fill="#8ac926" transform="rotate(70 95 -4)"/>
      <path d="M100,-22 Q104,-34 112,-36" fill="none" stroke="#2e8b3a" stroke-width="3" stroke-linecap="round"/>
      <circle cx="100" cy="-20" r="9" fill="#e63946" ${O2}/><circle cx="97" cy="-23" r="2.5" fill="#fff"/>`,
  },
  {
    name: 'GORRO DE ABEJA',
    svg: (u) => `
      <clipPath id="k${u}"><path d="M56,58 Q56,12 100,10 Q144,12 144,58 Z"/></clipPath>
      <path d="M56,58 Q56,12 100,10 Q144,12 144,58 Z" fill="#ffd23f"/>
      <g clip-path="url(#k${u})"><rect x="40" y="18" width="120" height="10" fill="${INK}"/><rect x="40" y="38" width="120" height="10" fill="${INK}"/></g>
      <path d="M56,58 Q56,12 100,10 Q144,12 144,58 Z" fill="none" ${O}/>
      ${both(`<path d="M84,14 Q78,-6 64,-14" fill="none" stroke="${INK}" stroke-width="4" stroke-linecap="round"/><circle cx="62" cy="-16" r="7" fill="${INK}"/>`)}`,
  },
];

// ───────────────────────────── OJOS ─────────────────────────────
const EYES: Piece[] = [
  {
    name: 'ANTEOJOS REDONDOS',
    svg: () => `
      ${pupil(83, 79, 5)}${pupil(117, 79, 5)}
      ${both(`<circle cx="82" cy="78" r="17" fill="#bfefff" fill-opacity=".45" stroke="#e63946" stroke-width="5"/><path d="M73,70 Q76,67 80,66" stroke="#fff" stroke-width="3" fill="none" stroke-linecap="round"/><path d="M65,74 L56,70" stroke="#e63946" stroke-width="5" stroke-linecap="round"/>`)}
      <path d="M98,76 Q100,71 102,76" fill="none" stroke="#e63946" stroke-width="5" stroke-linecap="round"/>`,
  },
  {
    name: 'ANTEOJOS DE CORAZÓN',
    svg: () => `
      ${both(`<path d="${heart(82, 78, 15)}" fill="#ff9ecf" fill-opacity=".6" stroke="#ff2d8a" stroke-width="4.5" stroke-linejoin="round"/>`)}
      ${pupil(83, 78, 4.5)}${pupil(117, 78, 4.5)}
      <path d="M97,74 Q100,70 103,74" fill="none" stroke="#ff2d8a" stroke-width="4" stroke-linecap="round"/>`,
  },
  {
    name: 'ANTIFAZ DE HÉROE',
    svg: () => `
      <path d="M56,72 Q60,60 82,64 Q100,70 118,64 Q140,60 144,72 Q146,94 122,92 Q108,92 100,84 Q92,92 78,92 Q54,94 56,72 Z" fill="#1d1d2b" ${O}/>
      ${both(`<path d="M56,74 L44,66 L46,80 Z" fill="#1d1d2b" ${O2}/><ellipse cx="82" cy="78" rx="10" ry="6.5" fill="#fff"/>`)}
      ${pupil(84, 78, 4)}${pupil(116, 78, 4)}`,
  },
  {
    name: 'OJOS SALTONES CON RESORTE',
    svg: () => both(`
      <path d="M84,78 L76,72 L86,66 L76,60 L86,54 L78,48" fill="none" stroke="#9aa3ad" stroke-width="3.5" stroke-linejoin="round"/>
      <circle cx="84" cy="80" r="5" fill="#9aa3ad" ${O2}/>
      <circle cx="74" cy="36" r="16" fill="#fff" ${O}/>`) + pupil(70, 40, 7) + pupil(132, 32, 7),
  },
  {
    name: 'ANTEOJOS DE ESTRELLA',
    svg: () => `
      ${both(`<polygon points="${star(82, 78, 21, 10)}" fill="#ffe14d" fill-opacity=".55" stroke="#ff8c00" stroke-width="4" stroke-linejoin="round"/>`)}
      ${pupil(83, 79, 4.5)}${pupil(117, 79, 4.5)}
      <path d="M98,76 L102,76" stroke="#ff8c00" stroke-width="4" stroke-linecap="round"/>`,
  },
  {
    name: 'MONÓCULO',
    svg: () => `
      <path d="M72,80 Q83,86 94,80" fill="none" stroke="${INK}" stroke-width="3.5" stroke-linecap="round"/>
      <path d="M70,66 Q82,58 96,66" fill="none" stroke="#5a3311" stroke-width="5" stroke-linecap="round"/>
      <path d="M104,60 Q118,52 132,60" fill="none" stroke="#5a3311" stroke-width="5" stroke-linecap="round"/>
      ${pupil(117, 78, 5.5)}
      <circle cx="117" cy="78" r="15" fill="#e8f8ff" fill-opacity=".4" stroke="#d4a017" stroke-width="4.5"/>
      <path d="M130,86 Q150,104 140,132" fill="none" stroke="#d4a017" stroke-width="2.5" stroke-dasharray="4 3"/>`,
  },
  {
    name: 'ANTIFAZ DE CARNAVAL',
    svg: () => `
      <ellipse cx="146" cy="50" rx="6" ry="24" transform="rotate(30 146 50)" fill="#2ec4b6" ${O2}/>
      <ellipse cx="150" cy="58" rx="6" ry="24" transform="rotate(55 150 58)" fill="#ff5fa2" ${O2}/>
      <ellipse cx="138" cy="46" rx="6" ry="24" transform="rotate(8 138 46)" fill="#ffe14d" ${O2}/>
      <path d="M54,74 Q58,58 82,64 Q100,72 118,64 Q142,58 146,74 Q146,94 122,92 Q106,92 100,84 Q94,92 78,92 Q54,94 54,74 Z" fill="#9b5de5" stroke="#ffc928" stroke-width="3.5" stroke-linejoin="round"/>
      ${both(`<ellipse cx="82" cy="78" rx="10" ry="6.5" fill="#fff"/><circle cx="66" cy="70" r="2.5" fill="#ffe14d"/>`)}
      ${pupil(83, 78, 4)}${pupil(117, 78, 4)}`,
  },
  {
    name: 'PARCHE PIRATA',
    svg: () => `
      ${eyeWhite(83, 79, 10)}
      <path d="M68,64 L96,70" stroke="${INK}" stroke-width="5" stroke-linecap="round"/>
      <path d="M54,58 L146,96" stroke="${INK}" stroke-width="4"/>
      <ellipse cx="117" cy="80" rx="14" ry="12" fill="#1d1d2b" ${O}/>
      ${starShape(117, 80, 5, '#e63946', '')}`,
  },
  {
    name: 'ANTIPARRAS CON SNORKEL',
    svg: () => `
      <path d="M50,78 L60,78 M140,78 L150,78" stroke="${INK}" stroke-width="7" stroke-linecap="round"/>
      <rect x="58" y="63" width="84" height="32" rx="15" fill="#1e88e5" ${O}/>
      <rect x="64" y="68" width="72" height="22" rx="10" fill="#bdefff" ${O2}/>
      ${pupil(84, 79, 5)}${pupil(116, 79, 5)}
      <path d="M70,72 L78,72" stroke="#fff" stroke-width="3" stroke-linecap="round"/>
      <path d="M146,74 L152,26 Q153,18 160,18" fill="none" stroke="${INK}" stroke-width="9" stroke-linecap="round"/>
      <path d="M146,74 L152,26 Q153,18 160,18" fill="none" stroke="#ff8c00" stroke-width="5" stroke-linecap="round"/>`,
  },
  {
    name: 'OJOS DE DIBUJITO',
    svg: () => both(`
      <ellipse cx="83" cy="76" rx="16" ry="21" fill="#fff" ${O}/>
      <circle cx="85" cy="80" r="10" fill="#3a86ff"/><circle cx="85" cy="80" r="5.5" fill="${INK}"/><circle cx="81" cy="76" r="3.5" fill="#fff"/>
      <path d="M70,58 L66,50 M78,55 L76,46 M88,55 L90,46" stroke="${INK}" stroke-width="3" stroke-linecap="round"/>`),
  },
  {
    name: 'ANTEOJOS 3D',
    svg: () => `
      <rect x="54" y="64" width="92" height="30" rx="4" fill="#fff" ${O}/>
      <rect x="60" y="69" width="36" height="20" rx="3" fill="#ff3b3b" fill-opacity=".8" ${O2}/>
      <rect x="104" y="69" width="36" height="20" rx="3" fill="#2196f3" fill-opacity=".8" ${O2}/>
      <circle cx="78" cy="79" r="4" fill="${INK}" opacity=".6"/><circle cx="122" cy="79" r="4" fill="${INK}" opacity=".6"/>`,
  },
  {
    name: 'LENTES DE SOL',
    svg: () => `
      <path d="M50,72 L58,72 M142,72 L150,72" stroke="${INK}" stroke-width="5" stroke-linecap="round"/>
      ${both(`<rect x="58" y="66" width="38" height="24" rx="6" fill="#1d1d2b" ${O}/><path d="M64,84 L76,70 M72,86 L84,72" stroke="#fff" stroke-width="2.5" opacity=".6"/>`)}
      <path d="M96,72 Q100,68 104,72" fill="none" stroke="${INK}" stroke-width="4"/>`,
  },
  {
    name: 'OJO DE CÍCLOPE',
    svg: () => `
      <ellipse cx="100" cy="77" rx="28" ry="22" fill="#fff" ${O}/>
      <circle cx="100" cy="79" r="13" fill="#2ec4b6"/><circle cx="100" cy="79" r="7" fill="${INK}"/><circle cx="95" cy="74" r="4" fill="#fff"/>
      <path d="M72,72 Q100,44 128,72" fill="#9b5de5" ${O}/>
      <path d="M80,56 L76,46 M92,51 L90,40 M108,51 L110,40 M120,56 L124,46" stroke="${INK}" stroke-width="3" stroke-linecap="round"/>`,
  },
  {
    name: 'ANTEOJOS DE FLOR',
    svg: () => `
      ${flower(83, 78, 15, '#ff8fc7', '#fff7c2')}${flower(117, 78, 15, '#ffd23f', '#fff7c2')}
      ${pupil(83, 79, 5)}${pupil(117, 79, 5)}`,
  },
  {
    name: 'OJOS HIPNÓTICOS',
    svg: () => both(`
      <circle cx="83" cy="78" r="16" fill="#fff" ${O}/>
      <path d="${spiral(83, 78, 3, 14)}" fill="none" stroke="#9b5de5" stroke-width="2.5" stroke-linecap="round"/>`),
  },
  {
    name: 'CEJAS GIGANTES',
    svg: () => `
      ${eyeWhite(83, 80, 9)}${eyeWhite(117, 80, 9)}
      ${both(`<path d="M56,68 Q58,46 80,50 Q94,52 98,62 Q86,58 76,62 Q66,66 56,68 Z" fill="#ff7b25" ${O}/><path d="M62,62 L60,54 M70,58 L70,49 M80,56 L82,48 M90,58 L93,51" stroke="${INK}" stroke-width="2" stroke-linecap="round"/>`)}`,
  },
  {
    name: 'ANTIFAZ DE MAPACHE',
    svg: () => `
      <path d="M52,76 Q60,62 84,66 Q100,72 116,66 Q140,62 148,76 Q140,94 120,92 Q106,90 100,84 Q94,90 80,92 Q60,94 52,76 Z" fill="#59606b" ${O}/>
      <path d="M70,62 Q100,52 130,62" fill="none" stroke="#fff" stroke-width="4" stroke-linecap="round"/>
      ${eyeWhite(82, 79, 8)}${eyeWhite(118, 79, 8)}`,
  },
  {
    name: 'ANTEOJOS TELESCOPIO',
    svg: () => `
      <rect x="96" y="74" width="8" height="6" fill="#b8860b" ${O2}/>
      ${both(`<circle cx="82" cy="77" r="19" fill="#d4a017" ${O}/><circle cx="82" cy="77" r="14" fill="#a87a00" ${O2}/><circle cx="82" cy="77" r="10" fill="#7fd3ff" ${O2}/><path d="M76,71 Q79,68 83,68" stroke="#fff" stroke-width="2.5" fill="none" stroke-linecap="round"/>`)}
      <circle cx="82" cy="78" r="3.5" fill="${INK}"/><circle cx="118" cy="78" r="3.5" fill="${INK}"/>`,
  },
  {
    name: 'OJOS DORMILONES',
    svg: () => both(`
      <path d="M70,78 Q83,90 96,78" fill="none" stroke="${INK}" stroke-width="3.5" stroke-linecap="round"/>
      <path d="M73,82 L69,90 M80,86 L78,94 M88,86 L89,94" stroke="${INK}" stroke-width="2.5" stroke-linecap="round"/>
      <ellipse cx="70" cy="98" rx="7" ry="4" fill="#ff8fab" opacity=".7"/>`) +
      `<text x="140" y="56" font-family="Arial Black,Arial,sans-serif" font-size="16" font-weight="900" fill="#3a86ff" stroke="${INK}" stroke-width="1">Z</text><text x="150" y="40" font-family="Arial Black,Arial,sans-serif" font-size="12" font-weight="900" fill="#3a86ff" stroke="${INK}" stroke-width="1">Z</text>`,
  },
  {
    name: 'VISOR DE ROBOT',
    svg: () => `
      <rect x="52" y="64" width="96" height="28" rx="14" fill="#4a4f5a" ${O}/>
      <rect x="62" y="71" width="76" height="14" rx="7" fill="#ff3b3b"/>
      <rect x="66" y="74" width="68" height="4" rx="2" fill="#ffb3b3"/>
      <circle cx="56" cy="78" r="4" fill="#c0c6cf" ${O2}/><circle cx="144" cy="78" r="4" fill="#c0c6cf" ${O2}/>`,
  },
];

// ───────────────────────────── NARIZ / BOCA ─────────────────────────────
const NOSE: Piece[] = [
  {
    name: 'NARIZ DE PAYASO',
    svg: () => `
      <path d="M80,114 Q100,130 120,114" fill="none" stroke="#e63946" stroke-width="5" stroke-linecap="round"/>
      <circle cx="100" cy="98" r="13" fill="#ff2e3a" ${O}/><circle cx="95" cy="93" r="4" fill="#fff" opacity=".85"/>`,
  },
  {
    name: 'BIGOTE ENRULADO',
    svg: () => `
      ${smallNose}
      ${both(`<path d="M100,104 C92,97 80,98 72,106 C66,112 56,110 56,102 C56,95 64,94 66,99 C64,101 64,104 67,104 C72,104 76,96 86,96 C94,96 98,99 100,100 Z" fill="#5a3311" ${O2}/>`)}`,
  },
  {
    name: 'PICO DE PATO',
    svg: () => `
      <path d="M80,108 Q100,128 120,108 Q100,114 80,108 Z" fill="#f08a00" ${O}/>
      <path d="M74,102 Q100,86 126,102 Q100,114 74,102 Z" fill="#ffa62b" ${O}/>
      <ellipse cx="93" cy="97" rx="2.5" ry="1.5" fill="${INK}"/><ellipse cx="107" cy="97" rx="2.5" ry="1.5" fill="${INK}"/>`,
  },
  {
    name: 'TROMPA DE ELEFANTE',
    svg: () => `
      <path d="M84,124 Q78,128 80,136" fill="none" stroke="#fff" stroke-width="5" stroke-linecap="round"/>
      <path d="M116,124 Q122,128 120,136" fill="none" stroke="#fff" stroke-width="5" stroke-linecap="round"/>
      <path d="M90,88 Q86,122 96,142 Q102,154 114,150 Q122,146 116,140 Q106,142 106,128 Q106,108 110,88 Z" fill="#9aa3ad" ${O}/>
      <path d="M92,104 L106,104 M92,116 L105,116 M95,128 L106,128" stroke="#6f7782" stroke-width="2.5" stroke-linecap="round"/>`,
  },
  {
    name: 'HOCICO DE CHANCHO',
    svg: () => `
      <ellipse cx="100" cy="100" rx="17" ry="12" fill="#ff9ec7" ${O}/>
      <ellipse cx="94" cy="100" rx="3.5" ry="5" fill="#d1477a"/><ellipse cx="106" cy="100" rx="3.5" ry="5" fill="#d1477a"/>
      <path d="M90,120 Q100,126 110,120" fill="none" ${O}/>`,
  },
  {
    name: 'NARIZ DE ZANAHORIA',
    svg: () => `
      ${[86, 93, 100, 107, 114].map((x, i) => `<circle cx="${x}" cy="${118 + Math.abs(i - 2) * -2.5 + 5}" r="3.2" fill="${INK}"/>`).join('')}
      <path d="M92,92 Q100,88 106,98 L142,110 Q104,112 92,92 Z" fill="#ff7b00" ${O}/>
      <path d="M104,100 L108,104 M116,104 L119,108 M126,107 L128,110" stroke="#c75b00" stroke-width="2" stroke-linecap="round"/>`,
  },
  {
    name: 'BIGOTES DE GATO',
    svg: () => `
      <path d="M93,94 L107,94 L100,102 Z" fill="#ff8fab" ${O2}/>
      <path d="M100,102 Q100,110 92,110 M100,102 Q100,110 108,110" fill="none" ${O2}/>
      ${both(`<path d="M86,100 L56,94 M86,104 L54,104 M86,108 L58,114" stroke="${INK}" stroke-width="2" stroke-linecap="round"/>`)}`,
  },
  {
    name: 'SONRISA GIGANTE',
    svg: () => `
      <circle cx="96" cy="98" r="2.2" fill="${INK}"/><circle cx="104" cy="98" r="2.2" fill="${INK}"/>
      <path d="M68,106 Q100,146 132,106 Z" fill="#a4161a" ${O}/>
      <path d="M72,108 L128,108 L124,116 L76,116 Z" fill="#fff"/>
      <ellipse cx="100" cy="128" rx="14" ry="6" fill="#ff8fab"/>
      <path d="M68,106 Q100,146 132,106 Z" fill="none" ${O}/>`,
  },
  {
    name: 'COLMILLOS DE VAMPIRO',
    svg: () => `
      ${smallNose}
      <path d="M78,112 Q100,122 122,112" fill="none" stroke="#a4161a" stroke-width="5" stroke-linecap="round"/>
      <path d="M88,115 L92,129 L96,117 Z" fill="#fff" ${O2}/><path d="M104,117 L108,129 L112,115 Z" fill="#fff" ${O2}/>`,
  },
  {
    name: 'BARBA DE MAGO',
    svg: () => `
      <path d="M58,96 Q58,150 100,170 Q142,150 142,96 Q122,114 100,110 Q78,114 58,96 Z" fill="#f4f4f8" ${O}/>
      <path d="M78,124 Q84,134 80,144 M100,128 Q106,140 100,154 M120,124 Q116,134 120,144" fill="none" stroke="#c9ccd6" stroke-width="3" stroke-linecap="round"/>
      ${both(`<path d="M100,106 Q88,100 76,106 Q70,112 78,114 Q90,114 100,110 Z" fill="#fff" ${O2}/>`)}
      <circle cx="100" cy="98" r="7" fill="#f4a582" ${O2}/>`,
  },
  {
    name: 'LENGUA AFUERA',
    svg: () => `
      ${smallNose}
      <path d="M90,114 Q90,136 100,136 Q110,136 110,114 Z" fill="#ff6f91" ${O}/>
      <path d="M100,118 L100,130" stroke="#d1477a" stroke-width="2.5" stroke-linecap="round"/>
      <path d="M80,112 Q100,120 120,112" fill="none" stroke="${INK}" stroke-width="3.5" stroke-linecap="round"/>`,
  },
  {
    name: 'PICO DE LORO',
    svg: () => `
      <path d="M88,112 Q100,128 110,114 Q100,118 88,112 Z" fill="#3d3d3d" ${O2}/>
      <path d="M82,92 Q100,82 118,92 Q124,110 104,128 Q108,110 100,106 Q88,104 82,92 Z" fill="#ffd23f" ${O}/>
      <ellipse cx="94" cy="93" rx="2" ry="1.5" fill="${INK}"/><ellipse cx="106" cy="93" rx="2" ry="1.5" fill="${INK}"/>`,
  },
  {
    name: 'LABIOS GIGANTES',
    svg: () => `
      <circle cx="96" cy="98" r="2" fill="${INK}"/><circle cx="104" cy="98" r="2" fill="${INK}"/>
      <path d="M72,114 Q100,140 128,114 Q100,120 72,114 Z" fill="#e5383b" ${O}/>
      <path d="M72,114 Q86,100 100,108 Q114,100 128,114 Q100,120 72,114 Z" fill="#ff4d6d" ${O}/>
      <path d="M90,126 Q100,130 110,126" stroke="#fff" stroke-width="2.5" fill="none" opacity=".7" stroke-linecap="round"/>`,
  },
  {
    name: 'DIENTES DE CONEJO',
    svg: () => `
      <path d="M94,94 L106,94 L100,100 Z" fill="#ff8fab" ${O2}/>
      <rect x="91" y="108" width="9" height="15" rx="2" fill="#fff" ${O2}/><rect x="100" y="108" width="9" height="15" rx="2" fill="#fff" ${O2}/>
      <path d="M100,100 L100,106 M82,104 Q92,112 100,106 Q108,112 118,104" fill="none" ${O}/>
      ${both(`<path d="M82,100 L64,96 M82,104 L62,106" stroke="${INK}" stroke-width="2" stroke-linecap="round"/>`)}`,
  },
  {
    name: 'NARIZ DE PERRO',
    svg: () => `
      <path d="M104,114 Q104,134 113,134 Q122,134 120,114 Z" fill="#ff6f91" ${O2}/>
      <path d="M100,106 L100,112 M86,110 Q93,118 100,112 Q107,118 114,110" fill="none" ${O}/>
      <ellipse cx="100" cy="98" rx="14" ry="10" fill="#1d1d2b" ${O}/><ellipse cx="96" cy="94" rx="5" ry="3" fill="#fff" opacity=".7"/>`,
  },
  {
    name: 'CHUPETE GIGANTE',
    svg: () => `
      ${smallNose}
      <circle cx="100" cy="130" r="11" fill="none" stroke="${INK}" stroke-width="7"/>
      <circle cx="100" cy="130" r="11" fill="none" stroke="#ffd23f" stroke-width="4"/>
      <ellipse cx="100" cy="116" rx="24" ry="13" fill="#4cc9f0" ${O}/>
      <circle cx="100" cy="116" r="6" fill="#ff5fa2" ${O2}/><ellipse cx="88" cy="111" rx="5" ry="2.5" fill="#fff" opacity=".7"/>`,
  },
  {
    name: 'BIGOTE MANUBRIO',
    svg: () => `
      ${both(`<path d="M100,110 Q86,104 72,110 Q62,114 58,104 Q56,98 50,98 Q56,92 62,100 Q66,106 74,104 Q88,100 100,104 Z" fill="${INK}"/>`)}
      <ellipse cx="100" cy="96" rx="12" ry="15" fill="#f4a582" ${O}/><ellipse cx="96" cy="90" rx="3.5" ry="4.5" fill="#fff" opacity=".6"/>`,
  },
  {
    name: 'BOCA DE ROBOT',
    svg: () => `
      <circle cx="100" cy="96" r="6" fill="#c0c6cf" ${O2}/><path d="M97,96 L103,96 M100,93 L100,99" stroke="${INK}" stroke-width="1.5"/>
      <rect x="78" y="108" width="44" height="18" rx="4" fill="#4a4f5a" ${O}/>
      <path d="M86,110 L86,124 M94,110 L94,124 M102,110 L102,124 M110,110 L110,124" stroke="#7ee8fa" stroke-width="3"/>`,
  },
  {
    name: 'CORNETA DE FIESTA',
    svg: () => `
      ${smallNose}
      <rect x="104" y="109" width="56" height="12" rx="3" fill="#ff5fa2" ${O2}/>
      <path d="M114,109 L114,121 M126,109 L126,121 M138,109 L138,121 M150,109 L150,121" stroke="#ffe14d" stroke-width="5"/>
      <rect x="104" y="109" width="56" height="12" rx="3" fill="none" ${O2}/>
      <path d="M160,115 L170,104 L172,126 Z" fill="#ffe14d" ${O2}/>
      <ellipse cx="98" cy="115" rx="9" ry="7" fill="#ff6f91" ${O2}/><rect x="98" y="111" width="10" height="8" fill="#3a86ff" ${O2}/>`,
  },
  {
    name: 'GLOBO DE CHICLE',
    svg: () => `
      ${smallNose}
      <circle cx="100" cy="122" r="21" fill="#ff7ac6" fill-opacity=".92" ${O}/>
      <path d="M88,112 Q92,106 98,106" fill="none" stroke="#fff" stroke-width="4" stroke-linecap="round"/>
      <circle cx="110" cy="130" r="3" fill="#fff" opacity=".6"/>`,
  },
];

// ───────────────────────────── CUERPO ─────────────────────────────
const BODY: Piece[] = [
  {
    name: 'TRAJE DE ROBOT',
    svg: () => `
      <rect x="86" y="132" width="28" height="30" fill="#7d8a99" ${O2}/>
      <path d="M86,140 L114,140 M86,148 L114,148 M86,156 L114,156" stroke="#5a6470" stroke-width="2"/>
      <path d="M28,240 L32,178 Q34,164 48,162 L152,162 Q166,164 168,178 L172,240 Z" fill="#9fb3c8" ${O}/>
      <rect x="68" y="182" width="64" height="44" rx="7" fill="#3b4452" ${O}/>
      <circle cx="84" cy="196" r="6" fill="#ff3b3b"/><circle cx="100" cy="196" r="6" fill="#ffd23f"/><circle cx="116" cy="196" r="6" fill="#8ac926"/>
      <rect x="78" y="210" width="44" height="8" rx="3" fill="#7ee8fa"/>
      <circle cx="40" cy="176" r="3.5" fill="${INK}"/><circle cx="160" cy="176" r="3.5" fill="${INK}"/><circle cx="38" cy="226" r="3.5" fill="${INK}"/><circle cx="162" cy="226" r="3.5" fill="${INK}"/>`,
  },
  {
    name: 'CAPA DE SUPERHÉROE',
    svg: () => `
      <path d="M8,240 Q24,170 70,158 L130,158 Q176,170 192,240 Z" fill="#e63946" ${O}/>
      ${torso('#3a86ff')}
      ${both(`<path d="M86,158 L66,136 L94,150 Z" fill="#e63946" ${O2}/>`)}
      <circle cx="100" cy="204" r="24" fill="#ffd23f" ${O}/>
      <path d="M104,186 L90,206 L100,206 L94,222 L112,198 L102,198 Z" fill="#e63946" ${O2}/>`,
  },
  {
    name: 'MOÑO GIGANTE',
    svg: () => `
      ${torso('#fdfdfd')}
      <circle cx="100" cy="200" r="3.5" fill="${INK}"/><circle cx="100" cy="218" r="3.5" fill="${INK}"/><circle cx="100" cy="236" r="3.5" fill="${INK}"/>
      ${both(`<path d="M100,170 L46,138 Q36,170 46,202 Z" fill="#ff7b00" ${O}/><circle cx="62" cy="162" r="5" fill="#fff"/><circle cx="56" cy="184" r="4" fill="#fff"/><circle cx="76" cy="176" r="4" fill="#fff"/>`)}
      <rect x="88" y="158" width="24" height="24" rx="6" fill="#d45f00" ${O}/>`,
  },
  {
    name: 'DISFRAZ DE TIGRE',
    svg: (u) => `
      ${clip(u)}${torso('#ff9a1f')}
      <g clip-path="url(#k${u})" fill="${INK}">
        <path d="M20,190 Q40,196 52,186 Q40,200 22,204 Z"/><path d="M180,190 Q160,196 148,186 Q160,200 178,204 Z"/>
        <path d="M24,220 Q44,226 58,214 Q44,232 26,236 Z"/><path d="M176,220 Q156,226 142,214 Q156,232 174,236 Z"/>
        <path d="M54,166 Q62,178 74,176 Q62,184 50,176 Z"/><path d="M146,166 Q138,178 126,176 Q138,184 150,176 Z"/>
      </g>
      <ellipse cx="100" cy="214" rx="30" ry="34" fill="#fff4e0" ${O2}/>${torsoLine}`,
  },
  {
    name: 'TRAJE DE ASTRONAUTA',
    svg: () => `
      ${torso('#eef2f7')}
      <path d="M24,214 Q40,206 56,212 M176,214 Q160,206 144,212" fill="none" stroke="#ff8c00" stroke-width="7" stroke-linecap="round"/>
      <ellipse cx="100" cy="162" rx="30" ry="10" fill="#b8c0cc" ${O}/>
      <rect x="74" y="190" width="52" height="34" rx="6" fill="#c9d1dc" ${O}/>
      <circle cx="88" cy="204" r="5" fill="#ff3b3b"/><circle cx="104" cy="204" r="5" fill="#3a86ff"/><rect x="82" y="214" width="36" height="5" rx="2" fill="#8ac926"/>
      <circle cx="54" cy="190" r="10" fill="#3a86ff" ${O2}/>${starShape(54, 190, 6, '#fff', '')}`,
  },
  {
    name: 'VESTIDO DE PRINCESA',
    svg: () => `
      ${torso('#ff8fc7')}
      <circle cx="40" cy="198" r="22" fill="#ffb3dc" ${O}/><circle cx="160" cy="198" r="22" fill="#ffb3dc" ${O}/>
      <path d="M70,166 Q76,176 82,166 Q88,176 94,166 Q100,176 106,166 Q112,176 118,166 Q124,176 130,166" fill="none" stroke="#fff" stroke-width="4" stroke-linecap="round"/>
      <path d="M76,200 Q100,240 124,200" fill="#e0367f" ${O2}/>
      ${[80, 90, 100, 110, 120].map((x) => `<circle cx="${x}" cy="${154 + Math.abs(x - 100) * -0.15 + 8}" r="3.5" fill="#fff" ${O2}/>`).join('')}
      ${starShape(100, 208, 7, '#ffd23f')}`,
  },
  {
    name: 'ARMADURA',
    svg: () => `
      ${torso('#c5ccd6')}
      <path d="M60,200 Q100,214 140,200 M56,222 Q100,236 144,222" fill="none" stroke="#8a93a3" stroke-width="3"/>
      <ellipse cx="38" cy="188" rx="24" ry="16" fill="#aab3c0" ${O}/><ellipse cx="162" cy="188" rx="24" ry="16" fill="#aab3c0" ${O}/>
      <path d="M78,160 L122,160 L118,176 Q100,182 82,176 Z" fill="#8a93a3" ${O2}/>
      <path d="M86,186 L114,186 L114,204 Q114,218 100,224 Q86,218 86,204 Z" fill="#1d5fbf" ${O}/>
      ${starShape(100, 203, 8, '#ffd23f')}`,
  },
  {
    name: 'TRAJE DE PAYASO',
    svg: (u) => `
      ${clip(u)}
      <g clip-path="url(#k${u})"><rect x="0" y="150" width="100" height="100" fill="#ffd23f"/><rect x="100" y="150" width="100" height="100" fill="#9b5de5"/></g>${torsoLine}
      <circle cx="100" cy="190" r="9" fill="#e63946" ${O2}/><circle cx="100" cy="214" r="9" fill="#2ec4b6" ${O2}/><circle cx="100" cy="236" r="8" fill="#3a86ff" ${O2}/>
      ${[0, 1, 2, 3, 4, 5, 6].map((i) => `<circle cx="${70 + i * 10}" cy="${164 + Math.abs(i - 3) * -1.5}" r="8" fill="#fff" ${O2}/>`).join('')}`,
  },
  {
    name: 'DISFRAZ DE VACA',
    svg: (u) => `
      ${clip(u)}${torso('#fff')}
      <g clip-path="url(#k${u})" fill="${INK}">
        <path d="M30,196 Q44,180 60,194 Q66,212 48,218 Q30,216 30,196 Z"/><path d="M128,200 Q144,186 160,200 Q164,220 146,224 Q126,222 128,200 Z"/>
        <path d="M84,214 Q96,206 104,216 Q104,232 90,232 Q80,228 84,214 Z"/><path d="M150,170 Q164,166 170,180 Q160,186 150,170 Z"/>
      </g>${torsoLine}
      <path d="M74,166 Q100,180 126,166" fill="none" stroke="#e63946" stroke-width="7" stroke-linecap="round"/>
      <path d="M90,176 Q90,196 100,196 Q110,196 110,176 Z" fill="#ffd23f" ${O}/><circle cx="100" cy="196" r="3.5" fill="${INK}"/>`,
  },
  {
    name: 'CAMISETA DE FÚTBOL',
    svg: (u) => `
      ${clip(u)}
      <g clip-path="url(#k${u})">${[0, 1, 2, 3, 4, 5, 6, 7].map((i) => `<rect x="${20 + i * 20}" y="150" width="20" height="100" fill="${i % 2 ? '#fff' : '#2bb673'}"/>`).join('')}</g>${torsoLine}
      <path d="M84,160 L100,180 L116,160" fill="#1d1d2b" ${O2}/>
      <circle cx="100" cy="212" r="18" fill="#fff" ${O2}/>
      <text x="100" y="220" text-anchor="middle" font-family="Arial Black,Arial,sans-serif" font-weight="900" font-size="22" fill="${INK}">10</text>`,
  },
  {
    name: 'TRAJE PIRATA',
    svg: (u) => `
      ${clip(u)}
      <g clip-path="url(#k${u})"><rect x="0" y="150" width="200" height="100" fill="#fff"/>${[0, 1, 2, 3, 4].map((i) => `<rect x="0" y="${172 + i * 16}" width="200" height="8" fill="#e63946"/>`).join('')}</g>${torsoLine}
      ${both(`<path d="M26,240 Q24,190 58,168 L84,164 Q76,200 82,240 Z" fill="#2b2b33" ${O}/><circle cx="72" cy="196" r="3" fill="#ffd23f"/><circle cx="74" cy="216" r="3" fill="#ffd23f"/>`)}`,
  },
  {
    name: 'DISFRAZ DE ABEJA',
    svg: (u) => `
      <ellipse cx="34" cy="168" rx="26" ry="15" transform="rotate(-30 34 168)" fill="#d9f4ff" fill-opacity=".9" ${O2}/>
      <ellipse cx="166" cy="168" rx="26" ry="15" transform="rotate(30 166 168)" fill="#d9f4ff" fill-opacity=".9" ${O2}/>
      ${clip(u)}${torso('#ffd23f')}
      <g clip-path="url(#k${u})" fill="${INK}"><rect x="0" y="182" width="200" height="14"/><rect x="0" y="210" width="200" height="14"/><rect x="0" y="238" width="200" height="14"/></g>${torsoLine}`,
  },
  {
    name: 'SMOKING',
    svg: () => `
      ${torso('#1d1d2b')}
      <path d="M80,160 L100,240 L120,160 Z" fill="#fff" ${O2}/>
      ${both(`<path d="M80,160 L100,226 L70,190 L82,182 Z" fill="#33334a" ${O2}/>`)}
      <circle cx="100" cy="196" r="3" fill="${INK}"/><circle cx="100" cy="212" r="3" fill="${INK}"/>
      <path d="M100,168 L86,160 L86,176 Z M100,168 L114,160 L114,176 Z" fill="#e63946" ${O2}/><circle cx="100" cy="168" r="4" fill="#b81d2a" ${O2}/>
      ${flower(132, 184, 5, '#ff5fa2', '#ffe14d')}`,
  },
  {
    name: 'DISFRAZ DE DINOSAURIO',
    svg: () => `
      ${torso('#4cc552')}
      ${both(`<path d="M40,184 L44,166 L54,178 L62,164 L68,176" fill="#2e8b3a" ${O2}/>`)}
      <ellipse cx="100" cy="216" rx="38" ry="34" fill="#ffe08a" ${O}/>
      <path d="M70,204 Q100,212 130,204 M66,222 Q100,230 134,222" fill="none" stroke="#e3b23c" stroke-width="3"/>
      <circle cx="46" cy="214" r="6" fill="#2e8b3a"/><circle cx="154" cy="206" r="5" fill="#2e8b3a"/>`,
  },
  {
    name: 'CAPA DE MAGO',
    svg: () => `
      ${both(`<path d="M74,166 L44,128 L84,152 Z" fill="#5a189a" ${O}/>`)}
      ${torso('#7b2cbf')}
      ${starShape(52, 206, 9, '#ffd23f')}${starShape(146, 196, 8, '#ffd23f')}${starShape(120, 226, 6, '#fff')}${starShape(72, 232, 6, '#fff')}
      <path d="M150,220 A10,10 0 1 1 160,232 A8,8 0 1 0 150,220 Z" fill="#fff"/>
      <circle cx="100" cy="170" r="9" fill="#ffd23f" ${O}/><circle cx="100" cy="170" r="4" fill="#e63946"/>`,
  },
  {
    name: 'CAMISA HAWAIANA',
    svg: (u) => `
      ${clip(u)}${torso('#2ec4b6')}
      <g clip-path="url(#k${u})">${flower(46, 206, 7, '#ff5fa2', '#ffe14d')}${flower(150, 196, 7, '#ffe14d', '#ff7b00')}${flower(118, 230, 6, '#fff', '#ff5fa2')}${flower(70, 236, 6, '#ffe14d', '#ff5fa2')}${flower(150, 236, 6, '#ff5fa2', '#fff')}
      <path d="M60,180 Q70,170 82,178 M128,214 Q140,204 150,214" fill="none" stroke="#1b7f3b" stroke-width="5" stroke-linecap="round"/></g>${torsoLine}
      <path d="M84,160 L100,186 L116,160" fill="#f1d3a8" ${O2}/>
      <circle cx="100" cy="200" r="3" fill="#fff"/><circle cx="100" cy="220" r="3" fill="#fff"/>`,
  },
  {
    name: 'DISFRAZ DE PINGÜINO',
    svg: () => `
      ${torso('#1d1d2b')}
      ${both(`<path d="M26,238 Q22,200 40,180 Q44,210 40,240 Z" fill="#33334a" ${O2}/>`)}
      <ellipse cx="100" cy="222" rx="46" ry="52" fill="#fff" ${O}/>
      <path d="M100,170 L84,162 L84,178 Z M100,170 L116,162 L116,178 Z" fill="#ff9a1f" ${O2}/><circle cx="100" cy="170" r="4" fill="#ff7b00" ${O2}/>`,
  },
  {
    name: 'GOLA GIGANTE',
    svg: () => {
      let ruff = '';
      for (let i = 0; i < 14; i++) {
        const a = (i / 14) * Math.PI * 2;
        ruff += `<circle cx="${(100 + Math.cos(a) * 52).toFixed(1)}" cy="${(160 + Math.sin(a) * 15).toFixed(1)}" r="13" fill="${i % 2 ? '#fff' : '#f1f1fb'}" ${O2}/>`;
      }
      return `${torso('#2d6a4f')}<path d="M100,180 L100,240" stroke="#ffd23f" stroke-width="5" stroke-dasharray="6 8"/>${ruff}<ellipse cx="100" cy="158" rx="30" ry="8" fill="#e8e8f4" ${O2}/>`;
    },
  },
  {
    name: 'TRAJE DE BOMBERO',
    svg: (u) => `
      ${clip(u)}${torso('#c1121f')}
      <g clip-path="url(#k${u})"><rect x="0" y="206" width="200" height="12" fill="#ffd23f"/><rect x="0" y="210" width="200" height="4" fill="#e8e8e8"/></g>${torsoLine}
      <path d="M100,164 L100,240" stroke="${INK}" stroke-width="3"/>
      ${[180, 196, 228].map((y) => `<rect x="${92}" y="${y}" width="16" height="6" rx="2" fill="#c0c6cf" ${O2}/>`).join('')}
      <path d="M78,160 L100,172 L122,160 L122,168 L100,180 L78,168 Z" fill="#8a0b14" ${O2}/>`,
  },
  {
    name: 'DISFRAZ DE SANDÍA',
    svg: (u) => `
      ${clip(u)}${torso('#ff4d6d')}
      <g clip-path="url(#k${u})"><rect x="0" y="222" width="200" height="10" fill="#d8f3a1"/><rect x="0" y="230" width="200" height="20" fill="#2b9348"/></g>${torsoLine}
      ${[[60, 196], [86, 182], [114, 182], [140, 196], [74, 212], [100, 204], [126, 212], [46, 214], [154, 214]].map(([x, y]) => `<ellipse cx="${x}" cy="${y}" rx="3" ry="5" fill="${INK}"/>`).join('')}
      <path d="M78,162 Q100,174 122,162" fill="none" stroke="#2b9348" stroke-width="7" stroke-linecap="round"/>`,
  },
];

export const PIECES: Record<Category, Piece[]> = { head: HEAD, eyes: EYES, nose: NOSE, body: BODY };

/** Busto maniquí (sin rasgos). ghost=true → silueta gris para el libro. */
export function bustSVG(ghost = false): string {
  const skin = ghost ? '#c9c3d6' : '#f1d3a8';
  const shade = ghost ? '#b3adc2' : '#e2bb8a';
  const line = ghost ? '#a39cb5' : INK;
  const o = `stroke="${line}" stroke-width="2.5" stroke-linejoin="round"`;
  return `
    <path d="${TORSO}" fill="${skin}" ${o}/>
    <path d="M40,240 C42,200 70,176 100,174" fill="none" stroke="${shade}" stroke-width="6" stroke-linecap="round" opacity=".7"/>
    <rect x="86" y="122" width="28" height="44" fill="${skin}" ${o}/>
    <path d="M86,150 Q100,160 114,150" fill="none" stroke="${shade}" stroke-width="5"/>
    <ellipse cx="100" cy="85" rx="42" ry="52" fill="${skin}" ${o}/>
    <ellipse cx="86" cy="62" rx="12" ry="18" fill="#fff" opacity=".25"/>`;
}

let uidCounter = 0;
export const uid = () => `p${++uidCounter}`;
