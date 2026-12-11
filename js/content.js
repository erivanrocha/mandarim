// Carrega os arquivos de conteúdo (pasta content/).
// Para acrescentar um ciclo novo: criar o arquivo do ciclo e incluí-lo em content/ciclos.json.

let cycles = [];
let instructions = {};
const cycleCache = new Map();

async function getJSON(path) {
  const res = await fetch(path, { cache: 'no-cache' });
  if (!res.ok) throw new Error(`Não consegui abrir ${path}`);
  return res.json();
}

export async function initContent() {
  const [idx, instr] = await Promise.all([
    getJSON('content/ciclos.json'),
    getJSON('content/instrucoes-pt.json'),
  ]);
  cycles = idx.ciclos;
  instructions = instr;
}

export function listCycles() {
  return cycles;
}

export function cycleMeta(id) {
  return cycles.find((c) => c.id === id) || null;
}

export async function loadCycle(id) {
  if (cycleCache.has(id)) return cycleCache.get(id);
  const meta = cycleMeta(id);
  if (!meta) throw new Error('Ciclo não encontrado: ' + id);
  const data = await getJSON('content/' + meta.arquivo);
  cycleCache.set(id, data);
  return data;
}

export function instruction(id) {
  return instructions[id] || '';
}
