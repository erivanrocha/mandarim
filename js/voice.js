// Gravação da voz da criança (microfone) e reconhecimento de voz do navegador.
// Nada disso é enviado para servidores do app. Obs.: o reconhecimento de voz
// do Chrome/Edge é processado pelo próprio navegador (Google/Microsoft).

let stream = null;

export function canRecord() {
  return !!(navigator.mediaDevices && navigator.mediaDevices.getUserMedia && window.MediaRecorder);
}

async function getStream() {
  if (stream && stream.getTracks().some((t) => t.readyState === 'live')) return stream;
  stream = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: true, noiseSuppression: true } });
  return stream;
}

// Libera o microfone (chamado ao trocar de tela).
export function releaseMic() {
  if (stream) stream.getTracks().forEach((t) => t.stop());
  stream = null;
}

// Começa a gravar. Devolve { stop(): Promise<Blob> }. Para sozinho depois de maxMs.
export async function startRecording(maxMs = 6000) {
  const s = await getStream();
  const types = ['audio/webm;codecs=opus', 'audio/mp4', 'audio/webm', 'audio/ogg'];
  const mimeType = types.find((t) => window.MediaRecorder.isTypeSupported && MediaRecorder.isTypeSupported(t));
  const rec = new MediaRecorder(s, mimeType ? { mimeType } : undefined);
  const chunks = [];
  rec.ondataavailable = (e) => { if (e.data && e.data.size) chunks.push(e.data); };
  let resolveStop;
  const stopped = new Promise((r) => { resolveStop = r; });
  rec.onstop = () => resolveStop(new Blob(chunks, { type: rec.mimeType || mimeType || 'audio/webm' }));
  rec.start();
  const timer = setTimeout(() => { if (rec.state !== 'inactive') rec.stop(); }, maxMs);
  return {
    stop() {
      clearTimeout(timer);
      if (rec.state !== 'inactive') rec.stop();
      return stopped;
    },
    done: stopped,
  };
}

// ---------- Reconhecimento de voz (só dá estrelas bônus) ----------
const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
const isIOS = /iPad|iPhone|iPod/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);

export function canRecognize() {
  // No iPhone/iPad o reconhecimento é instável: fica desligado (o app funciona sem ele).
  return !!SR && !isIOS;
}

const DIGITS = ['零', '一', '二', '三', '四', '五', '六', '七', '八', '九', '十'];
function numToHan(n) {
  n = Number(n);
  if (n <= 10) return DIGITS[n] || '';
  if (n < 20) return '十' + DIGITS[n - 10];
  return String(n);
}

function normalize(s) {
  return s.replace(/\d+/g, (d) => numToHan(d)).replace(/[^\p{Script=Han}]/gu, '');
}

// Quanto do texto esperado aparece, em ordem, no que foi reconhecido (0 a 1).
function similarity(heard, target) {
  const a = normalize(heard);
  const b = normalize(target);
  if (!b.length) return 0;
  let j = 0;
  for (const ch of a) if (ch === b[j]) j++;
  let common = 0;
  for (const ch of new Set(b)) if (a.includes(ch)) common++;
  return Math.max(j / b.length, common / new Set(b).size * 0.9);
}

// Escuta a criança e diz se ela falou algo parecido com o esperado.
// Resolve { ok, heard } ou { ok:false, error } — nunca lança erro.
export function recognize(expectedHanzi, timeoutMs = 7000) {
  return new Promise((resolve) => {
    if (!canRecognize()) { resolve({ ok: false, error: 'indisponivel' }); return; }
    let done = false;
    const finish = (r) => { if (!done) { done = true; try { r2.abort(); } catch { /* ok */ } resolve(r); } };
    const r2 = new SR();
    r2.lang = 'zh-CN';
    r2.interimResults = false;
    r2.maxAlternatives = 5;
    r2.onresult = (e) => {
      const alts = Array.from(e.results[0] || []).map((a) => a.transcript);
      const best = Math.max(0, ...alts.map((t) => similarity(t, expectedHanzi)));
      finish({ ok: best >= 0.6, heard: alts[0] || '', score: best });
    };
    r2.onerror = (e) => finish({ ok: false, error: e.error || 'erro' });
    r2.onend = () => finish({ ok: false, error: 'sem-resultado' });
    setTimeout(() => finish({ ok: false, error: 'tempo' }), timeoutMs);
    try { r2.start(); } catch { finish({ ok: false, error: 'start' }); }
  });
}
