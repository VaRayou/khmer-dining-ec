/**
 * Generates high-detail overhead plated-dish SVGs with realistic ceramic glaze,
 * stoneware speckle, specular highlights, and organic culinary textures into public/img/menu/.
 */
import { mkdirSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const OUT = join(dirname(fileURLToPath(import.meta.url)), '..', 'public', 'img', 'menu');
mkdirSync(OUT, { recursive: true });

const rng = (seed) => {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
};
const f = (n) => Number(n.toFixed(1));

const defs = `
<defs>
  <radialGradient id="ivoryRim" cx="38%" cy="34%" r="68%">
    <stop offset="0" stop-color="#fbf8f1"/><stop offset="0.72" stop-color="#ece6d8"/><stop offset="0.93" stop-color="#d5cebe"/><stop offset="1" stop-color="#a8a090"/>
  </radialGradient>
  <radialGradient id="ivoryWell" cx="44%" cy="42%" r="62%">
    <stop offset="0" stop-color="#f4efe4"/><stop offset="0.78" stop-color="#e4dccb"/><stop offset="1" stop-color="#c9c0ad"/>
  </radialGradient>
  <radialGradient id="stoneRim" cx="38%" cy="32%" r="68%">
    <stop offset="0" stop-color="#5a5854"/><stop offset="0.6" stop-color="#3a3835"/><stop offset="0.92" stop-color="#252422"/><stop offset="1" stop-color="#171615"/>
  </radialGradient>
  <radialGradient id="stoneWell" cx="46%" cy="44%" r="62%">
    <stop offset="0" stop-color="#3c3a37"/><stop offset="0.75" stop-color="#282624"/><stop offset="1" stop-color="#1a1917"/>
  </radialGradient>
  <radialGradient id="glaze" cx="36%" cy="30%" r="68%">
    <stop offset="0" stop-color="#ffffff" stop-opacity="0.22"/><stop offset="0.45" stop-color="#ffffff" stop-opacity="0.03"/><stop offset="1" stop-color="#000000" stop-opacity="0.24"/>
  </radialGradient>
  <filter id="speckle" x="0" y="0" width="100%" height="100%">
    <feTurbulence type="fractalNoise" baseFrequency="0.9" numOctaves="3" seed="11" result="n"/>
    <feColorMatrix in="n" type="matrix" values="0 0 0 0 0.2  0 0 0 0 0.18  0 0 0 0 0.15  0 0 0 0.16 0"/>
  </filter>
  <filter id="soft" x="-25%" y="-25%" width="150%" height="150%">
    <feDropShadow dx="2" dy="5" stdDeviation="4" flood-color="#000" flood-opacity="0.5"/>
  </filter>
  <filter id="deep" x="-30%" y="-30%" width="160%" height="160%">
    <feDropShadow dx="3" dy="8" stdDeviation="7" flood-color="#000" flood-opacity="0.62"/>
  </filter>
  <radialGradient id="glass" cx="35%" cy="30%" r="72%">
    <stop offset="0" stop-color="#ffffff" stop-opacity="0.52"/><stop offset="0.5" stop-color="#ffffff" stop-opacity="0.08"/><stop offset="1" stop-color="#000000" stop-opacity="0.22"/>
  </radialGradient>
  <clipPath id="plateClip"><circle cx="300" cy="300" r="286"/></clipPath>
</defs>`;

const porcelain = () => `
  <g clip-path="url(#plateClip)">
    <circle cx="300" cy="300" r="286" fill="url(#ivoryRim)"/>
    <circle cx="300" cy="300" r="286" filter="url(#speckle)" opacity="0.45"/>
    <circle cx="300" cy="300" r="283" fill="none" stroke="#ffffff" stroke-opacity="0.6" stroke-width="3"/>
    <circle cx="300" cy="300" r="204" fill="url(#ivoryWell)"/>
    <circle cx="300" cy="300" r="204" fill="none" stroke="#b6ae9b" stroke-opacity="0.55" stroke-width="2.5"/>
    <circle cx="300" cy="300" r="201" fill="none" stroke="#ffffff" stroke-opacity="0.35" stroke-width="1.5"/>
    <circle cx="300" cy="300" r="286" fill="url(#glaze)"/>
  </g>`;

const stoneware = () => `
  <g clip-path="url(#plateClip)">
    <circle cx="300" cy="300" r="286" fill="url(#stoneRim)"/>
    <circle cx="300" cy="300" r="286" filter="url(#speckle)" opacity="0.85"/>
    <circle cx="300" cy="300" r="282" fill="none" stroke="#8a847a" stroke-opacity="0.45" stroke-width="3"/>
    <circle cx="300" cy="300" r="212" fill="url(#stoneWell)"/>
    <circle cx="300" cy="300" r="212" fill="none" stroke="#11100f" stroke-opacity="0.7" stroke-width="4"/>
    <circle cx="300" cy="300" r="208" fill="none" stroke="#6c6862" stroke-opacity="0.35" stroke-width="1.5"/>
    <circle cx="300" cy="300" r="286" fill="url(#glaze)"/>
  </g>`;

const dots = (r, n, cx, cy, spread, color, size, opacity = 1) =>
  Array.from({ length: n }, () => {
    const a = r() * Math.PI * 2;
    const d = Math.sqrt(r()) * spread;
    return `<circle cx="${f(cx + Math.cos(a) * d)}" cy="${f(cy + Math.sin(a) * d)}" r="${f(size * (0.45 + r()))}" fill="${color}" opacity="${opacity}"/>`;
  }).join('');

const leaf = (x, y, rot, len, color) =>
  `<path transform="translate(${x} ${y}) rotate(${rot})" d="M0 0 C ${len * 0.3} ${-len * 0.35}, ${len * 0.8} ${-len * 0.3}, ${len} 0 C ${len * 0.8} ${len * 0.3}, ${len * 0.3} ${len * 0.35}, 0 0Z" fill="${color}" filter="url(#soft)"/>`;

const sprigs = (r, n, cx, cy, spread, color, len) =>
  Array.from({ length: n }, () => {
    const a = r() * Math.PI * 2;
    const d = Math.sqrt(r()) * spread;
    return leaf(f(cx + Math.cos(a) * d), f(cy + Math.sin(a) * d), f(r() * 360), len * (0.7 + r() * 0.6), color);
  }).join('');

const ring = (n, cx, cy, radius, draw, offset = 0) =>
  Array.from({ length: n }, (_, i) => {
    const a = offset + (i / n) * Math.PI * 2;
    return draw(cx + Math.cos(a) * radius, cy + Math.sin(a) * radius, (a * 180) / Math.PI, i);
  }).join('');

const recipes = {
  1: (r) => // Hokkaido Scallop Crudo on dark stoneware
    stoneware() +
    `<circle cx="300" cy="300" r="158" fill="#5e7a34" opacity="0.22"/>` +
    ring(6, 300, 300, 82, (x, y) =>
      `<g filter="url(#deep)"><circle cx="${f(x)}" cy="${f(y)}" r="44" fill="#f6efe1"/><circle cx="${f(x)}" cy="${f(y)}" r="44" fill="none" stroke="#dcc9a8" stroke-width="2.5"/><ellipse cx="${f(x - 10)}" cy="${f(y - 10)}" rx="18" ry="11" fill="#ffffff" opacity="0.55" transform="rotate(-25 ${f(x - 10)} ${f(y - 10)})"/></g>`) +
    `<g filter="url(#deep)"><circle cx="300" cy="300" r="38" fill="#f3e8d2"/><ellipse cx="290" cy="290" rx="14" ry="9" fill="#fff" opacity="0.5"/></g>` +
    dots(r, 34, 300, 300, 155, '#6d9132', 5.2, 0.92) + dots(r, 14, 300, 300, 140, '#e5b83b', 4.5, 0.95) +
    sprigs(r, 12, 300, 300, 145, '#467031', 24) + dots(r, 18, 300, 300, 125, '#ffffff', 2, 0.45),

  2: (r) => // Beetroot Tartare on warm porcelain
    porcelain() +
    `<circle cx="300" cy="296" r="118" fill="#5b0f24" opacity="0.25"/>` +
    `<circle cx="300" cy="296" r="102" fill="#6f122b" filter="url(#deep)"/>` +
    dots(r, 75, 300, 296, 94, '#9e2347', 7.5, 0.85) + dots(r, 55, 300, 296, 92, '#450a1b', 6, 0.78) +
    `<ellipse cx="388" cy="358" rx="46" ry="26" fill="#fcf9f2" transform="rotate(-26 388 358)" filter="url(#deep)"/>` +
    `<ellipse cx="212" cy="362" rx="36" ry="20" fill="#fcf9f2" transform="rotate(22 212 362)" filter="url(#deep)"/>` +
    dots(r, 28, 300, 300, 145, '#a87b3e', 5) +
    ring(5, 300, 256, 44, (x, y) => `<g filter="url(#soft)"><circle cx="${f(x)}" cy="${f(y)}" r="9.5" fill="#f0b0c4"/><circle cx="${f(x)}" cy="${f(y)}" r="3.5" fill="#f2cf62"/></g>`) +
    sprigs(r, 8, 300, 300, 118, '#3f682d', 20),

  3: (r) => // Cured Salmon on dark stoneware
    stoneware() +
    `<circle cx="300" cy="300" r="145" fill="#b89860" opacity="0.12"/>` +
    ring(7, 300, 302, 72, (x, y, a) =>
      `<g transform="rotate(${f(a + 90)} ${f(x)} ${f(y)})" filter="url(#deep)"><rect x="${f(x - 62)}" y="${f(y - 22)}" width="124" height="44" rx="22" fill="#e6734e"/><rect x="${f(x - 56)}" y="${f(y - 14)}" width="112" height="8" rx="4" fill="#ffa88a" opacity="0.65"/></g>`) +
    ring(6, 300, 300, 152, (x, y) => `<circle cx="${f(x)}" cy="${f(y)}" r="10" fill="#f7f3ea" filter="url(#soft)"/>`, 0.25) +
    sprigs(r, 15, 300, 300, 132, '#4c8036', 28) + dots(r, 34, 300, 300, 152, '#5a3a1e', 4.5),

  4: (r) => // Wild Mushroom Velouté in warm porcelain bowl
    porcelain() +
    `<circle cx="300" cy="300" r="196" fill="#8b623b"/>` +
    `<circle cx="300" cy="300" r="188" fill="#b48a5c"/>` +
    `<circle cx="300" cy="300" r="188" fill="url(#glaze)"/>` +
    `<path d="M300 198 a102 102 0 1 1 -1 0" stroke="#5f8636" stroke-width="11" stroke-linecap="round" fill="none" opacity="0.88" stroke-dasharray="44 16"/>` +
    `<path d="M300 248 a52 52 0 1 1 -1 0" stroke="#6f9742" stroke-width="8" stroke-linecap="round" fill="none" opacity="0.82"/>` +
    dots(r, 38, 300, 300, 140, '#f0e4cc', 4.5, 0.9) + dots(r, 24, 300, 300, 145, '#4e3319', 4.2) +
    sprigs(r, 7, 300, 300, 48, '#3f682d', 24),

  5: (r) => // Cod fallback SVG
    stoneware() +
    `<path d="M135 378 C 155 288, 340 248, 465 298 C 485 358, 330 438, 135 378Z" fill="#5e8a2e" opacity="0.88"/>` +
    `<rect x="172" y="238" width="266" height="128" rx="44" fill="#efe2cc" filter="url(#deep)" transform="rotate(-8 300 300)"/>` +
    `<rect x="190" y="252" width="228" height="48" rx="22" fill="#d9b984" opacity="0.72" transform="rotate(-8 300 300)"/>` +
    dots(r, 14, 300, 310, 100, '#4a5f22', 7) + dots(r, 28, 300, 300, 155, '#c99333', 4.5, 0.85) +
    sprigs(r, 9, 300, 300, 138, '#3f682d', 22),

  6: (r) => // Dry-Aged Duck Breast on porcelain
    porcelain() +
    `<path d="M168 382 C 232 300, 326 468, 442 328" stroke="#3c0e18" stroke-width="26" stroke-linecap="round" fill="none" opacity="0.9"/>` +
    ring(5, 300, 294, 70, (x, y, a) =>
      `<g transform="rotate(${f(a + 90)} ${f(x)} ${f(y)})" filter="url(#deep)"><rect x="${f(x - 50)}" y="${f(y - 27)}" width="100" height="54" rx="22" fill="#5a2420"/><rect x="${f(x - 43)}" y="${f(y - 19)}" width="86" height="38" rx="16" fill="#a84042"/><rect x="${f(x - 50)}" y="${f(y - 27)}" width="100" height="10" rx="4" fill="#cfa66a"/></g>`, 0.4) +
    ring(5, 300, 300, 136, (x, y) => `<g filter="url(#soft)"><circle cx="${f(x)}" cy="${f(y)}" r="15" fill="#6d0e22"/><circle cx="${f(x - 4)}" cy="${f(y - 4)}" r="4.5" fill="#dc5f74" opacity="0.75"/></g>`, 0.9) +
    sprigs(r, 7, 300, 300, 102, '#3f682d', 20),

  7: (r) => // Aged Beef Tenderloin on dark stoneware
    stoneware() +
    `<path d="M165 376 C 235 295, 328 465, 445 322" stroke="#470e1c" stroke-width="28" stroke-linecap="round" fill="none" opacity="0.92"/>` +
    `<rect x="200" y="220" width="200" height="156" rx="36" fill="#3c2015" filter="url(#deep)"/>` +
    `<rect x="212" y="232" width="176" height="132" rx="28" fill="#7c3f28"/>` +
    `<rect x="228" y="258" width="144" height="72" rx="22" fill="#ae5e40" opacity="0.65"/>` +
    dots(r, 42, 300, 300, 82, '#2d1e12', 4, 0.65) +
    ring(3, 300, 300, 152, (x, y, a) => `<g transform="rotate(${f(a)} ${f(x)} ${f(y)})" filter="url(#deep)"><rect x="${f(x - 32)}" y="${f(y - 10)}" width="64" height="20" rx="10" fill="#de7d22"/></g>`, 0.6) +
    sprigs(r, 8, 300, 300, 114, '#447031', 20),

  8: (r) => // Dark Chocolate Sphere on dark stoneware
    stoneware() +
    dots(r, 170, 300, 300, 170, '#23150e', 5, 0.92) + dots(r, 65, 300, 300, 165, '#42281a', 4, 0.9) +
    `<circle cx="300" cy="292" r="98" fill="#1a0c07" filter="url(#deep)"/>` +
    `<circle cx="300" cy="292" r="98" fill="url(#glass)"/>` +
    `<ellipse cx="264" cy="248" rx="34" ry="18" fill="#ffffff" opacity="0.28" transform="rotate(-30 264 248)"/>` +
    dots(r, 12, 330, 270, 42, '#e2ba4c', 4.2) + `<path d="M312 248 l16 7 l-7 13 l-15 -7z" fill="#ecc85e"/>` +
    dots(r, 16, 300, 300, 112, '#f5f1e9', 2.4),

  9: (r) => // Burnt Honey Panna Cotta on porcelain
    porcelain() +
    `<circle cx="300" cy="300" r="122" fill="#cf8a18" opacity="0.88" filter="url(#soft)"/>` +
    `<circle cx="300" cy="300" r="98" fill="#faf0d5" filter="url(#deep)"/>` +
    `<circle cx="300" cy="300" r="98" fill="url(#glass)"/>` +
    `<circle cx="300" cy="290" r="42" fill="#e5a224" opacity="0.78"/>` +
    dots(r, 44, 300, 300, 152, '#edb426', 4.5) + sprigs(r, 7, 300, 300, 42, '#447031', 20),

  10: (r) => // Roasted Cauliflower on porcelain
    porcelain() +
    `<path d="M158 330 C 178 238, 332 218, 442 270 C 462 350, 320 422, 158 330Z" fill="#e4cf9c" filter="url(#deep)"/>` +
    `<path d="M188 320 C 204 270, 320 254, 412 286" stroke="#8f5f24" stroke-width="18" fill="none" stroke-linecap="round" opacity="0.72"/>` +
    dots(r, 34, 300, 300, 155, '#7e4028', 6.5) + dots(r, 28, 300, 300, 155, '#a8162c', 5.5) +
    `<path d="M170 400 C 260 448, 380 448, 450 394" stroke="#5d8c32" stroke-width="10" stroke-linecap="round" fill="none" opacity="0.82"/>` +
    sprigs(r, 8, 300, 300, 120, '#3f682d', 22),

  11: () => // Smoked Old Fashioned
    `<circle cx="300" cy="300" r="268" fill="#241810" filter="url(#deep)"/><circle cx="300" cy="300" r="256" fill="none" stroke="#523a24" stroke-width="3"/>` +
    `<circle cx="300" cy="300" r="172" fill="#dfe6e6" opacity="0.32" filter="url(#soft)"/>` +
    `<circle cx="300" cy="300" r="160" fill="#9c5110"/><circle cx="300" cy="300" r="142" fill="#c26e19"/>` +
    `<rect x="236" y="236" width="128" height="128" rx="14" fill="#f4f8f8" opacity="0.52" transform="rotate(14 300 300)"/>` +
    `<rect x="244" y="244" width="112" height="112" rx="10" fill="none" stroke="#fff" stroke-opacity="0.7" stroke-width="3" transform="rotate(14 300 300)"/>` +
    `<path d="M170 250 A 150 150 0 0 1 300 150" stroke="#e47a1a" stroke-width="16" stroke-linecap="round" fill="none"/>` +
    `<circle cx="300" cy="300" r="172" fill="url(#glass)"/>`,

  12: (r) => // Aquavit Spritz
    `<circle cx="300" cy="300" r="268" fill="#221f1c" filter="url(#deep)"/><circle cx="300" cy="300" r="256" fill="none" stroke="#48433b" stroke-width="3"/>` +
    `<circle cx="300" cy="300" r="172" fill="#e8efe6" opacity="0.32"/>` +
    `<circle cx="300" cy="300" r="158" fill="#dfd072"/><circle cx="300" cy="300" r="140" fill="#eee398"/>` +
    `<path d="M300 300 m-100 0 a100 100 0 0 1 200 0 a100 100 0 0 1 -200 0 M300 300 m-60 0 a60 60 0 0 1 120 0 a60 60 0 0 1 -120 0" stroke="#7ea85e" stroke-width="16" fill="none" opacity="0.9"/>` +
    sprigs(r, 8, 300, 300, 60, '#447031', 26) + dots(r, 24, 300, 300, 130, '#fff', 3, 0.6) +
    `<circle cx="300" cy="300" r="172" fill="url(#glass)"/>`,
};

for (const [id, build] of Object.entries(recipes)) {
  const r = rng(Number(id) * 7919);
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 600 600" width="600" height="600">${defs}${build(r)}</svg>`;
  writeFileSync(join(OUT, `dish-${String(id).padStart(2, '0')}.svg`), svg);
}
console.log('Regenerated realistic stoneware/porcelain menu art in', OUT);
