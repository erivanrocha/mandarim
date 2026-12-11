// As 4 missões de cada ilha: Ouvir, Reconhecer, Repetir e Usar.
// Os exercícios são sorteados do banco do arquivo do ciclo a cada vez.

import { h, render, topBar, instructionBar, toast, toneGlyph, TONES, confetti, shuffle, sample, screenGuard, nextScreen, wait } from '../ui.js';
import { sfx, speakPt, playBlob, stopAll } from '../audio.js';
import { loadCycle, cycleMeta, instruction, listCycles } from '../content.js';
import { pandiSVG } from '../pandi.js';
import { getActiveProfile, isMissionOpen, isCycleOpen, finishMission, recordWrong, track, MISSIONS } from '../storage.js';
import { itemMap, itemCard, itemVisual, toneRow, pinyinLine, showPinyin, playItem } from '../lesson.js';
import { canRecord, startRecording, canRecognize, recognize } from '../voice.js';
import { MISSION_INFO, starsText } from './island.js';

// ---------- Moldura comum ----------
function frame(ctx, { step, total, instr, autoInstr = false, body }) {
  const info = MISSION_INFO[ctx.mission];
  const dots = total ? h('div', { class: 'progress' }, ...Array.from({ length: total }, (_, i) =>
    h('i', { class: i < step ? 'on' : (i === step ? 'cur' : '') }))) : null;
  render(
    h('section', { class: 'screen mission', style: `--ilha:${ctx.meta.ilha.cor}` },
      topBar({ back: `#/ilha/${ctx.cycle.id}`, title: `${info.icon} ${info.name}` }),
      dots,
      instr ? instructionBar(instr, { auto: autoInstr }) : null,
      ...[].concat(body),
    ),
  );
}

function starsFromRatio(r) {
  if (r >= 0.85) return 3;
  if (r >= 0.6) return 2;
  return 1;
}

function optionCount(ctx, available) {
  return Math.min(track(ctx.profile) === 'maiores' ? 4 : 3, available);
}

// ---------- Tela de resultado ----------
function resultScreen(ctx, stars, bonus = 0) {
  const coins = finishMission(ctx.profile.id, ctx.cycle.id, ctx.mission, stars, bonus);
  const profile = getActiveProfile();
  sfx.win();
  confetti();
  setTimeout(() => speakPt('fim-missao', instruction('fim-missao')), 700);
  const nextMission = MISSIONS[MISSIONS.indexOf(ctx.mission) + 1];
  render(
    h('section', { class: 'screen result' },
      h('div', { class: 'hero', html: pandiSVG({ size: 170, mood: 'festa', equipped: profile.equipped }) }),
      h('h1', { class: 'center' }, 'Missão completa!'),
      h('p', { class: 'big-stars', 'aria-label': `${stars} estrelas` }, starsText(stars)),
      bonus ? h('p', { class: 'center bonus-line' }, `+ ${bonus} ⭐ bônus de fala!`) : null,
      h('p', { class: 'center coins-line' }, `+ ${coins} 🪙`),
      nextMission
        ? h('button', { class: 'btn big primary', onclick: () => { location.hash = `#/missao/${ctx.cycle.id}/${nextMission}`; } },
          `Próxima: ${MISSION_INFO[nextMission].icon} ${MISSION_INFO[nextMission].name} ➡️`)
        : h('button', { class: 'btn big primary', onclick: () => { location.hash = `#/ilha/${ctx.cycle.id}`; } }, 'Voltar para a ilha 🏝️'),
      h('button', { class: 'btn big', onclick: () => runMission(ctx.cycle.id, ctx.mission) }, '🔁 Jogar de novo'),
      nextMission ? h('button', { class: 'btn ghost', onclick: () => { location.hash = `#/ilha/${ctx.cycle.id}`; } }, 'Voltar para a ilha') : null,
    ),
  );
}

// ---------- 1. OUVIR ----------
function ouvir(ctx) {
  const cfg = ctx.cycle.missoes.ouvir;
  const intro = (cfg.introTons || []).map((t) => ({ ...t, tipo: 'tom' }));
  const ids = cfg.ordemFixa ? cfg.itens : shuffle(cfg.itens);
  const cards = [...intro, ...ids.map((id) => ({ tipo: 'item', item: id }))];
  let i = 0;

  const show = () => {
    const alive = screenGuard();
    const c = cards[i];
    const item = ctx.items.get(c.item);
    let main;
    if (c.tipo === 'tom') {
      const t = TONES[c.tom];
      main = h('div', { class: 'item-card tone-intro', style: `--tom:${t.hex}` },
        h('div', { class: 'tone-big' }, toneGlyph(c.tom, 200)),
        h('h2', { style: `color:${t.hex}` }, `${t.name}: ${t.move}`),
        itemVisual(item, 'md'));
      (async () => {
        await wait(300);
        if (!alive()) return;
        await speakPt(c.instrucao, instruction(c.instrucao));
        if (alive()) { await wait(250); if (alive()) playItem(item); }
      })();
    } else {
      main = itemCard(item, { profile: ctx.profile, cycle: ctx.cycle });
      setTimeout(() => { if (alive()) playItem(item); }, i === 0 && !intro.length ? 2600 : 350);
    }
    const last = i === cards.length - 1;
    frame(ctx, {
      step: i, total: cards.length, instr: 'm-ouvir', autoInstr: i === 0 && !intro.length,
      body: [
        main,
        h('div', { class: 'row center-row gap' },
          h('button', { class: 'btn-icon xl', 'aria-label': 'Ouvir de novo', onclick: () => playItem(item) }, '🔊'),
          h('button', { class: 'btn-icon xl', 'aria-label': 'Ouvir devagar', onclick: () => playItem(item, { slow: true }) }, '🐢'),
          h('button', { class: 'btn-icon xl', 'aria-label': 'Ouvir em português', onclick: () => speakPt(null, item.pt) }, '🇧🇷'),
        ),
        h('div', { class: 'row nav-row' },
          h('button', { class: 'btn big', disabled: i === 0, onclick: () => { i--; show(); } }, '⬅️'),
          h('button', {
            class: 'btn big primary',
            onclick: () => {
              sfx.tap();
              if (last) resultScreen(ctx, 3);
              else { i++; show(); }
            },
          }, last ? 'Terminar ✅' : '➡️'),
        ),
      ],
    });
  };
  show();
}

// ---------- 2. RECONHECER ----------
function buildQuestions(ctx) {
  const cfg = ctx.cycle.missoes.reconhecer;
  const qs = [];
  const pools = cfg.tipos.map((t) => ({ t, queue: shuffle(t.itens) }));
  for (let r = 0; r < cfg.rodadas; r++) {
    const p = pools[r % pools.length];
    if (!p.queue.length) p.queue = shuffle(p.t.itens);
    const target = p.queue.pop();
    qs.push({ tipo: p.t.tipo, target, cfg: p.t });
  }
  return shuffle(qs);
}

function reconhecer(ctx) {
  const qs = buildQuestions(ctx);
  let i = 0;
  let firstTry = 0;

  const show = () => {
    const alive = screenGuard();
    const q = qs[i];
    const target = ctx.items.get(q.target);
    let missed = false;
    let locked = false;
    let options;
    if (q.tipo === 'tom') {
      const tone = toneRowTone(target);
      const all = [1, 2, 3, 4];
      const n = optionCount(ctx, 4);
      const others = shuffle(all.filter((t) => t !== tone)).slice(0, n - 1);
      options = shuffle([tone, ...others]).map((t) => ({ key: t, correct: t === tone, el: () => h('div', { class: 'tone-opt' }, toneGlyph(t, 110)) }));
    } else {
      const pool = q.cfg.itens.filter((id) => id !== q.target);
      const partner = (q.cfg.pares || []).find((p) => p.includes(q.target));
      const n = optionCount(ctx, pool.length + 1);
      const distractors = [];
      if (partner) partner.filter((id) => id !== q.target).forEach((id) => distractors.push(id));
      for (const id of shuffle(pool)) {
        if (distractors.length >= n - 1) break;
        const it = ctx.items.get(id);
        if (!distractors.includes(id) && it.img !== target.img) distractors.push(id);
      }
      options = shuffle([q.target, ...distractors.slice(0, n - 1)]).map((id) => ({
        key: id, correct: id === q.target, el: () => itemVisual(ctx.items.get(id), 'md'),
      }));
    }

    const play = () => playItem(target);
    const grid = h('div', { class: 'options n' + options.length },
      ...options.map((o) => {
        const b = h('button', {
          class: 'option',
          onclick: async () => {
            if (locked) return;
            if (o.correct) {
              locked = true;
              b.classList.add('right');
              sfx.right();
              if (!missed) firstTry++;
              await wait(900);
              if (!alive()) return;
              i++;
              if (i >= qs.length) resultScreen(ctx, starsFromRatio(firstTry / qs.length));
              else show();
            } else {
              b.classList.add('wrong');
              sfx.wrong();
              if (!missed) { missed = true; recordWrong(ctx.profile.id, q.target); }
              setTimeout(() => { b.classList.remove('wrong'); if (alive()) play(); }, 700);
            }
          },
        }, o.el());
        return b;
      }));

    frame(ctx, {
      step: i, total: qs.length, instr: q.tipo === 'tom' ? 'm-reconhecer-tom' : 'm-reconhecer', autoInstr: i === 0,
      body: [
        h('div', { class: 'listen-box' },
          h('button', { class: 'btn-icon huge', 'aria-label': 'Ouvir', onclick: play }, '🔊'),
          h('button', { class: 'btn-icon', 'aria-label': 'Ouvir devagar', onclick: () => playItem(target, { slow: true }) }, '🐢')),
        grid,
      ],
    });
    setTimeout(() => { if (alive()) play(); }, i === 0 ? 3800 : 400);
  };
  show();
}

function toneRowTone(item) {
  // Para perguntas de tom os itens têm uma sílaba só.
  const s = item.silabas[0];
  for (const t of [1, 2, 3, 4]) {
    const marks = { 1: 'āēīōūǖ', 2: 'áéíóúǘ', 3: 'ǎěǐǒǔǚ', 4: 'àèìòùǜ' }[t];
    if ([...s].some((c) => marks.includes(c))) return t;
  }
  return 0;
}

// ---------- Componente de gravação (usado em Repetir e Usar) ----------
// Mostra: botão do microfone, comparação "Pandi x Você" e estrela bônus.
// onReady() é chamado quando a criança já falou (gravou ou tocou em "Falei!").
function recorderPanel({ model, expected, onReady, onBonus, alive }) {
  let recording = null;
  let blob = null;
  let bonusDone = false;
  let micFailed = false;
  const wrap = h('div', { class: 'rec-panel' });

  const draw = () => {
    const items = [];
    if (canRecord()) {
      items.push(h('button', {
        class: 'mic-btn' + (recording ? ' on' : ''),
        'aria-label': recording ? 'Parar gravação' : 'Gravar',
        onclick: async () => {
          if (recording) {
            const r = recording; recording = null;
            blob = await r.stop();
            if (!alive()) return;
            draw();
            onReady();
            speakPt('comparar', instruction('comparar'));
            return;
          }
          try {
            stopAll();
            recording = await startRecording(6000);
            recording.done.then((b) => {
              if (recording && alive()) { recording = null; blob = b; draw(); onReady(); }
            });
            draw();
          } catch (e) {
            console.warn(e);
            toast('Microfone não liberado. Tudo bem: fale em voz alta!');
            micFailed = true;
            draw();
          }
        },
      }, recording ? '⏹️' : '🎤'));
      items.push(h('p', { class: 'hint' }, recording ? 'Gravando… toque para parar' : (blob ? 'Gravar de novo' : 'Toque para gravar')));
    }
    if (!canRecord() || micFailed) {
      items.push(h('button', { class: 'btn big', onclick: () => { sfx.right(); onReady(); } }, 'Falei! ✅'));
    }
    if (blob) {
      items.push(h('div', { class: 'compare' },
        h('button', { class: 'cmp', onclick: () => playItem(model) }, h('span', { html: pandiSVG({ size: 56 }) }), h('b', {}, 'Pandi 🔊')),
        h('button', { class: 'cmp you', onclick: () => playBlob(blob) }, h('span', { class: 'avatar' }, getActiveProfile().avatar), h('b', {}, 'Você ▶️')),
      ));
    }
    if ((blob || micFailed || !canRecord()) && canRecognize() && !bonusDone && expected) {
      items.push(h('button', {
        class: 'btn bonus-btn',
        onclick: async (e) => {
          const btn = e.currentTarget;
          btn.disabled = true;
          btn.textContent = '👂 O Pandi está ouvindo… fale agora!';
          stopAll();
          const r = await recognize(expected.hanzi);
          if (!alive()) return;
          bonusDone = true;
          if (r.ok) {
            sfx.coin(); confetti(20);
            speakPt('bonus-ganhou', instruction('bonus-ganhou'));
            onBonus();
          } else {
            speakPt('bonus-tente', instruction('bonus-tente'));
          }
          draw();
          if (r.ok) wrap.append(h('p', { class: 'center bonus-line' }, '⭐ Estrela bônus!'));
        },
      }, '⭐ Bônus: falar para o Pandi ouvir'));
    }
    wrap.replaceChildren(...items);
  };
  draw();
  return wrap;
}

// ---------- 3. REPETIR ----------
function repetir(ctx) {
  const cfg = ctx.cycle.missoes.repetir;
  const list = sample(cfg.itens, cfg.rodadas);
  let i = 0;
  let bonus = 0;

  const show = () => {
    const alive = screenGuard();
    const item = ctx.items.get(list[i]);
    const last = i === list.length - 1;
    const next = h('button', {
      class: 'btn big primary', disabled: true,
      onclick: () => { sfx.tap(); if (last) resultScreen(ctx, 3, bonus); else { i++; show(); } },
    }, last ? 'Terminar ✅' : 'Próximo ➡️');
    const panel = recorderPanel({
      model: item, expected: item, alive,
      onReady: () => { next.disabled = false; },
      onBonus: () => { bonus++; },
    });
    frame(ctx, {
      step: i, total: list.length, instr: 'm-repetir', autoInstr: i === 0,
      body: [
        itemCard(item, { profile: ctx.profile, cycle: ctx.cycle }),
        h('div', { class: 'row center-row gap' },
          h('button', { class: 'btn-icon xl', 'aria-label': 'Ouvir o Pandi', onclick: () => playItem(item) }, '🔊'),
          h('button', { class: 'btn-icon xl', 'aria-label': 'Ouvir devagar', onclick: () => playItem(item, { slow: true }) }, '🐢')),
        panel,
        next,
      ],
    });
    setTimeout(() => { if (alive()) playItem(item); }, i === 0 ? 3600 : 400);
  };
  show();
}

// ---------- 4. USAR (mini-diálogo com o Pandi) ----------
function ageItem(ctx) {
  return ctx.items.get(`c2-idade-${ctx.profile.age}`) || ctx.items.get('c2-idade-7');
}

function usar(ctx) {
  const cfg = ctx.cycle.missoes.usar;
  const list = sample(cfg.dialogos, Math.min(cfg.rodadas, cfg.dialogos.length));
  let i = 0;
  let firstTry = 0;
  let bonus = 0;

  const show = () => {
    const alive = screenGuard();
    const d = list[i];
    const line = d.pandi ? ctx.items.get(d.pandi) : null;
    let missed = false;
    const pandiBox = h('div', { class: 'pandi-box', html: pandiSVG({ size: 120, mood: 'feliz', equipped: ctx.profile.equipped }) });
    const setMood = (mood) => { pandiBox.innerHTML = pandiSVG({ size: 120, mood, equipped: ctx.profile.equipped }); };
    const bubble = line
      ? h('button', { class: 'bubble', 'aria-label': 'Ouvir o Pandi de novo', onclick: () => playItem(line) },
        h('span', { class: 'bubble-speaker' }, '🔊'), toneRow(line, 40),
        showPinyin(ctx.profile, ctx.cycle) ? pinyinLine(line) : null)
      : h('div', { class: 'bubble muted' }, '…');
    const ctxBar = h('div', { class: 'instr' },
      h('button', { class: 'btn-icon btn-instr', 'aria-label': 'Ouvir a instrução', onclick: () => speakPt(`ctx-${ctx.cycle.id}-${d.id}`, d.contexto) }, '🔊'),
      h('p', {}, d.contexto));

    const goNext = async () => {
      await wait(1100);
      if (!alive()) return;
      i++;
      if (i >= list.length) resultScreen(ctx, starsFromRatio(firstTry / list.length), bonus);
      else show();
    };

    let answerArea;
    if (d.modo === 'gravar') {
      const model = d.modelo === 'idade' ? ageItem(ctx) : ctx.items.get(d.modelo);
      const next = h('button', {
        class: 'btn big primary', disabled: true,
        onclick: () => { sfx.tap(); firstTry++; i++; if (i >= list.length) resultScreen(ctx, starsFromRatio(firstTry / list.length), bonus); else show(); },
      }, 'Próximo ➡️');
      answerArea = [
        h('p', { class: 'hint' }, 'Grave a sua resposta. Depois toque em "Pandi" para ouvir uma resposta certinha.'),
        recorderPanel({ model, expected: model, alive, onReady: () => { next.disabled = false; }, onBonus: () => { bonus++; } }),
        next,
      ];
    } else {
      let optionIds = d.opcoes;
      let correctId = d.correta;
      if (d.opcoes === 'idade') {
        const mine = ageItem(ctx);
        correctId = mine.id;
        const others = shuffle([4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14].filter((a) => `c2-idade-${a}` !== mine.id)).slice(0, 2);
        optionIds = [mine.id, ...others.map((a) => `c2-idade-${a}`)];
      }
      let selected = null;
      const answer = h('button', { class: 'btn big primary', disabled: true }, 'Responder ✅');
      const opts = shuffle(optionIds).map((id) => {
        const it = ctx.items.get(id);
        const b = h('button', {
          class: 'option',
          onclick: () => {
            opts.forEach((x) => x.classList.remove('sel'));
            b.classList.add('sel');
            selected = id;
            answer.disabled = false;
            playItem(it);
          },
        }, itemVisual(it, 'md'), h('span', { class: 'opt-speaker' }, '🔊'));
        return b;
      });
      answer.addEventListener('click', () => {
        if (!selected) return;
        if (selected === correctId) {
          answer.disabled = true;
          sfx.right();
          setMood('festa');
          opts.forEach((x) => { if (x.classList.contains('sel')) x.classList.add('right'); });
          if (!missed) firstTry++;
          goNext();
        } else {
          sfx.wrong();
          setMood('triste-de-leve');
          if (!missed) { missed = true; recordWrong(ctx.profile.id, correctId); }
          opts.forEach((x) => { if (x.classList.contains('sel')) { x.classList.add('wrong'); setTimeout(() => x.classList.remove('wrong', 'sel'), 700); } });
          selected = null;
          answer.disabled = true;
          setTimeout(() => { if (alive()) { setMood('feliz'); if (line) playItem(line); } }, 900);
        }
      });
      answerArea = [
        h('p', { class: 'hint' }, 'Toque nas figuras para ouvir. Depois toque em Responder.'),
        h('div', { class: 'options n' + opts.length }, ...opts),
        answer,
      ];
    }

    frame(ctx, {
      step: i, total: list.length, instr: null,
      body: [ctxBar, h('div', { class: 'dialog' }, pandiBox, bubble), ...answerArea],
    });

    (async () => {
      await wait(300);
      if (!alive()) return;
      await speakPt(`ctx-${ctx.cycle.id}-${d.id}`, d.contexto);
      if (alive() && line) { await wait(250); if (alive()) playItem(line); }
    })();
  };
  show();
}

// ---------- Entrada ----------
const RUNNERS = { ouvir, reconhecer, repetir, usar };

export async function runMission(cycleId, mission) {
  const profile = getActiveProfile();
  if (!profile) { location.hash = '#/'; return; }
  if (!RUNNERS[mission]) { location.hash = '#/mapa'; return; }
  const cycles = listCycles();
  if (!isCycleOpen(profile, cycles, cycles.findIndex((c) => c.id === cycleId))) { location.hash = '#/mapa'; return; }
  nextScreen();
  stopAll();
  const alive = screenGuard();
  render(h('p', { class: 'loading' }, 'Carregando…'));
  let cycle;
  try {
    cycle = await loadCycle(cycleId);
  } catch (e) {
    console.error(e);
    render(h('p', { class: 'center' }, 'Não consegui abrir esta ilha. Verifique a internet.'));
    return;
  }
  if (!alive()) return;
  if (!isMissionOpen(profile, cycleId, mission)) { location.hash = `#/ilha/${cycleId}`; return; }
  const ctx = { profile, cycle, mission, meta: cycleMeta(cycleId), items: itemMap(cycle) };
  RUNNERS[mission](ctx);
}
