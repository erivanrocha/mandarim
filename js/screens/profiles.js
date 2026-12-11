// Tela inicial (escolher perfil) e criação de perfil.

import { h, render, instructionBar, topBar } from '../ui.js';
import { sfx } from '../audio.js';
import { pandiSVG } from '../pandi.js';
import { getProfiles, createProfile, setActiveProfile, trackForAge } from '../storage.js';

export const AVATARS = ['🐱', '🐶', '🐰', '🦊', '🐸', '🐵', '🐯', '🐨', '🐧', '🦄', '🐢', '🦁'];

export function profilesScreen() {
  const profiles = getProfiles();
  const list = h('div', { class: 'profile-grid' },
    ...profiles.map((p) => h('button', {
      class: 'profile-card',
      onclick: () => { sfx.tap(); setActiveProfile(p.id); location.hash = '#/mapa'; },
    }, h('span', { class: 'avatar' }, p.avatar), h('span', { class: 'pname' }, p.name))),
    h('button', {
      class: 'profile-card add',
      'aria-label': 'Criar perfil novo',
      onclick: () => { sfx.tap(); location.hash = '#/novo'; },
    }, h('span', { class: 'avatar' }, '➕'), h('span', { class: 'pname' }, 'Novo')),
  );

  render(
    h('section', { class: 'screen home' },
      h('div', { class: 'hero', html: pandiSVG({ size: 150, mood: 'feliz' }) }),
      h('h1', { class: 'app-title' }, 'Ilhas do Mandarim'),
      instructionBar(profiles.length ? 'boas-vindas' : 'boas-vindas-vazio'),
      list,
      h('button', {
        class: 'adult-link',
        onclick: () => { location.hash = '#/adulto'; },
      }, '⚙️ Área dos adultos'),
    ),
  );
}

export function newProfileScreen() {
  const data = { name: '', age: null, avatar: null };
  let step = 0;

  const draw = () => {
    let body;
    if (step === 0) {
      const input = h('input', {
        class: 'big-input', type: 'text', maxlength: '20', autocomplete: 'off',
        placeholder: 'Nome', value: data.name, 'aria-label': 'Nome',
      });
      const next = () => {
        data.name = input.value.trim();
        if (!data.name) { input.focus(); return; }
        sfx.tap(); step = 1; draw();
      };
      input.addEventListener('keydown', (e) => { if (e.key === 'Enter') next(); });
      body = [instructionBar('novo-nome'), input, h('button', { class: 'btn big primary', onclick: next }, 'Próximo ➡️')];
      setTimeout(() => input.focus(), 50);
    } else if (step === 1) {
      const ages = [4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14];
      body = [
        instructionBar('novo-idade'),
        h('div', { class: 'age-grid' }, ...ages.map((a) => h('button', {
          class: 'age-btn' + (data.age === a ? ' sel' : ''),
          onclick: () => { sfx.tap(); data.age = a; step = 2; draw(); },
        }, String(a)))),
      ];
    } else {
      body = [
        instructionBar('novo-avatar'),
        h('div', { class: 'avatar-grid' }, ...AVATARS.map((av) => h('button', {
          class: 'avatar-btn', 'aria-label': 'Avatar ' + av,
          onclick: () => {
            sfx.right();
            data.avatar = av;
            createProfile(data);
            location.hash = '#/mapa';
          },
        }, av))),
        h('p', { class: 'hint' }, `Trilha: ${trackForAge(data.age) === 'maiores' ? 'Maiores (com pinyin a partir da Ilha 2)' : 'Pequenos (só áudio e imagens)'}`),
      ];
    }
    render(
      h('section', { class: 'screen' },
        topBar({ back: step === 0 ? '#/' : null, title: 'Novo perfil' }),
        h('div', { class: 'steps' }, ...[0, 1, 2].map((i) => h('i', { class: i <= step ? 'on' : '' }))),
        ...body,
        step > 0 ? h('button', { class: 'btn ghost', onclick: () => { step -= 1; draw(); } }, '⬅️ Voltar') : null,
      ),
    );
  };
  draw();
}
