// Áudio do app.
// 1) Se existir o arquivo de áudio gerado (listado em audio/manifest.json), toca o arquivo.
// 2) Se não existir, usa a voz do próprio navegador (speechSynthesis) como substituta.

let manifest = { zh: {}, pt: {} };
let manifestLoaded = false;
let current = null; // áudio tocando agora

export async function initAudio() {
  try {
    const res = await fetch('audio/manifest.json', { cache: 'no-cache' });
    if (res.ok) manifest = Object.assign({ zh: {}, pt: {} }, await res.json());
  } catch { /* sem áudios gerados ainda */ }
  manifestLoaded = true;
  if ('speechSynthesis' in window) {
    // Alguns navegadores só carregam a lista de vozes depois deste evento.
    window.speechSynthesis.getVoices();
    window.speechSynthesis.addEventListener?.('voiceschanged', () => window.speechSynthesis.getVoices());
  }
}

export function hasGeneratedAudio(lang, id) {
  return manifestLoaded && !!manifest[lang] && !!manifest[lang][id];
}

export function stopAll() {
  if (current) {
    try { current.pause(); } catch { /* ok */ }
    current = null;
  }
  if ('speechSynthesis' in window) window.speechSynthesis.cancel();
}

function pickVoice(langPrefix) {
  if (!('speechSynthesis' in window)) return null;
  const voices = window.speechSynthesis.getVoices();
  const norm = (s) => s.toLowerCase().replace('_', '-');
  const exact = voices.filter((v) => norm(v.lang) === norm(langPrefix));
  const loose = voices.filter((v) => norm(v.lang).startsWith(norm(langPrefix).split('-')[0]));
  const list = exact.length ? exact : loose;
  if (!list.length) return null;
  // Preferir vozes "naturais"/online, que costumam soar melhor.
  return list.find((v) => /natural|online|google|xiaoxiao|francisca|neural/i.test(v.name)) || list[0];
}

export function browserVoiceAvailable(lang) {
  return !!pickVoice(lang === 'zh' ? 'zh-CN' : 'pt-BR');
}

function speakWithBrowser(text, langCode, rate) {
  return new Promise((resolve) => {
    if (!('speechSynthesis' in window) || !text) return resolve(false);
    const u = new SpeechSynthesisUtterance(text);
    u.lang = langCode;
    const v = pickVoice(langCode);
    if (v) u.voice = v;
    u.rate = rate;
    let done = false;
    const finish = (ok) => { if (!done) { done = true; resolve(ok); } };
    u.onend = () => finish(true);
    u.onerror = () => finish(false);
    // Segurança: alguns navegadores não disparam onend.
    setTimeout(() => finish(true), 1200 + text.length * 110);
    window.speechSynthesis.speak(u);
  });
}

// Um único elemento de áudio, "destravado" no primeiro toque (exigência do iPhone).
let sharedAudio = null;
function audioEl() {
  if (!sharedAudio) sharedAudio = new Audio();
  return sharedAudio;
}

export function unlockAudioOnFirstTouch() {
  const unlock = () => {
    const a = audioEl();
    a.muted = true;
    a.src = 'data:audio/mp3;base64,SUQzBAAAAAAAI1RTU0UAAAAPAAADTGF2ZjU4LjI5LjEwMAAAAAAAAAAAAAAA//tQAAAAAAAAAAAAAAAAAAAAAAAASW5mbwAAAA8AAAACAAABIADAwMDAwMDAwMDAwMDAwMDAwMDAwMDAwMDAwMDAwMDAwMDAwMDAwMDAwMDAwMDAwMDA//////////////////////////////////////////////////////////////////8AAAAATGF2YzU4LjU0AAAAAAAAAAAAAAAAJAAAAAAAAAAAASDs90hvAAAAAAAAAAAAAAAAAAAA';
    a.play().then(() => { a.pause(); a.muted = false; }).catch(() => { a.muted = false; });
    if ('speechSynthesis' in window) {
      const u = new SpeechSynthesisUtterance(' ');
      u.volume = 0;
      window.speechSynthesis.speak(u);
    }
    audioCtx();
    window.removeEventListener('pointerdown', unlock, true);
  };
  window.addEventListener('pointerdown', unlock, true);
}

function playFile(src) {
  return new Promise((resolve) => {
    const a = audioEl();
    a.onended = null; a.onerror = null;
    a.src = src;
    current = a;
    a.onended = () => resolve(true);
    a.onerror = () => resolve(false);
    a.play().catch(() => resolve(false));
  });
}

// Fala um item em mandarim. id = identificador do áudio; text = caracteres em chinês.
export async function speakZh(id, text, { slow = false } = {}) {
  stopAll();
  if (hasGeneratedAudio('zh', id)) {
    const ok = await playFile(`audio/zh/${manifest.zh[id]}`);
    if (ok) return true;
  }
  return speakWithBrowser(text, 'zh-CN', slow ? 0.55 : 0.75);
}

// Fala uma instrução em português.
export async function speakPt(id, text) {
  stopAll();
  if (id && hasGeneratedAudio('pt', id)) {
    const ok = await playFile(`audio/pt/${manifest.pt[id]}`);
    if (ok) return true;
  }
  return speakWithBrowser(text, 'pt-BR', 1.0);
}

// Toca uma gravação (Blob) feita pela criança.
export function playBlob(blob) {
  stopAll();
  return playFile(URL.createObjectURL(blob));
}

// ---------- Efeitos sonoros curtos (gerados na hora, sem arquivos) ----------
let ctx = null;
function audioCtx() {
  if (!ctx) {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return null;
    ctx = new AC();
  }
  if (ctx.state === 'suspended') ctx.resume();
  return ctx;
}

function tone(freq, start, dur, type = 'sine', gain = 0.15) {
  const c = audioCtx();
  if (!c) return;
  const o = c.createOscillator();
  const g = c.createGain();
  o.type = type;
  o.frequency.value = freq;
  g.gain.setValueAtTime(0, c.currentTime + start);
  g.gain.linearRampToValueAtTime(gain, c.currentTime + start + 0.02);
  g.gain.exponentialRampToValueAtTime(0.001, c.currentTime + start + dur);
  o.connect(g).connect(c.destination);
  o.start(c.currentTime + start);
  o.stop(c.currentTime + start + dur + 0.05);
}

export const sfx = {
  tap() { tone(660, 0, 0.08, 'triangle', 0.08); },
  right() { tone(784, 0, 0.12, 'triangle'); tone(1046, 0.1, 0.2, 'triangle'); },
  wrong() { tone(330, 0, 0.15, 'sine', 0.1); tone(262, 0.12, 0.2, 'sine', 0.1); },
  win() {
    [523, 659, 784, 1046].forEach((f, i) => tone(f, i * 0.12, 0.25, 'triangle'));
    tone(1318, 0.5, 0.4, 'triangle', 0.12);
  },
  coin() { tone(988, 0, 0.07, 'square', 0.06); tone(1318, 0.07, 0.15, 'square', 0.06); },
};
