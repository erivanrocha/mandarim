// Mapa das ilhas. Cada ilha é um ciclo; a seguinte abre quando a criança passa na prova.

import { h, render, instructionBar, toast } from '../ui.js';
import { sfx, speakPt } from '../audio.js';
import { listCycles } from '../content.js';
import { getActiveProfile, isCyclePassed, currentStreak } from '../storage.js';
import { instruction } from '../content.js';

export function isUnlocked(profile, index) {
  const cycles = listCycles();
  return index === 0 || isCyclePassed(profile, cycles[index - 1].id);
}

export function statusBar(profile) {
  const streak = currentStreak(profile);
  return h('div', { class: 'status' },
    h('button', { class: 'me', 'aria-label': 'Trocar de perfil', onclick: () => { location.hash = '#/'; } },
      h('span', { class: 'avatar sm' }, profile.avatar), h('span', {}, profile.name)),
    h('span', { class: 'chip', title: 'Estrelas' }, '⭐ ', String(profile.stars)),
    h('span', { class: 'chip', title: 'Moedas' }, '🪙 ', String(profile.coins)),
    h('span', { class: 'chip', title: 'Dias seguidos' }, '🔥 ', String(streak)),
  );
}

export function mapScreen() {
  const profile = getActiveProfile();
  if (!profile) { location.hash = '#/'; return; }
  const cycles = listCycles();

  const islands = cycles.map((c, i) => {
    const open = isUnlocked(profile, i);
    const done = isCyclePassed(profile, c.id);
    return h('div', { class: 'island-row ' + (i % 2 ? 'right' : 'left') },
      h('button', {
        class: 'island' + (open ? '' : ' locked') + (done ? ' done' : ''),
        style: `--ilha:${c.ilha.cor}`,
        'aria-label': `${c.ilha.nome}${open ? '' : ' (trancada)'}`,
        onclick: () => {
          if (!open) {
            sfx.wrong();
            speakPt('ilha-trancada', instruction('ilha-trancada'));
            toast('🔒 Passe na prova da ilha anterior!');
            return;
          }
          sfx.tap();
          location.hash = '#/ilha/' + c.id;
        },
      },
      h('span', { class: 'island-emoji' }, open ? c.ilha.emoji : '🔒'),
      done ? h('span', { class: 'badge' }, '✅') : null),
      h('div', { class: 'island-label' }, h('b', {}, `Ilha ${c.numero}`), h('span', {}, c.ilha.nome)),
    );
  });

  render(
    h('section', { class: 'screen map' },
      statusBar(profile),
      instructionBar('mapa'),
      h('div', { class: 'sea' }, ...islands),
      h('nav', { class: 'map-nav' },
        h('button', { class: 'btn nav-btn', onclick: () => { location.hash = '#/loja'; } }, '🛍️', h('small', {}, 'Lojinha')),
        h('button', { class: 'btn nav-btn', onclick: () => { location.hash = '#/album'; } }, '📒', h('small', {}, 'Álbum')),
      ),
    ),
  );
}
