// Tela de uma ilha: as 4 missões e a prova.

import { h, render, topBar, instructionBar, toast } from '../ui.js';
import { sfx, speakPt } from '../audio.js';
import { listCycles, cycleMeta, instruction } from '../content.js';
import { pandiSVG } from '../pandi.js';
import { getActiveProfile, isCycleOpen, isMissionOpen, missionStars, MISSIONS, isCyclePassed } from '../storage.js';
import { statusBar } from './map.js';

export const MISSION_INFO = {
  ouvir: { n: 1, icon: '👂', name: 'Ouvir' },
  reconhecer: { n: 2, icon: '👆', name: 'Reconhecer' },
  repetir: { n: 3, icon: '🎤', name: 'Repetir' },
  usar: { n: 4, icon: '💬', name: 'Usar' },
};

export function starsText(n, max = 3) {
  return '★'.repeat(n) + '☆'.repeat(Math.max(0, max - n));
}

export function islandScreen(cycleId) {
  const profile = getActiveProfile();
  if (!profile) { location.hash = '#/'; return; }
  const cycles = listCycles();
  const index = cycles.findIndex((c) => c.id === cycleId);
  const meta = cycleMeta(cycleId);
  if (!meta || !isCycleOpen(profile, cycles, index)) { location.hash = '#/mapa'; return; }

  const buttons = MISSIONS.map((m) => {
    const info = MISSION_INFO[m];
    const open = isMissionOpen(profile, cycleId, m);
    const stars = missionStars(profile, cycleId, m);
    return h('button', {
      class: 'mission-btn' + (open ? '' : ' locked') + (stars ? ' done' : ''),
      onclick: () => {
        if (!open) { sfx.wrong(); speakPt('missao-trancada', instruction('missao-trancada')); toast('🔒 Termine a missão anterior!'); return; }
        sfx.tap();
        location.hash = `#/missao/${cycleId}/${m}`;
      },
    },
    h('span', { class: 'mnum' }, String(info.n)),
    h('span', { class: 'micon' }, open ? info.icon : '🔒'),
    h('span', { class: 'mname' }, info.name),
    h('span', { class: 'mstars' }, starsText(stars)));
  });

  const allDone = MISSIONS.every((m) => missionStars(profile, cycleId, m) > 0);
  const examOpen = allDone || !!profile.unlockAll;
  const passed = isCyclePassed(profile, cycleId);
  const exam = h('button', {
    class: 'mission-btn exam' + (examOpen ? '' : ' locked') + (passed ? ' done' : ''),
    onclick: () => {
      if (!examOpen) { sfx.wrong(); speakPt('prova-trancada', instruction('prova-trancada')); toast('🔒 Complete as 4 missões!'); return; }
      sfx.tap();
      location.hash = `#/prova/${cycleId}`;
    },
  },
  h('span', { class: 'mnum' }, '★'),
  h('span', { class: 'micon' }, examOpen ? '📝' : '🔒'),
  h('span', { class: 'mname' }, 'Prova'),
  h('span', { class: 'mstars' }, passed ? '✅' : ''));

  render(
    h('section', { class: 'screen island-screen', style: `--ilha:${meta.ilha.cor}` },
      statusBar(profile),
      topBar({ back: '#/mapa', title: `${meta.ilha.emoji} ${meta.ilha.nome}` }),
      h('div', { class: 'hero small', html: pandiSVG({ size: 110, equipped: profile.equipped }) }),
      instructionBar('ilha'),
      h('div', { class: 'mission-list' }, ...buttons, exam),
    ),
  );
}
