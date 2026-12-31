// ui/region.js
// The map with the six places on it, each a button. They're a part of Romania,
// so the rest of the country is there as well, fading to the south and the east. Used to say where somebody
// is from, and to see what's been won.

import { corn, h } from '../dom.js';
import { T } from '../text.js';
import { COUNTRY, OLT, OTHERS, PEAKS, REGIONS, RIVERS, SHADES, SIZE, SPOTS, TREES } from '../map.js';

const NS = 'http://www.w3.org/2000/svg';
const draw = (tag, attributes, ...children) => {
  const el = document.createElementNS(NS, tag);
  Object.entries(attributes).forEach(([name, value]) => el.setAttribute(name, value));
  el.append(...children);
  return el;
};

function fade(name, along) {
  return [
    draw('linearGradient', { id: `to-${name}`, ...along }, draw('stop', { offset: 0, 'stop-color': '#fff' }), draw('stop', { offset: 1, 'stop-color': '#000' })),
    draw('mask', { id: `fade-${name}`, maskUnits: 'userSpaceOnUse', x: 0, y: 0, width: SIZE[0], height: SIZE[1] }, draw('rect', { width: SIZE[0], height: SIZE[1], fill: `url(#to-${name})` })),
  ];
}

// Small drawings, as on old maps, where there's room between the faces.
const SMALL = { biserica: [36, 15, 6.5], oi: [66.5, 27, 8.5], cetate: [47, 61, 9], car: [9.5, 83, 11] }; // from the left, from the top, how wide, in percent
// Moldova runs along the mountains, where there's more room downwards than across.
const BESIDE = { bucovina: [858, 128], moldova: [918, 300, 66], muntenia: [812, 742], oltenia: [512, 742] };
const compass = () => h('div', { class: 'compass', 'aria-hidden': 'true' }, h('img', { src: 'images/harta/busola.webp', alt: '', draggable: 'false' }), T.map.winds.map((letter) => h('span', {}, letter)));

// The whole country, small, in a frame with a towel over it, as pictures were
// hung in the good room, with what the map below shows of it.
const wholeCountry = (ids) => h('div', { class: 'draped', 'aria-hidden': 'true' }, h('div', { class: 'inset' }, draw('svg', { viewBox: '-110 -80 1610 1130' },
  draw('path', { class: 'all', d: COUNTRY }),
  draw('g', { class: 'here' }, ...ids.map((id) => draw('path', { d: REGIONS[id] }))),
  draw('path', { class: 'edge', d: COUNTRY }),
  // The part of it that the large map shows.
  draw('path', { class: 'seen', 'fill-rule': 'evenodd', d: `M-110 -80h1610v1130h-1610zM-18 -10h${SIZE[0] + 18}v${SIZE[1] + 20}h${-SIZE[0] - 18}z` }))),
  h('img', { src: 'images/harta/stergar.webp', alt: '', width: 660, height: 430, draggable: 'false' }));

// place(id) -> { picture, name, wins, of, spoken, won, onclick }
export function regionMap(ids, place) {
  const places = ids.map((id) => [id, place(id)]);
  const svg = draw('svg', { viewBox: `0 0 ${SIZE.join(' ')}`, 'aria-hidden': 'true' },
    draw('defs', {}, ...ids.map((id) => draw('clipPath', { id: `in-${id}` }, draw('path', { d: REGIONS[id] }))),
      draw('clipPath', { id: 'in-country' }, draw('path', { d: COUNTRY })),
      ...fade('south', { x1: 0, y1: 0.68, x2: 0, y2: 1 }), ...fade('east', { x1: 0.8, y1: 0, x2: 1, y2: 0 })),
    // One mask inside the other, since each fades one way.
    draw('g', { mask: 'url(#fade-south)' }, draw('g', { mask: 'url(#fade-east)' },
      draw('path', { class: 'land', d: COUNTRY }),
      draw('path', { class: 'land-rim', d: COUNTRY, 'clip-path': 'url(#in-country)' }),
      draw('path', { class: 'old-border', d: OTHERS }),
      draw('path', { class: 'river', d: RIVERS }),
      draw('path', { class: 'river olt', d: OLT }),
      draw('path', { class: 'frontier', d: COUNTRY }))),
    // The old lands next to them, written small: nobody plays there.
    ...Object.entries(BESIDE).map(([id, [x, y, turn = 0]]) => draw('text', { class: 'land-name', x, y, transform: `rotate(${turn} ${x} ${y})` }, T.map.beside[id])),
    ...places.map(([id, { won }]) => draw('g', { class: `region of-${id}${won ? ' won' : ''}` },
      draw('path', { class: 'wash', d: REGIONS[id] }),
      // Old maps were painted darker along the border, on the inside.
      draw('path', { class: 'rim', d: REGIONS[id], 'clip-path': `url(#in-${id})` }))),
    ...ids.map((id) => draw('path', { class: 'border', d: REGIONS[id] })),
    draw('path', { class: 'tree', d: TREES }),
    ...PEAKS.map((d) => draw('path', { class: 'peak', d })),
    draw('path', { class: 'shade', d: SHADES }));
  // The country first, with its own small map, then what the coloured ones make
  // together: the title of the map below.
  const spread = (cls, name) => h('div', { class: cls, 'aria-hidden': 'true' }, [...name].map((letter) => h('span', {}, letter)));
  return h('figure', { class: 'country' }, h('div', { class: 'names-over' }, wholeCountry(ids), h('div', {}, spread('whole', T.map.country), spread('broad', T.map.broad))), h('div', { class: 'region-map', style: `aspect-ratio: ${SIZE.join(' / ')}` }, svg, compass(),
    Object.entries(SMALL).map(([name, [x, y, wide]]) => h('img', { class: 'small-one', src: `images/harta/${name}.webp`, alt: '', draggable: 'false', style: `left: ${x}%; top: ${y}%; width: ${wide}%` })),
    places.map(([id, { picture, name, wins, of, spoken, won, onclick }]) => h('button', {
      type: 'button', class: `spot${won ? ' won' : ''}`, style: `left: ${SPOTS[id][0]}%; top: ${SPOTS[id][1]}%`, 'aria-label': spoken, onclick,
    }, h('img', { class: 'face-of', src: picture, alt: '', draggable: 'false' }),
    of && h('span', { class: 'kernels' }, Array.from({ length: of }, (_, i) => { const one = corn(); one.alt = ''; if (i >= wins) one.classList.add('due'); return one; })),
    h('b', {}, name.replace(' ', '\n'))))),
  h('figcaption', {}, h('small', { class: 'guide' }, T.map.guide)));
}
