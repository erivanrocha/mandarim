// Painel do adulto: progresso por perfil, apagar ou reiniciar perfil.

import { h, render, topBar, toast } from '../ui.js';
import { listCycles, loadCycle } from '../content.js';
import { getProfiles, deleteProfile, resetProfile, currentStreak, track, setUnlockAll } from '../storage.js';
import { browserVoiceAvailable } from '../audio.js';

let unlockedUntil = 0; // depois de responder a conta, fica aberto por 10 minutos

function gate(onPass) {
  const a = 10 + Math.floor(Math.random() * 40);
  const b = 10 + Math.floor(Math.random() * 40);
  const input = h('input', { class: 'big-input', type: 'number', inputmode: 'numeric', 'aria-label': 'Resposta' });
  const check = () => {
    if (Number(input.value) === a + b) {
      unlockedUntil = Date.now() + 10 * 60 * 1000;
      onPass();
    } else {
      toast('Resposta incorreta');
      input.value = '';
      input.focus();
    }
  };
  input.addEventListener('keydown', (e) => { if (e.key === 'Enter') check(); });
  render(
    h('section', { class: 'screen adult' },
      topBar({ back: '#/', title: 'Área dos adultos' }),
      h('p', {}, 'Para entrar, responda:'),
      h('p', { class: 'gate-q' }, `${a} + ${b} = ?`),
      input,
      h('button', { class: 'btn big primary', onclick: check }, 'Entrar'),
    ),
  );
  setTimeout(() => input.focus(), 50);
}

async function wordLookup() {
  const map = {};
  for (const c of listCycles()) {
    try {
      const data = await loadCycle(c.id);
      for (const it of data.itens || []) map[it.id] = it;
    } catch { /* ciclo ainda sem conteúdo */ }
  }
  return map;
}

function fmtDate(iso) {
  const [y, m, d] = iso.slice(0, 10).split('-');
  return `${d}/${m}/${y}`;
}

async function panel() {
  const words = await wordLookup();
  const profiles = getProfiles();
  const cycles = listCycles();

  const cards = profiles.map((p) => {
    const rows = cycles.map((c) => {
      const cp = p.cycles[c.id];
      const exams = cp && cp.exams ? cp.exams : [];
      const missions = cp && cp.missions ? Object.keys(cp.missions).length : 0;
      return h('tr', {},
        h('td', {}, `Ilha ${c.numero} – ${c.titulo}`),
        h('td', {}, cp && cp.passed ? '✅ concluído' : (missions ? `${missions} missão(ões)` : '—')),
        h('td', {}, exams.length ? exams.map((e) => `${e.score}%`).join(', ') : '—'),
      );
    });
    const wrong = Object.entries(p.wrong || {}).sort((a, b) => b[1] - a[1]).slice(0, 8);
    const wrongList = wrong.length
      ? h('ul', { class: 'wrong-list' }, ...wrong.map(([id, n]) => {
        const w = words[id];
        const label = w ? `${w.hanzi} (${w.pinyin}) – ${w.pt}` : id;
        return h('li', {}, `${label}: ${n} erro(s)`);
      }))
      : h('p', { class: 'muted' }, 'Nenhum erro registrado ainda.');
    const days = (p.studyDays || []).slice().sort();

    return h('article', { class: 'adult-card' },
      h('h2', {}, `${p.avatar} ${p.name}`),
      h('p', { class: 'muted' }, `${p.age} anos · Trilha ${track(p) === 'maiores' ? 'Maiores' : 'Pequenos'} · ⭐ ${p.stars} · 🪙 ${p.coins} · figurinhas: ${p.stickers.length}`),
      h('table', { class: 'tbl' },
        h('thead', {}, h('tr', {}, h('th', {}, 'Ciclo'), h('th', {}, 'Situação'), h('th', {}, 'Notas das provas'))),
        h('tbody', {}, ...rows)),
      h('h3', {}, 'Palavras que mais erra'),
      wrongList,
      h('h3', {}, 'Dias de estudo'),
      h('p', {}, `${days.length} dia(s) no total · sequência atual: ${currentStreak(p)} dia(s)`),
      days.length ? h('p', { class: 'muted small' }, 'Últimos: ' + days.slice(-10).map(fmtDate).join(', ')) : null,
      h('h3', {}, 'Modo de teste'),
      h('label', { class: 'switch' },
        h('input', {
          type: 'checkbox', checked: !!p.unlockAll,
          onchange: (e) => { setUnlockAll(p.id, e.target.checked); toast(e.target.checked ? 'Tudo liberado para teste' : 'Liberação de teste desligada'); },
        }),
        ' Liberar todas as ilhas, missões e provas (para o adulto testar)'),
      h('div', { class: 'row gap' },
        h('button', {
          class: 'btn warn',
          onclick: () => {
            if (confirm(`Reiniciar o perfil de ${p.name}? Todo o progresso será zerado (o nome e o avatar ficam).`)) {
              resetProfile(p.id); toast('Perfil reiniciado'); panel();
            }
          },
        }, '🔄 Reiniciar'),
        h('button', {
          class: 'btn danger',
          onclick: () => {
            if (confirm(`Apagar o perfil de ${p.name}? Isso não pode ser desfeito.`)) {
              deleteProfile(p.id); toast('Perfil apagado'); panel();
            }
          },
        }, '🗑️ Apagar'),
      ),
    );
  });

  const zh = browserVoiceAvailable('zh');
  const rec = !!(window.SpeechRecognition || window.webkitSpeechRecognition);
  render(
    h('section', { class: 'screen adult' },
      topBar({ back: '#/', title: 'Área dos adultos' }),
      cards.length ? cards : h('p', {}, 'Nenhum perfil criado ainda.'),
      h('article', { class: 'adult-card' },
        h('h2', {}, 'Este aparelho'),
        h('ul', {},
          h('li', {}, `Voz em chinês do navegador: ${zh ? 'disponível ✅' : 'não encontrada ⚠️'}`),
          h('li', {}, `Reconhecimento de voz (estrelas bônus): ${rec ? 'disponível ✅' : 'indisponível (o app funciona normalmente)'}`),
          h('li', {}, 'O progresso fica salvo somente neste aparelho e neste navegador.'),
        ),
      ),
    ),
  );
}

export function adultScreen() {
  if (Date.now() < unlockedUntil) panel();
  else gate(panel);
}
