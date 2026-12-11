// Pandi, o mascote (um pandinha original, desenhado em SVG).
// Os itens da lojinha são desenhados por cima, em "encaixes" (chapéu, óculos, pescoço).

const ITEM_ART = {
  // ----- cabeça -----
  'chapeu-festa': `<g><polygon points="100,8 78,58 122,58" fill="#FF6B9A"/><circle cx="100" cy="8" r="7" fill="#FFD23F"/>
    <circle cx="92" cy="40" r="4" fill="#fff"/><circle cx="106" cy="30" r="4" fill="#fff"/><circle cx="104" cy="50" r="4" fill="#fff"/></g>`,
  'bone-azul': `<g><path d="M52 62 Q100 10 148 62 Z" fill="#2F80ED"/><rect x="40" y="56" width="120" height="10" rx="5" fill="#1C5DB8"/>
    <circle cx="100" cy="30" r="5" fill="#1C5DB8"/></g>`,
  'coroa': `<g><polygon points="62,60 66,22 84,44 100,16 116,44 134,22 138,60" fill="#FFC531" stroke="#E0A100" stroke-width="3" stroke-linejoin="round"/>
    <circle cx="100" cy="44" r="5" fill="#E5484D"/><circle cx="78" cy="50" r="4" fill="#2BB3C0"/><circle cx="122" cy="50" r="4" fill="#2BB3C0"/></g>`,
  'flor': `<g transform="translate(138 46)"><circle r="9" cx="0" cy="-10" fill="#FF8FB1"/><circle r="9" cx="10" cy="0" fill="#FF8FB1"/>
    <circle r="9" cx="0" cy="10" fill="#FF8FB1"/><circle r="9" cx="-10" cy="0" fill="#FF8FB1"/><circle r="7" fill="#FFD23F"/></g>`,
  // ----- olhos -----
  'oculos-sol': `<g><rect x="56" y="78" width="38" height="24" rx="10" fill="#222"/><rect x="106" y="78" width="38" height="24" rx="10" fill="#222"/>
    <rect x="92" y="84" width="16" height="5" fill="#222"/><rect x="62" y="82" width="10" height="5" rx="2" fill="#666"/><rect x="112" y="82" width="10" height="5" rx="2" fill="#666"/></g>`,
  'oculos-redondos': `<g fill="none" stroke="#7A4B2A" stroke-width="5"><circle cx="76" cy="90" r="17"/><circle cx="124" cy="90" r="17"/><path d="M93 88 Q100 82 107 88"/></g>`,
  // ----- pescoço -----
  'cachecol': `<g><path d="M58 140 Q100 160 142 140 L142 156 Q100 176 58 156 Z" fill="#E5484D"/>
    <rect x="118" y="150" width="16" height="34" rx="5" fill="#E5484D"/><path d="M120 176 h12 M120 168 h12" stroke="#fff" stroke-width="3"/></g>`,
  'gravata-borboleta': `<g><polygon points="100,150 74,138 74,164" fill="#8E44AD"/><polygon points="100,150 126,138 126,164" fill="#8E44AD"/>
    <circle cx="100" cy="150" r="7" fill="#6C2E8A"/></g>`,
  'colar-medalha': `<g><path d="M64 140 Q100 168 136 140" fill="none" stroke="#FFC531" stroke-width="4"/><circle cx="100" cy="160" r="11" fill="#FFC531" stroke="#E0A100" stroke-width="3"/>
    <text x="100" y="165" text-anchor="middle" font-size="12" font-weight="bold" fill="#B37F00">★</text></g>`,
};

export const ITEM_SLOTS = {
  'chapeu-festa': 'cabeca', 'bone-azul': 'cabeca', 'coroa': 'cabeca', 'flor': 'cabeca',
  'oculos-sol': 'olhos', 'oculos-redondos': 'olhos',
  'cachecol': 'pescoco', 'gravata-borboleta': 'pescoco', 'colar-medalha': 'pescoco',
};

// mood: 'feliz' | 'festa' | 'pensando' | 'triste-de-leve'
export function pandiSVG({ equipped = {}, mood = 'feliz', size = 160, label = 'Pandi, o pandinha' } = {}) {
  const mouth = {
    feliz: '<path d="M88 118 Q100 130 112 118" fill="none" stroke="#222" stroke-width="4" stroke-linecap="round"/>',
    festa: '<path d="M86 116 Q100 138 114 116 Z" fill="#C0392B" stroke="#222" stroke-width="3" stroke-linejoin="round"/>',
    pensando: '<path d="M90 122 L110 120" fill="none" stroke="#222" stroke-width="4" stroke-linecap="round"/>',
    'triste-de-leve': '<path d="M90 124 Q100 118 110 124" fill="none" stroke="#222" stroke-width="4" stroke-linecap="round"/>',
  }[mood] || '';
  const arms = mood === 'festa'
    ? `<ellipse cx="44" cy="150" rx="14" ry="24" fill="#222" transform="rotate(35 44 150)"/>
       <ellipse cx="156" cy="150" rx="14" ry="24" fill="#222" transform="rotate(-35 156 150)"/>`
    : `<ellipse cx="54" cy="176" rx="14" ry="22" fill="#222" transform="rotate(20 54 176)"/>
       <ellipse cx="146" cy="176" rx="14" ry="22" fill="#222" transform="rotate(-20 146 176)"/>`;
  const slot = (s) => {
    const id = equipped[s];
    return id && ITEM_ART[id] ? ITEM_ART[id] : '';
  };
  return `<svg class="pandi" viewBox="0 0 200 220" width="${size}" height="${size * 1.1}" role="img" aria-label="${label}">
    <ellipse cx="100" cy="212" rx="60" ry="7" fill="rgba(0,0,0,.08)"/>
    <ellipse cx="100" cy="172" rx="50" ry="40" fill="#fff" stroke="#222" stroke-width="3"/>
    <ellipse cx="100" cy="178" rx="26" ry="22" fill="#F4F4F4"/>
    ${arms}
    <ellipse cx="74" cy="206" rx="16" ry="9" fill="#222"/>
    <ellipse cx="126" cy="206" rx="16" ry="9" fill="#222"/>
    <circle cx="56" cy="50" r="20" fill="#222"/>
    <circle cx="144" cy="50" r="20" fill="#222"/>
    <circle cx="100" cy="94" r="58" fill="#fff" stroke="#222" stroke-width="3"/>
    <ellipse cx="76" cy="90" rx="15" ry="19" fill="#222" transform="rotate(-20 76 90)"/>
    <ellipse cx="124" cy="90" rx="15" ry="19" fill="#222" transform="rotate(20 124 90)"/>
    <circle cx="78" cy="88" r="7" fill="#fff"/><circle cx="122" cy="88" r="7" fill="#fff"/>
    <circle cx="80" cy="89" r="3.5" fill="#222"/><circle cx="120" cy="89" r="3.5" fill="#222"/>
    <circle cx="66" cy="114" r="8" fill="#FFB3C7" opacity=".8"/><circle cx="134" cy="114" r="8" fill="#FFB3C7" opacity=".8"/>
    <ellipse cx="100" cy="108" rx="8" ry="5.5" fill="#222"/>
    ${mouth}
    ${slot('pescoco')}
    ${slot('olhos')}
    ${slot('cabeca')}
  </svg>`;
}

// Miniatura de um item (para a lojinha).
export function itemSVG(id, size = 72) {
  const vb = { cabeca: '35 0 130 75', olhos: '50 60 100 60', pescoco: '50 120 100 70' }[ITEM_SLOTS[id]] || '0 0 200 220';
  return `<svg viewBox="${vb}" width="${size}" height="${size}" aria-hidden="true">${ITEM_ART[id] || ''}</svg>`;
}
