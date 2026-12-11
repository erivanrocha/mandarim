// Ajudantes de interface: criação de elementos, botões de instrução falada,
// cores e desenhos dos tons, confete.

import { speakPt, sfx } from './audio.js';
import { instruction } from './content.js';

export function h(tag, attrs = {}, ...children) {
  const el = document.createElement(tag);
  for (const [k, v] of Object.entries(attrs || {})) {
    if (v == null || v === false) continue;
    if (k === 'class') el.className = v;
    else if (k === 'html') el.innerHTML = v;
    else if (k.startsWith('on') && typeof v === 'function') el.addEventListener(k.slice(2).toLowerCase(), v);
    else el.setAttribute(k, v === true ? '' : v);
  }
  for (const c of children.flat()) {
    if (c == null || c === false) continue;
    el.append(c instanceof Node ? c : document.createTextNode(String(c)));
  }
  return el;
}

export function render(...nodes) {
  const app = document.getElementById('app');
  app.replaceChildren(...nodes);
  window.scrollTo(0, 0);
}

export function toast(msg, ms = 2200) {
  const t = document.getElementById('toast');
  t.textContent = msg;
  t.hidden = false;
  clearTimeout(toast._t);
  toast._t = setTimeout(() => { t.hidden = true; }, ms);
}

// Botão grande de "ouvir a instrução" (alto-falante) + texto curto.
// id = chave em content/instrucoes-pt.json
export function instructionBar(id, { auto = true } = {}) {
  const text = instruction(id);
  const btn = h('button', {
    class: 'btn-icon btn-instr',
    'aria-label': 'Ouvir a instrução',
    onclick: () => speakPt(id, text),
  }, '🔊');
  if (auto) setTimeout(() => speakPt(id, text), 350);
  return h('div', { class: 'instr' }, btn, h('p', {}, text));
}

export function topBar({ back, title, right } = {}) {
  return h('header', { class: 'topbar' },
    back ? h('button', { class: 'btn-icon', 'aria-label': 'Voltar', onclick: () => { sfx.tap(); location.hash = back; } }, '⬅️') : h('span'),
    h('h1', {}, title || ''),
    right || h('span'),
  );
}

// ---------- Tons ----------
export const TONES = {
  1: { name: '1º tom', color: 'var(--t1)', hex: '#E5484D', move: 'reto', path: 'M10 14 L90 14' },
  2: { name: '2º tom', color: 'var(--t2)', hex: '#F59E0B', move: 'sobe', path: 'M10 46 L90 10' },
  3: { name: '3º tom', color: 'var(--t3)', hex: '#22A06B', move: 'desce e sobe', path: 'M10 24 Q45 72 90 10' },
  4: { name: '4º tom', color: 'var(--t4)', hex: '#3B82F6', move: 'cai', path: 'M10 10 L90 46' },
  0: { name: 'tom neutro', color: 'var(--t0)', hex: '#8A8A8A', move: 'leve e curto', path: '' },
};

// Desenho do "movimento" do tom (uma linha com seta), na cor do tom.
export function toneGlyph(tone, size = 64) {
  const t = TONES[tone] || TONES[0];
  const id = 'arr' + tone + Math.random().toString(36).slice(2, 6);
  const body = tone === 0 || !t.path
    ? `<circle cx="50" cy="30" r="10" fill="${t.hex}"/>`
    : `<defs><marker id="${id}" viewBox="0 0 10 10" refX="5" refY="5" markerWidth="4" markerHeight="4" orient="auto-start-reverse">
         <path d="M0 0 L10 5 L0 10 z" fill="${t.hex}"/></marker></defs>
       <path d="${t.path}" fill="none" stroke="${t.hex}" stroke-width="9" stroke-linecap="round" marker-end="url(#${id})"/>`;
  const span = document.createElement('span');
  span.className = 'tone-glyph';
  span.innerHTML = `<svg viewBox="0 0 100 56" width="${size}" height="${size * 0.56}" role="img" aria-label="${t.name}: ${t.move}">${body}</svg>`;
  return span;
}

// ---------- Comemoração ----------
export function confetti(n = 40) {
  const layer = h('div', { class: 'confetti', 'aria-hidden': 'true' });
  const colors = ['#E5484D', '#F59E0B', '#22A06B', '#3B82F6', '#FF6B9A', '#FFD23F'];
  for (let i = 0; i < n; i++) {
    const p = h('i');
    p.style.left = Math.random() * 100 + 'vw';
    p.style.background = colors[i % colors.length];
    p.style.animationDelay = Math.random() * 0.4 + 's';
    p.style.animationDuration = 1.2 + Math.random() * 1.2 + 's';
    p.style.transform = `rotate(${Math.random() * 360}deg)`;
    layer.append(p);
  }
  document.body.append(layer);
  setTimeout(() => layer.remove(), 3000);
}

export function shuffle(arr) {
  const a = arr.slice();
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

export function sample(arr, n) {
  return shuffle(arr).slice(0, n);
}

// ---------- Controle de tela ativa ----------
// Cada troca de tela aumenta o contador; tarefas atrasadas (setTimeout, áudio)
// conferem se a tela delas ainda é a atual antes de agir.
let screenGen = 0;
export function nextScreen() { screenGen++; }
export function screenGuard() {
  const g = screenGen;
  return () => g === screenGen;
}

export function wait(ms) {
  return new Promise((r) => setTimeout(r, ms));
}
