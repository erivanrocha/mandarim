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
// Desenho baseado no Pandi desenhado à mão pelas crianças: orelhas grandes,
// topete na testa, manchas dos olhos ovais, pelinho na bochecha, sentado.
export function pandiSVG({ equipped = {}, mood = 'feliz', size = 160, label = 'Pandi, o pandinha' } = {}) {
  const INK = '#222';
  const mouth = {
    feliz: `<path d="M100 117 Q91 127 83 120" fill="none" stroke="${INK}" stroke-width="3.5" stroke-linecap="round"/>
            <path d="M100 117 Q110 129 121 119" fill="none" stroke="${INK}" stroke-width="3.5" stroke-linecap="round"/>
            <path d="M88 123 Q91 130 95 124" fill="#FF8FA3" stroke="${INK}" stroke-width="2"/>`,
    festa: `<path d="M84 119 Q100 142 118 119 Q100 124 84 119 Z" fill="#C0392B" stroke="${INK}" stroke-width="3" stroke-linejoin="round"/>
            <ellipse cx="100" cy="131" rx="7" ry="4" fill="#FF8FA3"/>`,
    pensando: `<path d="M90 123 Q100 119 112 123" fill="none" stroke="${INK}" stroke-width="3.5" stroke-linecap="round"/>`,
    'triste-de-leve': `<path d="M88 126 Q100 118 112 126" fill="none" stroke="${INK}" stroke-width="3.5" stroke-linecap="round"/>`,
  }[mood] || '';
  const look = mood === 'pensando' ? -3 : 0;
  const eye = (cx, cy, rot) => `
    <ellipse cx="${cx}" cy="${cy}" rx="20" ry="14.5" fill="#3A3A3A" stroke="${INK}" stroke-width="3" transform="rotate(${rot} ${cx} ${cy})"/>
    <circle cx="${cx + (rot < 0 ? 1 : -1)}" cy="${cy - 1 + look}" r="8.5" fill="#fff"/>
    <circle cx="${cx + (rot < 0 ? 1 : -1)}" cy="${cy + look}" r="6.5" fill="#111"/>
    <circle cx="${cx + (rot < 0 ? 3 : 1)}" cy="${cy - 3 + look}" r="2.4" fill="#fff"/>`;
  const legs = `<path d="M80 160 L79 202 Q79 210 88 210 Q96 210 97 202 L97 162 Z" fill="#2E2E2E" stroke="${INK}" stroke-width="3" stroke-linejoin="round"/>
       <path d="M120 160 L121 202 Q121 210 112 210 Q104 210 103 202 L103 162 Z" fill="#2E2E2E" stroke="${INK}" stroke-width="3" stroke-linejoin="round"/>`;
  const star = (x, y, r, c) => `<path d="M${x} ${y - r} L${x + r * 0.3} ${y - r * 0.3} L${x + r} ${y} L${x + r * 0.3} ${y + r * 0.3} L${x} ${y + r} L${x - r * 0.3} ${y + r * 0.3} L${x - r} ${y} L${x - r * 0.3} ${y - r * 0.3} Z" fill="${c}"/>`;
  const sparkles = mood === 'festa'
    ? star(18, 110, 12, '#FFC531') + star(184, 96, 14, '#FF6B9A') + star(176, 168, 9, '#2BB3C0') + star(26, 170, 9, '#22A06B')
    : '';
  const slot = (s) => {
    const id = equipped[s];
    return id && ITEM_ART[id] ? ITEM_ART[id] : '';
  };
  return `<svg class="pandi" viewBox="0 0 200 220" width="${size}" height="${size * 1.1}" role="img" aria-label="${label}">
    <ellipse cx="100" cy="214" rx="64" ry="6" fill="rgba(0,0,0,.08)"/>
    <!-- patas de trás -->
    <ellipse cx="62" cy="196" rx="22" ry="17" fill="#2E2E2E" stroke="${INK}" stroke-width="3" transform="rotate(-25 62 196)"/>
    <ellipse cx="138" cy="196" rx="22" ry="17" fill="#2E2E2E" stroke="${INK}" stroke-width="3" transform="rotate(25 138 196)"/>
    <!-- corpo -->
    <ellipse cx="100" cy="172" rx="45" ry="40" fill="#fff" stroke="${INK}" stroke-width="3"/>
    ${legs}
    <!-- orelhas -->
    <ellipse cx="54" cy="46" rx="27" ry="29" fill="#2E2E2E" stroke="${INK}" stroke-width="3" transform="rotate(-15 54 46)"/>
    <ellipse cx="146" cy="46" rx="27" ry="29" fill="#2E2E2E" stroke="${INK}" stroke-width="3" transform="rotate(15 146 46)"/>
    <!-- cabeça -->
    <ellipse cx="100" cy="90" rx="60" ry="55" fill="#fff" stroke="${INK}" stroke-width="3"/>
    <!-- pelinho da bochecha (lado esquerdo) -->
    <path d="M50 118 L46 128 L56 126 L56 137 L65 131 L70 140 L78 132 L70 120 Z" fill="#fff"/>
    <path d="M50 118 L46 128 L56 126 L56 137 L65 131 L70 140 L78 132" fill="none" stroke="${INK}" stroke-width="3" stroke-linejoin="round" stroke-linecap="round"/>
    <!-- topete -->
    <path d="M84 39 L89 56 L95 46 L101 60 L106 45 L113 53 L116 37" fill="#fff" stroke="${INK}" stroke-width="3" stroke-linejoin="round" stroke-linecap="round"/>
    <!-- olhos -->
    ${eye(73, 95, -18)}
    ${eye(127, 95, 18)}
    <!-- bochechas -->
    <circle cx="64" cy="118" r="7" fill="#FFB3C7" opacity=".7"/><circle cx="136" cy="118" r="7" fill="#FFB3C7" opacity=".7"/>
    <!-- focinho -->
    <path d="M92 108 Q100 105 108 108 Q104 117 100 117 Q96 117 92 108 Z" fill="${INK}"/>
    ${mouth}
    ${sparkles}
    ${slot('pescoco')}
    <g transform="translate(0 5)">${slot('olhos')}</g>
    ${slot('cabeca')}
  </svg>`;
}

// Miniatura de um item (para a lojinha).
export function itemSVG(id, size = 72) {
  const vb = { cabeca: '35 0 130 75', olhos: '50 60 100 60', pescoco: '50 120 100 70' }[ITEM_SLOTS[id]] || '0 0 200 220';
  return `<svg viewBox="${vb}" width="${size}" height="${size}" aria-hidden="true">${ITEM_ART[id] || ''}</svg>`;
}
