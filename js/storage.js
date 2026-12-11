// Armazenamento local (no próprio aparelho). Nada vai para a internet.
// Tudo fica numa única chave do localStorage, em formato JSON.

const KEY = 'mandarim.v1';
const AGE_MAIORES = 9; // 9 anos ou mais = Trilha Maiores

function emptyState() {
  return { version: 1, activeProfileId: null, profiles: [] };
}

function load() {
  try {
    const raw = localStorage.getItem(KEY);
    if (!raw) return emptyState();
    const data = JSON.parse(raw);
    if (!data || !Array.isArray(data.profiles)) return emptyState();
    return data;
  } catch {
    return emptyState();
  }
}

let state = load();

function save() {
  try {
    localStorage.setItem(KEY, JSON.stringify(state));
  } catch (e) {
    console.warn('Não foi possível salvar o progresso', e);
  }
}

export function trackForAge(age) {
  return Number(age) >= AGE_MAIORES ? 'maiores' : 'pequenos';
}

export function todayStr(d = new Date()) {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

function newProfile({ name, age, avatar }) {
  return {
    id: 'p' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6),
    name: String(name).trim().slice(0, 20),
    age: Number(age),
    avatar,
    createdAt: new Date().toISOString(),
    stars: 0,
    coins: 0,
    cycles: {},        // { c0: { missions: { ouvir: 3, ... }, exams: [{score, date}], passed: true } }
    stickers: [],      // ids das figurinhas ganhas
    items: [],         // ids dos itens comprados na lojinha
    equipped: {},      // { chapeu: 'id', oculos: 'id', ... }
    studyDays: [],     // ['2026-12-11', ...]
    wrong: {},         // { idDaPalavra: quantidadeDeErros }
  };
}

// ---------- Perfis ----------
export function getProfiles() {
  return state.profiles;
}

export function getProfile(id) {
  return state.profiles.find((p) => p.id === id) || null;
}

export function getActiveProfile() {
  return getProfile(state.activeProfileId);
}

export function setActiveProfile(id) {
  state.activeProfileId = id;
  save();
}

export function createProfile(data) {
  const p = newProfile(data);
  state.profiles.push(p);
  state.activeProfileId = p.id;
  save();
  return p;
}

export function deleteProfile(id) {
  state.profiles = state.profiles.filter((p) => p.id !== id);
  if (state.activeProfileId === id) state.activeProfileId = null;
  save();
}

export function resetProfile(id) {
  const p = getProfile(id);
  if (!p) return;
  const fresh = newProfile(p);
  fresh.id = p.id;
  fresh.createdAt = p.createdAt;
  Object.assign(p, fresh);
  save();
}

export function track(profile) {
  return trackForAge(profile.age);
}

// Altera um perfil e salva. Uso: updateProfile(id, p => { p.coins += 5; })
export function updateProfile(id, fn) {
  const p = getProfile(id);
  if (!p) return null;
  fn(p);
  save();
  return p;
}

// ---------- Ciclos ----------
export function cycleProgress(profile, cycleId) {
  if (!profile.cycles[cycleId]) profile.cycles[cycleId] = { missions: {}, exams: [], passed: false };
  return profile.cycles[cycleId];
}

export function isCyclePassed(profile, cycleId) {
  return !!(profile.cycles[cycleId] && profile.cycles[cycleId].passed);
}

// Ilha aberta? (a primeira sempre; as outras depois de passar na prova da anterior,
// ou se um adulto liberou tudo para teste no painel)
export function isCycleOpen(profile, cycles, index) {
  return index === 0 || !!profile.unlockAll || isCyclePassed(profile, cycles[index - 1].id);
}

// ---------- Dias de estudo e sequência ----------
export function markStudyDay(id) {
  updateProfile(id, (p) => {
    const t = todayStr();
    if (!p.studyDays.includes(t)) p.studyDays.push(t);
  });
}

export function currentStreak(profile) {
  const days = new Set(profile.studyDays);
  const d = new Date();
  // Se ainda não estudou hoje, a sequência conta até ontem.
  if (!days.has(todayStr(d))) d.setDate(d.getDate() - 1);
  let streak = 0;
  while (days.has(todayStr(d))) {
    streak++;
    d.setDate(d.getDate() - 1);
  }
  return streak;
}

// ---------- Missões ----------
export const MISSIONS = ['ouvir', 'reconhecer', 'repetir', 'usar'];

export function missionStars(profile, cycleId, mission) {
  const cp = profile.cycles[cycleId];
  return (cp && cp.missions && cp.missions[mission]) || 0;
}

export function isMissionOpen(profile, cycleId, mission) {
  if (profile.unlockAll) return true;
  const i = MISSIONS.indexOf(mission);
  return i <= 0 || missionStars(profile, cycleId, MISSIONS[i - 1]) > 0;
}

// Registra o fim de uma missão: guarda o melhor resultado, soma estrelas e moedas,
// e marca o dia de estudo. Devolve as moedas ganhas.
export function finishMission(id, cycleId, mission, stars, bonus = 0) {
  let coins = 0;
  updateProfile(id, (p) => {
    const cp = cycleProgress(p, cycleId);
    cp.missions[mission] = Math.max(cp.missions[mission] || 0, stars);
    p.stars += stars + bonus;
    coins = stars + bonus;
    p.coins += coins;
    const t = todayStr();
    if (!p.studyDays.includes(t)) p.studyDays.push(t);
  });
  return coins;
}

export function recordWrong(id, itemId) {
  updateProfile(id, (p) => { p.wrong[itemId] = (p.wrong[itemId] || 0) + 1; });
}

export function setUnlockAll(id, value) {
  updateProfile(id, (p) => { p.unlockAll = !!value; });
}
