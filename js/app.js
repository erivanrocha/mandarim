// Ponto de entrada: carrega conteúdo e áudio, e troca de tela conforme o endereço (#/...).

import { initContent } from './content.js';
import { initAudio, stopAll, unlockAudioOnFirstTouch } from './audio.js';
import { h, render, topBar, nextScreen } from './ui.js';
import { releaseMic } from './voice.js';
import { pandiSVG } from './pandi.js';
import { profilesScreen, newProfileScreen } from './screens/profiles.js';
import { mapScreen } from './screens/map.js';
import { adultScreen } from './screens/adult.js';
import { islandScreen } from './screens/island.js';
import { runMission } from './screens/missions.js';

function comingSoon(title, back = '#/mapa') {
  render(
    h('section', { class: 'screen' },
      topBar({ back, title }),
      h('div', { class: 'hero', html: pandiSVG({ size: 140, mood: 'pensando' }) }),
      h('p', { class: 'center' }, 'O Pandi ainda está construindo esta parte. Volte logo! 🛠️'),
    ),
  );
}

const routes = [
  [/^#?\/?$/, () => profilesScreen()],
  [/^#\/novo$/, () => newProfileScreen()],
  [/^#\/mapa$/, () => mapScreen()],
  [/^#\/adulto$/, () => adultScreen()],
  [/^#\/ilha\/(\w+)$/, (c) => islandScreen(c)],
  [/^#\/missao\/(\w+)\/(\w+)$/, (c, m) => runMission(c, m)],
  [/^#\/prova\/(\w+)$/, (c) => comingSoon('Prova', `#/ilha/${c}`)],
  [/^#\/loja$/, () => comingSoon('Lojinha')],
  [/^#\/album$/, () => comingSoon('Álbum')],
];

function route() {
  stopAll();
  releaseMic();
  nextScreen();
  document.getElementById('toast').hidden = true;
  document.querySelectorAll('.confetti').forEach((c) => c.remove());
  const hash = location.hash || '#/';
  for (const [re, fn] of routes) {
    const m = hash.match(re);
    if (m) { fn(...m.slice(1)); return; }
  }
  location.hash = '#/';
}

async function start() {
  try {
    await Promise.all([initContent(), initAudio()]);
  } catch (e) {
    render(h('p', { class: 'center' }, 'Não consegui carregar o conteúdo. Verifique a internet e recarregue a página.'));
    console.error(e);
    return;
  }
  unlockAudioOnFirstTouch();
  window.addEventListener('hashchange', route);
  route();
}

if ('serviceWorker' in navigator) {
  window.addEventListener('load', () => {
    navigator.serviceWorker.register('sw.js').catch((e) => console.warn('SW', e));
  });
}

start();
