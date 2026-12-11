// Ajudantes para mostrar e tocar os itens do conteúdo.

import { h, toneGlyph, TONES } from './ui.js';
import { speakZh } from './audio.js';
import { track } from './storage.js';

const TONE_MARKS = {
  1: 'āēīōūǖĀĒĪŌŪǕ', 2: 'áéíóúǘÁÉÍÓÚǗ', 3: 'ǎěǐǒǔǚǍĚǏǑǓǙ', 4: 'àèìòùǜÀÈÌÒÙǛ',
};

export function toneOf(syllable) {
  for (const [t, marks] of Object.entries(TONE_MARKS)) {
    if ([...syllable].some((c) => marks.includes(c))) return Number(t);
  }
  return 0;
}

export function tonesOf(item) {
  return item.silabas.map(toneOf);
}

export function itemMap(cycle) {
  const m = new Map();
  for (const it of cycle.itens) m.set(it.id, it);
  return m;
}

// Mostrar pinyin? Só na Trilha Maiores, nos ciclos marcados com pinyinMaiores.
export function showPinyin(profile, cycle) {
  return track(profile) === 'maiores' && !!cycle.pinyinMaiores;
}

export function playItem(item, opts) {
  return speakZh(item.id, item.hanzi, opts);
}

// Figura do item: emoji, quantidade de maçãs (números) ou bolo com idade.
export function itemVisual(item, size = 'lg') {
  if (item.idade) {
    return h('div', { class: `visual ${size} cake` }, h('span', { class: 'emo' }, '🎂'), h('b', { class: 'cake-n' }, String(item.idade)));
  }
  if (item.numero) {
    const apples = h('div', { class: 'apples n' + item.numero }, ...Array.from({ length: item.numero }, () => h('span', {}, '🍎')));
    return h('div', { class: `visual ${size} num` }, h('b', { class: 'digit' }, String(item.numero)), apples);
  }
  return h('div', { class: `visual ${size}` }, h('span', { class: 'emo' }, item.img || '❓'));
}

// Fileira com o desenho do tom de cada sílaba.
export function toneRow(item, size = 54) {
  return h('div', { class: 'tone-row', 'aria-label': 'Tons' }, ...tonesOf(item).map((t) => toneGlyph(t, size)));
}

// Pinyin colorido (uma cor por tom).
export function pinyinLine(item) {
  // Distribui as sílabas sobre o texto exibido, mantendo espaços e pontuação.
  const out = [];
  let rest = item.pinyin;
  for (const syl of item.silabas) {
    const idx = rest.toLowerCase().indexOf(syl.toLowerCase());
    if (idx < 0) { out.push(document.createTextNode(rest)); rest = ''; break; }
    if (idx > 0) out.push(document.createTextNode(rest.slice(0, idx)));
    const t = toneOf(syl);
    out.push(h('span', { style: `color:${(TONES[t] || TONES[0]).hex}` }, rest.slice(idx, idx + syl.length)));
    rest = rest.slice(idx + syl.length);
  }
  if (rest) out.push(document.createTextNode(rest));
  return h('p', { class: 'pinyin' }, ...out);
}

// Cartão completo de um item (figura + tons + pinyin opcional).
export function itemCard(item, { profile, cycle, meaning = true } = {}) {
  return h('div', { class: 'item-card' },
    itemVisual(item),
    toneRow(item, item.silabas.length <= 2 ? 96 : 66),
    profile && cycle && showPinyin(profile, cycle) ? pinyinLine(item) : null,
    meaning ? h('p', { class: 'meaning' }, item.pt) : null,
  );
}
