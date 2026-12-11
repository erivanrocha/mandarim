// Verificador do conteúdo (content/*.json).
// Uso: node tools/validar-conteudo.mjs
// Confere, para cada item:
//  - o número de caracteres chineses é igual ao número de sílabas;
//  - o pinyin exibido é igual às sílabas juntas (mesmas letras e marcas de tom);
//  - cada sílaba é uma sílaba válida do mandarim;
//  - todos os ids usados nas missões existem.
// Também gera docs/VOCABULARIO.md com a lista completa para conferência.

import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const root = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const read = (f) => JSON.parse(fs.readFileSync(path.join(root, f), 'utf8'));

const TONE_MARKS = {
  1: 'āēīōūǖĀĒĪŌŪǕ', 2: 'áéíóúǘÁÉÍÓÚǗ', 3: 'ǎěǐǒǔǚǍĚǏǑǓǙ', 4: 'àèìòùǜÀÈÌÒÙǛ',
};
const BASE = { ā: 'a', á: 'a', ǎ: 'a', à: 'a', ē: 'e', é: 'e', ě: 'e', è: 'e', ī: 'i', í: 'i', ǐ: 'i', ì: 'i',
  ō: 'o', ó: 'o', ǒ: 'o', ò: 'o', ū: 'u', ú: 'u', ǔ: 'u', ù: 'u', ǖ: 'ü', ǘ: 'ü', ǚ: 'ü', ǜ: 'ü' };

export function toneOf(syl) {
  for (const [t, marks] of Object.entries(TONE_MARKS)) if ([...syl].some((c) => marks.includes(c))) return Number(t);
  return 0;
}
const strip = (s) => [...s.toLowerCase()].map((c) => BASE[c] || c).join('');

// Sílabas válidas do mandarim padrão (sem tom).
const INITIALS = ['', 'b', 'p', 'm', 'f', 'd', 't', 'n', 'l', 'g', 'k', 'h', 'j', 'q', 'x', 'zh', 'ch', 'sh', 'r', 'z', 'c', 's', 'y', 'w'];
const FINALS = ['a', 'o', 'e', 'i', 'u', 'ü', 'ai', 'ei', 'ao', 'ou', 'an', 'en', 'ang', 'eng', 'ong', 'er', 'ia', 'ie', 'iao', 'iu', 'ian', 'in',
  'iang', 'ing', 'iong', 'ua', 'uo', 'uai', 'ui', 'uan', 'un', 'uang', 'ueng', 'üe', 'üan', 'ün', 'ue', 'uan'];
function validSyllable(s) {
  const b = strip(s);
  for (const i of INITIALS) {
    if (!b.startsWith(i)) continue;
    const f = b.slice(i.length);
    if (FINALS.includes(f)) return true;
  }
  return false;
}

const HAN = /\p{Script=Han}/u;
let errors = 0;
const err = (m) => { errors++; console.log('ERRO:', m); };

const index = read('content/ciclos.json');
const md = ['# Vocabulário usado no app', '',
  'Lista gerada automaticamente a partir de `content/` por `tools/validar-conteudo.mjs`.', '',
  'Tons: 1 = reto (vermelho), 2 = sobe (laranja), 3 = desce e sobe (verde), 4 = cai (azul), 0 = neutro (cinza).', ''];

for (const c of index.ciclos) {
  const data = read('content/' + c.arquivo);
  const ids = new Set();
  md.push(`## Ilha ${c.numero} – ${c.titulo}`, '', '| Caracteres | Pinyin | Tons | Português | Observação |', '|---|---|---|---|---|');
  for (const it of data.itens) {
    if (ids.has(it.id)) err(`${it.id}: id repetido`);
    ids.add(it.id);
    const han = [...it.hanzi].filter((ch) => HAN.test(ch));
    if (han.length !== it.silabas.length) err(`${it.id}: ${han.length} caracteres, mas ${it.silabas.length} sílabas`);
    const norm = (s) => s.toLowerCase().replace(/[^\p{L}]/gu, '');
    if (norm(it.pinyin) !== norm(it.silabas.join(''))) err(`${it.id}: pinyin "${it.pinyin}" ≠ sílabas "${it.silabas.join(' ')}"`);
    for (const s of it.silabas) if (!validSyllable(s)) err(`${it.id}: sílaba inválida "${s}"`);
    const tons = it.silabas.map(toneOf).join('-');
    md.push(`| ${it.hanzi} | ${it.pinyin} | ${tons} | ${it.pt} | ${it.nota || ''} |`);
  }
  // Referências das missões
  const m = data.missoes || {};
  const refs = [];
  if (m.ouvir) refs.push(...(m.ouvir.itens || []), ...(m.ouvir.introTons || []).map((x) => x.item));
  if (m.reconhecer) for (const t of m.reconhecer.tipos) refs.push(...t.itens, ...(t.pares || []).flat());
  if (m.repetir) refs.push(...m.repetir.itens);
  if (m.usar) for (const d of m.usar.dialogos) {
    if (d.pandi) refs.push(d.pandi);
    if (Array.isArray(d.opcoes)) refs.push(...d.opcoes);
    if (d.correta && d.correta !== 'idade') refs.push(d.correta);
    if (d.modelo && d.modelo !== 'idade') refs.push(d.modelo);
    if (Array.isArray(d.opcoes) && !d.opcoes.includes(d.correta)) err(`${c.id} ${d.id}: resposta correta não está nas opções`);
  }
  for (const r of refs) if (!ids.has(r)) err(`${c.id}: referência a item inexistente "${r}"`);
  md.push('');
}

// Figurinhas (Etapa 3)
if (fs.existsSync(path.join(root, 'content/figurinhas.json'))) {
  const st = read('content/figurinhas.json');
  md.push('## Figurinhas (álbum)', '', '| Caractere | Pinyin | Tom | Português |', '|---|---|---|---|');
  for (const f of st.figurinhas) {
    if (!validSyllable(f.pinyin)) err(`figurinha ${f.id}: sílaba inválida "${f.pinyin}"`);
    md.push(`| ${f.hanzi} | ${f.pinyin} | ${toneOf(f.pinyin)} | ${f.pt} |`);
  }
  md.push('');
}

md.push('## Observações de pronúncia (mudanças de tom na fala)', '',
  '- Quando dois 3º tons ficam juntos, o primeiro vira 2º tom na fala: 你好 escreve-se nǐ hǎo e fala-se "ní hǎo"; 很好 hěn hǎo → "hén hǎo"; 我很好 → "wǒ hén hǎo" (ou "wó hén hǎo"). O app mostra os tons como se escrevem.',
  '- 不 bù vira bú antes de 4º tom: 不客气 bú kèqi (já escrito com a mudança, como nos livros didáticos).',
  '- 一 yī mantém o 1º tom ao contar (一, 十一).',
  '- Sílabas sem marca (xie em 谢谢, ma em 你好吗, ge em 三个) são tom neutro: curtas e leves.',
  '');

fs.mkdirSync(path.join(root, 'docs'), { recursive: true });
fs.writeFileSync(path.join(root, 'docs/VOCABULARIO.md'), md.join('\n'));
console.log(errors ? `\n${errors} erro(s) encontrado(s).` : 'Conteúdo OK. docs/VOCABULARIO.md atualizado.');
process.exit(errors ? 1 : 0);
