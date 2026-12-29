// QuestDay – Theme 1 Renderer: Paper Mario Craft Diorama & Bonus World

// 7 Distinct Paper Mario Craft World Biomes (One for each day of the week)
const WORLD_BIOMES = [
  {
    id: 'meadow',
    name: 'Pilz-Wiesen',
    sub: 'Port Prisma Dorf & Flussbrücke',
    icon: '🍄',
    photoBg: './assets/paper-meadow.jpg',
    hasPhotoRiver: true,
    bannerGrad: 'from-emerald-600 via-teal-600 to-sky-600',
    paperCanvasBg: 'linear-gradient(180deg, #a7d8a8 0%, #c8e6a3 32%, #a3d99c 68%, #8bcf8a 100%)',
    zonePatchA: '#993e3e',
    zonePatchB: '#7ab874',
    hillBack: '#65b368',
    hillFront: '#3c994a',
    hillSpot: '#a8e6a1',
    waterColor: '#5fa8d3',
    roadBorder: '#64748b',
    roadFill: '#e2e8f0',
    roadShine: '#ffffff',
    roadDoneBorder: '#065f46',
    roadDoneFill: '#6ee7b7',
    decoLeft: '🍄',
    decoRight: '🌻',
    treeIcon: '🌲'
  },
  {
    id: 'beach',
    name: 'Yoshi-Lagune',
    sub: 'Türkise Bucht & Sonnen-Inseln',
    icon: '🏝️',
    bannerGrad: 'from-cyan-600 via-sky-600 to-blue-600',
    paperCanvasBg: 'linear-gradient(180deg, #93d5e6 0%, #e7d7b1 28%, #9be0d6 65%, #e3cfa0 100%)',
    zonePatchA: '#3b82b6',
    zonePatchB: '#ebd6a7',
    hillBack: '#2ca9a0',
    hillFront: '#1f8a85',
    hillSpot: '#99f6e4',
    waterColor: '#38bdf8',
    roadBorder: '#92400e',
    roadFill: '#fef3c7',
    roadShine: '#ffffff',
    roadDoneBorder: '#0f766e',
    roadDoneFill: '#5eead4',
    decoLeft: '🐚',
    decoRight: '🏖️',
    treeIcon: '🌴'
  },
  {
    id: 'forest',
    name: 'Flüster-Wald',
    sub: 'Tannen-Diorama & Waldhütten',
    icon: '🌲',
    photoBg: './assets/paper-forest.jpg',
    hasPhotoRiver: false,
    bannerGrad: 'from-teal-700 via-emerald-700 to-green-700',
    paperCanvasBg: 'linear-gradient(180deg, #82b591 0%, #6da37f 35%, #5c916d 70%, #4b7d5b 100%)',
    zonePatchA: '#3d694b',
    zonePatchB: '#95bfa1',
    hillBack: '#39734f',
    hillFront: '#285c3d',
    hillSpot: '#6bb886',
    waterColor: '#4895b5',
    roadBorder: '#78350f',
    roadFill: '#f3e1b8',
    roadShine: '#fffbeb',
    roadDoneBorder: '#065f46',
    roadDoneFill: '#6ee7b7',
    decoLeft: '🍄',
    decoRight: '🪵',
    treeIcon: '🌲'
  },
  {
    id: 'desert',
    name: 'Gold-Dünen',
    sub: 'Papp-Canyon & Wüsten-Lokomotive',
    icon: '🏜️',
    bannerGrad: 'from-amber-600 via-orange-600 to-yellow-600',
    paperCanvasBg: 'linear-gradient(180deg, #e7c99b 0%, #dfb881 35%, #d6a96e 70%, #cca064 100%)',
    zonePatchA: '#b87642',
    zonePatchB: '#edd7b4',
    hillBack: '#c98849',
    hillFront: '#a66832',
    hillSpot: '#f3d4a0',
    waterColor: '#56a3a6',
    roadBorder: '#78350f',
    roadFill: '#f8ebd2',
    roadShine: '#ffffff',
    roadDoneBorder: '#b45309',
    roadDoneFill: '#fde047',
    decoLeft: '🌵',
    decoRight: '🚂',
    treeIcon: '🏜️'
  },
  {
    id: 'clouds',
    name: 'Wolken-Gipfel',
    sub: 'Schwebende Papier-Inseln & Origami',
    icon: '☁️',
    bannerGrad: 'from-sky-500 via-indigo-500 to-purple-600',
    paperCanvasBg: 'linear-gradient(180deg, #b8cef2 0%, #dbeafe 35%, #c7d9f7 70%, #e0ebff 100%)',
    zonePatchA: '#9bb5e6',
    zonePatchB: '#f8fafc',
    hillBack: '#94a3e6',
    hillFront: '#7283d4',
    hillSpot: '#e0e7ff',
    waterColor: '#7dd3fc',
    roadBorder: '#4f46e5',
    roadFill: '#eef2ff',
    roadShine: '#ffffff',
    roadDoneBorder: '#0284c7',
    roadDoneFill: '#7dd3fc',
    decoLeft: '🎈',
    decoRight: '🌈',
    treeIcon: '☁️'
  },
  {
    id: 'sakura',
    name: 'Kirschblüten-Tal',
    sub: 'Papier-Pagode & Rote Bogenbrücke',
    icon: '🌸',
    bannerGrad: 'from-pink-500 via-rose-500 to-fuchsia-600',
    paperCanvasBg: 'linear-gradient(180deg, #f3d5df 0%, #d4e4c7 35%, #f5dde6 70%, #cbe0bd 100%)',
    zonePatchA: '#d97a99',
    zonePatchB: '#b8d1a7',
    hillBack: '#e387a6',
    hillFront: '#c96285',
    hillSpot: '#fce7f3',
    waterColor: '#67b7cf',
    roadBorder: '#9d174d',
    roadFill: '#fdf2f8',
    roadShine: '#ffffff',
    roadDoneBorder: '#be185d',
    roadDoneFill: '#fbcfe8',
    decoLeft: '🌸',
    decoRight: '🏮',
    treeIcon: '🌸'
  },
  {
    id: 'galaxy',
    name: 'Sternen-Festung',
    sub: 'Astral-Karton & Kristall-Türme',
    icon: '🌌',
    bannerGrad: 'from-indigo-800 via-purple-800 to-fuchsia-800',
    paperCanvasBg: 'linear-gradient(180deg, #3b3570 0%, #4b418c 35%, #5b3f91 70%, #3d336e 100%)',
    zonePatchA: '#2a2452',
    zonePatchB: '#6e52a8',
    hillBack: '#5e439c',
    hillFront: '#46307a',
    hillSpot: '#a78bfa',
    waterColor: '#7c3aed',
    roadBorder: '#d97706',
    roadFill: '#fef3c7',
    roadShine: '#ffffff',
    roadDoneBorder: '#f59e0b',
    roadDoneFill: '#fde047',
    decoLeft: '✨',
    decoRight: '🪐',
    treeIcon: '🔮'
  }
];

// Paper Mario Diorama Top Centerpiece Scene (unique rich papercraft scenery per world!)
function renderPaperTopDiorama(biome) {
  const id = biome.id || 'meadow';

  if (id === 'meadow') {
    // Port Prisma inspired Paper Village + Watermill + Pipe + Meadow Hills!
    return `
      <svg viewBox="0 0 400 138" preserveAspectRatio="none" class="w-full h-36 block">
        <!-- Torn Paper Zone Backing -->
        <path d="M0,0 L400,0 L400,62 Q330,74 260,58 Q195,45 120,66 Q50,78 0,60 Z" fill="#9c4242" stroke="#fffdf7" stroke-width="2.5"/>
        <!-- Back Cardboard Pines -->
        <g class="paper-sticker">
          <rect x="26" y="34" width="6" height="16" fill="#78350f"/>
          <polygon points="14,36 29,12 44,36" fill="#15803d" stroke="#fff" stroke-width="2"/>
          <polygon points="17,24 29,5 41,24" fill="#22c55e" stroke="#fff" stroke-width="1.5"/>

          <rect x="362" y="32" width="6" height="16" fill="#78350f"/>
          <polygon points="350,34 365,10 380,34" fill="#15803d" stroke="#fff" stroke-width="2"/>
          <polygon points="353,22 365,4 377,22" fill="#22c55e" stroke="#fff" stroke-width="1.5"/>
        </g>

        <!-- Port Prisma Style Papercraft Village Centerpiece -->
        <g class="paper-sticker">
          <!-- Left Watermill House -->
          <rect x="122" y="42" width="38" height="34" rx="2" fill="#2dd4bf" stroke="#fff" stroke-width="2"/>
          <polygon points="118,43 141,26 164,43" fill="#b45309" stroke="#fff" stroke-width="2"/>
          <circle cx="132" cy="64" r="10" fill="#92400e" stroke="#fde68a" stroke-width="2"/>
          <!-- Main Red Brick Town Hall with Cream Bell Dome -->
          <rect x="162" y="36" width="68" height="42" rx="2" fill="#b91c1c" stroke="#fff" stroke-width="2"/>
          <rect x="182" y="20" width="28" height="22" fill="#fef3c7" stroke="#fff" stroke-width="2"/>
          <path d="M180,22 Q196,3 212,22 Z" fill="#dc2626" stroke="#fff" stroke-width="2"/>
          <rect x="191" y="54" width="10" height="24" rx="5" fill="#451a03"/>
          <rect x="169" y="45" width="7" height="9" rx="1" fill="#fef08a"/>
          <rect x="216" y="45" width="7" height="9" rx="1" fill="#fef08a"/>
          <!-- Right Mustard Tower -->
          <rect x="232" y="34" width="26" height="44" rx="2" fill="#eab308" stroke="#fff" stroke-width="2"/>
          <polygon points="229,34 245,18 261,34" fill="#ea580c" stroke="#fff" stroke-width="2"/>
          <rect x="241" y="44" width="8" height="11" rx="4" fill="#78350f"/>
          <!-- Fluffy Paper Bushes in front of Town -->
          <circle cx="132" cy="79" r="9" fill="#16a34a" stroke="#fff" stroke-width="1.5"/>
          <circle cx="148" cy="80" r="10" fill="#22c55e" stroke="#fff" stroke-width="1.5"/>
          <circle cx="244" cy="80" r="10" fill="#16a34a" stroke="#fff" stroke-width="1.5"/>
          <circle cx="258" cy="81" r="8" fill="#22c55e" stroke="#fff" stroke-width="1.5"/>
        </g>

        <!-- Paper Cutout Clouds & Sun (static so focus stays on current level) -->
        <g>
          <rect x="64" y="10" width="44" height="16" rx="8" fill="#ffffff" stroke="#e2e8f0" stroke-width="2"/>
          <circle cx="77" cy="12" r="9" fill="#ffffff"/>
          <circle cx="92" cy="10" r="10" fill="#ffffff"/>
        </g>
        <g>
          <circle cx="326" cy="22" r="13" fill="#fde047" stroke="#ffffff" stroke-width="2.5"/>
        </g>

        <!-- Layered Domed Paper Hills Bottom Rim -->
        <path d="M-10,138 Q65,78 135,138 Z" fill="${biome.hillBack}" stroke="#fff" stroke-width="2.5"/>
        <path d="M270,138 Q340,76 410,138 Z" fill="${biome.hillBack}" stroke="#fff" stroke-width="2.5"/>
        <rect x="0" y="128" width="400" height="10" fill="rgba(255,255,255,0.22)"/>
      </svg>
    `;
  }

  if (id === 'beach') {
    // Yoshi Lagoon: Blue Cliff, Pipe on Wood Tile, Striped Beach Umbrella, Palm & Ocean Cove!
    return `
      <svg viewBox="0 0 400 138" preserveAspectRatio="none" class="w-full h-36 block">
        <!-- Ocean Cove Backdrop -->
        <rect x="0" y="0" width="400" height="84" fill="#38bdf8"/>
        <path d="M0,78 Q70,62 150,80 Q240,95 320,76 Q370,64 400,76 L400,138 L0,138 Z" fill="#ebd6a7" stroke="#ffffff" stroke-width="3"/>
        <!-- Left Paper Cliff + Wooden Tile + Green Warp Pipe (straight from Paper Mario!) -->
        <g class="paper-sticker">
          <polygon points="18,86 38,24 98,28 112,86" fill="#1e3a8a" stroke="#fff" stroke-width="2.5"/>
          <polygon points="38,24 72,26 68,86 18,86" fill="#2563eb"/>
          <!-- Wooden Plaque & Pipe -->
          <rect x="74" y="64" width="38" height="22" rx="3" fill="#d97706" stroke="#fef3c7" stroke-width="2"/>
          <rect x="81" y="44" width="24" height="24" fill="#16a34a" stroke="#fff" stroke-width="2"/>
          <rect x="77" y="38" width="32" height="10" rx="2" fill="#22c55e" stroke="#fff" stroke-width="2"/>
        </g>
        <!-- Striped Beach Umbrella & Lounge Chair -->
        <g class="paper-sticker">
          <line x1="274" y1="62" x2="274" y2="96" stroke="#78350f" stroke-width="3"/>
          <path d="M248,65 Q274,40 300,65 Z" fill="#2563eb" stroke="#fff" stroke-width="2"/>
          <path d="M261,65 Q274,45 287,65 Z" fill="#e0f2fe"/>
          <rect x="296" y="82" width="28" height="10" rx="2" fill="#bae6fd" stroke="#fff" stroke-width="2" transform="rotate(-12 310 87)"/>
        </g>
        <!-- Paper Palm Tree -->
        <g class="paper-sticker">
          <path d="M342,96 Q336,68 348,46" fill="none" stroke="#92400e" stroke-width="7" stroke-linecap="round"/>
          <path d="M348,46 Q324,38 318,54 Q334,52 348,46 Z" fill="#16a34a" stroke="#fff" stroke-width="1.5"/>
          <path d="M348,46 Q374,38 380,54 Q362,52 348,46 Z" fill="#22c55e" stroke="#fff" stroke-width="1.5"/>
          <path d="M348,46 Q344,24 366,30 Q356,40 348,46 Z" fill="#4ade80" stroke="#fff" stroke-width="1.5"/>
        </g>
        <!-- Paper Sailboat -->
        <g class="paper-sticker">
          <polygon points="180,50 218,50 208,62 188,62" fill="#b45309" stroke="#fff" stroke-width="2"/>
          <polygon points="198,20 198,48 218,46" fill="#fef08a" stroke="#fff" stroke-width="2"/>
        </g>
      </svg>
    `;
  }

  if (id === 'desert') {
    // Gold-Dünen: Corrugated Cardboard Mesa Steps + Steam Locomotive on Tracks (straight from screenshot!)
    return `
      <svg viewBox="0 0 400 138" preserveAspectRatio="none" class="w-full h-36 block">
        <!-- Warm Kraft Sky -->
        <rect x="0" y="0" width="400" height="70" fill="#f3c677"/>
        <path d="M0,68 Q110,54 210,72 Q310,84 400,66 L400,138 L0,138 Z" fill="#dfb881" stroke="#fff" stroke-width="2.5"/>
        <!-- Stepped Cardboard Canyon Mesas -->
        <g class="paper-sticker">
          <rect x="16" y="42" width="66" height="44" rx="2" fill="#b87642" stroke="#fef3c7" stroke-width="2"/>
          <rect x="28" y="24" width="40" height="22" rx="2" fill="#d99a5b" stroke="#fef3c7" stroke-width="2"/>
          <rect x="305" y="34" width="76" height="48" rx="2" fill="#a66832" stroke="#fef3c7" stroke-width="2"/>
          <rect x="322" y="18" width="44" height="22" rx="2" fill="#c98849" stroke="#fef3c7" stroke-width="2"/>
        </g>
        <!-- Wooden Tracks + Cardboard Steam Train Locomotive -->
        <g class="paper-sticker">
          <line x1="120" y1="88" x2="290" y2="88" stroke="#78350f" stroke-width="3"/>
          <line x1="120" y1="95" x2="290" y2="95" stroke="#78350f" stroke-width="3"/>
          <rect x="158" y="60" width="42" height="24" rx="3" fill="#92400e" stroke="#fef3c7" stroke-width="2"/>
          <rect x="196" y="50" width="24" height="34" rx="2" fill="#b45309" stroke="#fef3c7" stroke-width="2"/>
          <rect x="164" y="44" width="10" height="16" fill="#451a03" stroke="#fef3c7" stroke-width="1.5"/>
          <circle cx="170" cy="86" r="6" fill="#451a03" stroke="#fde68a" stroke-width="1.5"/>
          <circle cx="188" cy="86" r="6" fill="#451a03" stroke="#fde68a" stroke-width="1.5"/>
          <circle cx="208" cy="86" r="6" fill="#451a03" stroke="#fde68a" stroke-width="1.5"/>
          <circle cx="164" cy="34" r="6" fill="#ffffff" opacity="0.85"/>
          <circle cx="154" cy="24" r="8" fill="#ffffff" opacity="0.7"/>
        </g>
        <!-- Saguaro Paper Cactus -->
        <g class="paper-sticker">
          <rect x="94" y="56" width="10" height="32" rx="5" fill="#15803d" stroke="#fff" stroke-width="2"/>
          <rect x="84" y="64" width="10" height="6" rx="3" fill="#15803d"/>
          <rect x="104" y="60" width="10" height="6" rx="3" fill="#15803d"/>
        </g>
      </svg>
    `;
  }

  // Forest, Clouds, Sakura, Galaxy craft dioramas (clean parameterized paper craft vignettes)
  const accentRoof =
    id === 'forest'
      ? '#b45309'
      : id === 'clouds'
      ? '#6366f1'
      : id === 'sakura'
      ? '#e11d48'
      : '#f59e0b';
  const centerEmblem =
    id === 'forest'
      ? '🪵'
      : id === 'clouds'
      ? '🎈'
      : id === 'sakura'
      ? '⛩️'
      : '🏰';

  return `
    <svg viewBox="0 0 400 138" preserveAspectRatio="none" class="w-full h-36 block">
      <path d="M0,0 L400,0 L400,66 Q300,82 200,64 Q100,48 0,70 Z" fill="${biome.zonePatchA}" stroke="#ffffff" stroke-width="2.5"/>
      <!-- Left & Right Papercraft Triangle Pines / Towers -->
      <g class="paper-sticker">
        <rect x="44" y="48" width="8" height="24" fill="#78350f"/>
        <polygon points="24,52 48,14 72,52" fill="${biome.hillFront}" stroke="#fff" stroke-width="2.2"/>
        <polygon points="28,36 48,6 68,36" fill="${biome.hillBack}" stroke="#fff" stroke-width="2"/>
        <rect x="342" y="48" width="8" height="24" fill="#78350f"/>
        <polygon points="322,52 346,14 370,52" fill="${biome.hillFront}" stroke="#fff" stroke-width="2.2"/>
        <polygon points="326,36 346,6 366,36" fill="${biome.hillBack}" stroke="#fff" stroke-width="2"/>
      </g>
      <!-- Center Cardboard Landmark Plaque -->
      <g class="paper-sticker">
        <rect x="164" y="34" width="72" height="44" rx="6" fill="#fef9eb" stroke="#78350f" stroke-width="2.5"/>
        <polygon points="154,36 200,10 246,36" fill="${accentRoof}" stroke="#ffffff" stroke-width="2.2"/>
        <text x="200" y="64" text-anchor="middle" font-size="22">${centerEmblem}</text>
      </g>
      <!-- Origami Clouds -->
      <g>
        <rect x="86" y="14" width="42" height="16" rx="8" fill="#ffffff" stroke="#e2e8f0" stroke-width="1.5"/>
      </g>
      <g>
        <rect x="276" y="16" width="38" height="14" rx="7" fill="#ffffff" stroke="#e2e8f0" stroke-width="1.5"/>
      </g>
      <!-- Torn Paper Grass/Cloud Hills -->
      <path d="M-10,138 Q75,80 155,138 Z" fill="${biome.hillBack}" stroke="#fff" stroke-width="2.5"/>
      <path d="M245,138 Q325,80 410,138 Z" fill="${biome.hillBack}" stroke="#fff" stroke-width="2.5"/>
    </svg>
  `;
}

// Side Papercraft Scenery SVG beside each path row so the vertical scroll feels like a dense Paper Mario diorama
function renderPaperSideProps(biome, rowIndex) {
  const id = biome.id || 'meadow';
  const alt = rowIndex % 2 === 0;

  // Right/left cutout cardboard pine or palm or mesa rock
  const leftTree =
    id === 'desert'
      ? `<svg viewBox="0 0 56 56" class="w-12 h-12 paper-sticker"><rect x="10" y="22" width="34" height="24" rx="2" fill="#c98849" stroke="#fef3c7" stroke-width="2"/><rect x="18" y="10" width="20" height="16" rx="2" fill="#dfb881" stroke="#fef3c7" stroke-width="2"/></svg>`
      : id === 'beach'
      ? `<svg viewBox="0 0 56 56" class="w-12 h-12 paper-sticker"><path d="M26,48 Q22,30 30,16" stroke="#92400e" stroke-width="5" fill="none" stroke-linecap="round"/><path d="M30,16 Q12,12 10,24 Z" fill="#16a34a" stroke="#fff" stroke-width="1.5"/><path d="M30,16 Q48,12 48,24 Z" fill="#22c55e" stroke="#fff" stroke-width="1.5"/></svg>`
      : `<svg viewBox="0 0 56 56" class="w-12 h-12 paper-sticker"><rect x="24" y="38" width="8" height="12" fill="#78350f"/><polygon points="10,40 28,14 46,40" fill="${biome.hillFront}" stroke="#fff" stroke-width="2"/><polygon points="14,27 28,5 42,27" fill="${biome.hillBack}" stroke="#fff" stroke-width="2"/></svg>`;

  const rightProp =
    alt
      ? `<svg viewBox="0 0 60 56" class="w-13 h-12 paper-sticker"><rect x="12" y="26" width="34" height="22" rx="2" fill="#fef3c7" stroke="#78350f" stroke-width="2"/><polygon points="8,27 29,11 50,27" fill="${biome.zonePatchA}" stroke="#fff" stroke-width="2"/><rect x="25" y="35" width="8" height="13" fill="#78350f"/><circle cx="48" cy="44" r="7" fill="${biome.hillFront}" stroke="#fff" stroke-width="1.5"/></svg>`
      : `<svg viewBox="0 0 56 56" class="w-11 h-11 paper-sticker"><line x1="10" y1="34" x2="46" y2="34" stroke="#78350f" stroke-width="4"/><line x1="10" y1="43" x2="46" y2="43" stroke="#78350f" stroke-width="4"/><rect x="14" y="28" width="6" height="22" fill="#b45309" stroke="#fef3c7" stroke-width="1.5"/><rect x="36" y="28" width="6" height="22" fill="#b45309" stroke="#fef3c7" stroke-width="1.5"/><circle cx="28" cy="42" r="6" fill="#22c55e" stroke="#fff" stroke-width="1.5"/></svg>`;

  return `
    <div class="absolute left-2 top-3 pointer-events-none opacity-95">${leftTree}</div>
    <div class="absolute right-2 top-5 pointer-events-none opacity-95">${rightProp}</div>
  `;
}

// 4 Bonus World Themes (only switches when a full Großprojekt is completed!)
const BONUS_WORLD_THEMES = [
  {
    name: 'Sternen-Odyssee',
    sub: 'Durchgängige Projekt-Kampagne im Kosmos',
    icon: '🌌',
    bannerGrad: 'from-indigo-700 via-purple-700 to-fuchsia-700',
    skyGrad: 'linear-gradient(180deg, #1e1b4b 0%, #312e81 30%, #4c1d95 68%, #581c87 100%)',
    roadBorder: '#fbbf24',
    roadFill: '#fde68a',
    roadDots: '#a855f7'
  },
  {
    name: 'Kristall-Zitadelle',
    sub: 'Leuchtende Gipfel & Äther-Brücken',
    icon: '🔮',
    bannerGrad: 'from-cyan-700 via-blue-700 to-indigo-800',
    skyGrad: 'linear-gradient(180deg, #082f49 0%, #0c4a6e 32%, #1e3a8a 68%, #312e81 100%)',
    roadBorder: '#38bdf8',
    roadFill: '#e0f2fe',
    roadDots: '#0284c7'
  },
  {
    name: 'Goldene Himmels-Arche',
    sub: 'Schwebende Tempel über den Wolken',
    icon: '🏛️',
    bannerGrad: 'from-amber-600 via-orange-600 to-rose-700',
    skyGrad: 'linear-gradient(180deg, #7c2d12 0%, #9a3412 32%, #b45309 68%, #78350f 100%)',
    roadBorder: '#fde047',
    roadFill: '#fef3c7',
    roadDots: '#d97706'
  }
];

// Cute Paper Mario Hero Cutout standing on the active level dot so eyes lock onto it immediately
function renderPaperHeroCutout() {
  return `
    <svg viewBox="0 0 44 52" class="w-10 h-12 paper-sticker paper-hero-bounce pointer-events-none">
      <!-- Red Cap -->
      <path d="M12,18 C12,8 32,8 32,18 Z" fill="#dc2626" stroke="#ffffff" stroke-width="2.2"/>
      <rect x="14" y="16" width="20" height="5" rx="2.5" fill="#b91c1c" stroke="#ffffff" stroke-width="1.5"/>
      <circle cx="22" cy="13" r="3" fill="#ffffff"/>
      <!-- Face -->
      <circle cx="22" cy="23" r="7" fill="#fed7aa" stroke="#78350f" stroke-width="1.5"/>
      <circle cx="20" cy="22" r="1.3" fill="#1c1917"/>
      <circle cx="25" cy="22" r="1.3" fill="#1c1917"/>
      <!-- Blue Overalls & Red Shirt -->
      <rect x="14" y="30" width="16" height="12" rx="4" fill="#2563eb" stroke="#ffffff" stroke-width="2"/>
      <circle cx="18" cy="34" r="1.6" fill="#fde047"/>
      <circle cx="26" cy="34" r="1.6" fill="#fde047"/>
      <!-- Boots -->
      <ellipse cx="17" cy="45" rx="4.5" ry="3" fill="#78350f" stroke="#ffffff" stroke-width="1.5"/>
      <ellipse cx="27" cy="45" rx="4.5" ry="3" fill="#78350f" stroke="#ffffff" stroke-width="1.5"/>
    </svg>
  `;
}

// Miniature Paper Mario Map Landmarks placed BESIDE special level dots (keeping the dot itself pure Blue/Red!)
function renderMapLandmarkBesideNode(node) {
  if (node.type === 'event') {
    // Green Warp Pipe beside Röhrenlevel (Termin)
    return `
      <svg viewBox="0 0 48 48" class="w-11 h-11 paper-sticker pointer-events-none">
        <rect x="10" y="38" width="28" height="7" rx="2" fill="#d97706" stroke="#fef3c7" stroke-width="1.5"/>
        <rect x="14" y="18" width="20" height="22" fill="#16a34a" stroke="#ffffff" stroke-width="2"/>
        <rect x="17" y="18" width="5" height="22" fill="#86efac" opacity="0.7"/>
        <rect x="10" y="9" width="28" height="10" rx="2.5" fill="#22c55e" stroke="#ffffff" stroke-width="2"/>
        <rect x="14" y="11" width="5" height="6" fill="#bbf7d0" opacity="0.8"/>
      </svg>
    `;
  }

  if (node.type === 'boss') {
    // Paper Mario Boss Castle beside Boss-Level
    return `
      <svg viewBox="0 0 60 54" class="w-13 h-12 paper-sticker pointer-events-none">
        <rect x="6" y="18" width="13" height="30" rx="2" fill="${node.completed ? '#2563eb' : '#9f1239'}" stroke="#ffffff" stroke-width="2"/>
        <rect x="41" y="18" width="13" height="30" rx="2" fill="${node.completed ? '#2563eb' : '#9f1239'}" stroke="#ffffff" stroke-width="2"/>
        <polygon points="4,18 12.5,6 21,18" fill="#facc15" stroke="#ffffff" stroke-width="1.5"/>
        <polygon points="39,18 47.5,6 56,18" fill="#facc15" stroke="#ffffff" stroke-width="1.5"/>
        <rect x="16" y="22" width="28" height="26" rx="2" fill="${node.completed ? '#3b82f6' : '#dc2626'}" stroke="#ffffff" stroke-width="2"/>
        <rect x="18" y="16" width="5" height="7" fill="#ffffff"/>
        <rect x="27.5" y="16" width="5" height="7" fill="#ffffff"/>
        <rect x="37" y="16" width="5" height="7" fill="#ffffff"/>
        <path d="M 24 48 L 24 35 A 6 6 0 0 1 36 35 L 36 48 Z" fill="#450a0a" stroke="#fde047" stroke-width="1.8"/>
      </svg>
    `;
  }

  if (node.type === 'hard') {
    // Miniature Paper Fortress Tower beside Hard Focus Level
    return `
      <svg viewBox="0 0 50 48" class="w-11 h-11 paper-sticker pointer-events-none">
        <rect x="11" y="15" width="28" height="29" rx="3" fill="${node.completed ? '#3b82f6' : '#b91c1c'}" stroke="#ffffff" stroke-width="2"/>
        <polygon points="11,15 16,6 21,15" fill="#fde047" stroke="#ffffff" stroke-width="1.3"/>
        <polygon points="20,15 25,5 30,15" fill="#fde047" stroke="#ffffff" stroke-width="1.3"/>
        <polygon points="29,15 34,6 39,15" fill="#fde047" stroke="#ffffff" stroke-width="1.3"/>
        <rect x="21" y="29" width="8" height="15" rx="4" fill="#450a0a" stroke="#fef08a" stroke-width="1.5"/>
      </svg>
    `;
  }

  if (node.type === 'shop') {
    // Paper Toad Mushroom Bazaar House beside Shop dot
    return `
      <svg viewBox="0 0 56 50" class="w-12 h-11 paper-sticker pointer-events-none">
        <rect x="14" y="25" width="28" height="19" rx="3" fill="#fef3c7" stroke="#ffffff" stroke-width="2"/>
        <rect x="23" y="32" width="10" height="12" rx="2" fill="#b45309"/>
        <path d="M 6 27 C 6 8, 50 8, 50 27 Z" fill="#ef4444" stroke="#ffffff" stroke-width="2"/>
        <circle cx="19" cy="19" r="4" fill="#ffffff"/>
        <circle cx="36" cy="18" r="4.5" fill="#ffffff"/>
        <circle cx="28" cy="12" r="3" fill="#ffffff"/>
      </svg>
    `;
  }

  if (node.type === 'portal') {
    // Swirling Dimensional Portal beside Bonus World entry dot
    return `
      <svg viewBox="0 0 50 50" class="w-11 h-11 paper-sticker pointer-events-none">
        <circle cx="25" cy="25" r="20" fill="#581c87" stroke="#ffffff" stroke-width="2.2"/>
        <circle cx="25" cy="25" r="14" fill="none" stroke="#c084fc" stroke-width="3" stroke-dasharray="6 4"/>
        <circle cx="25" cy="25" r="7" fill="#38bdf8" stroke="#ffffff" stroke-width="1.5"/>
      </svg>
    `;
  }

  if (node.type === 'campfire') {
    // Cozy Paper Campfire beside Break dot
    return `
      <svg viewBox="0 0 46 44" class="w-10 h-9 paper-sticker pointer-events-none">
        <rect x="11" y="31" width="24" height="5" rx="2.5" fill="#78350f" transform="rotate(-12 23 33)"/>
        <rect x="11" y="31" width="24" height="5" rx="2.5" fill="#92400e" transform="rotate(12 23 33)"/>
        <path d="M 23 8 C 31 17, 34 26, 23 32 C 12 26, 15 17, 23 8 Z" fill="#f97316" stroke="#ffffff" stroke-width="1.8"/>
        <path d="M 23 16 C 27 21, 28 26, 23 30 C 18 26, 19 21, 23 16 Z" fill="#fde047"/>
      </svg>
    `;
  }

  return '';
}

// Build the daily Overworld path with Portal grouping (for project sessions) & 1 random Toad-Basar
function buildDayOverworldDisplayNodes(day) {
  const rawNodes = day.nodes || [];
  const grouped = [];

  for (let i = 0; i < rawNodes.length; i++) {
    const n = rawNodes[i];
    if (n.type === 'project') {
      const sessions = [n];
      let j = i + 1;
      while (j < rawNodes.length) {
        const next = rawNodes[j];
        if (next.type === 'project' && next.projectId === n.projectId) {
          sessions.push(next);
          j++;
        } else if (next.type === 'campfire' && next.linkedProjectId === n.projectId) {
          j++;
        } else {
          break;
        }
      }
      i = j - 1;

      const allDone = sessions.every((s) => s.completed);
      const anyActive = sessions.some((s) => s.isActiveNext);
      const totalMins = sessions.reduce((acc, s) => acc + (s.durationMinutes || 60), 0);
      const first = sessions[0];
      const last = sessions[sessions.length - 1];

      grouped.push({
        id: 'node-portal-' + first.projectId + '-' + first.startTime,
        type: 'portal',
        projectId: first.projectId,
        milestoneId: first.milestoneId,
        projectTitle: first.projectTitle || first.title,
        milestoneTitle: first.milestoneTitle || first.title,
        sessionsCount: sessions.length,
        sessions,
        title: `Portal: ${first.milestoneTitle || first.projectTitle || first.title}`,
        startTime: first.startTime,
        endTime: last.endTime,
        durationMinutes: totalMins,
        completed: allDone,
        isActiveNext: anyActive,
        dateStr: day.dateStr
      });
    } else {
      grouped.push(n);
    }
  }

  // Inject 1 daily Toad-Basar at a deterministic random position after a task/portal
  const actionableIndices = [];
  grouped.forEach((n, idx) => {
    if (n.type === 'task' || n.type === 'hard' || n.type === 'boss' || n.type === 'portal') {
      actionableIndices.push(idx);
    }
  });

  if (actionableIndices.length > 0) {
    const shop = getDailyToadShop(day.dateStr, actionableIndices.length);
    const chosenTaskOrder = Math.min(shop.afterTaskIndex, actionableIndices.length - 1);
    const insertAfterIdx = actionableIndices[chosenTaskOrder];
    const gateNode = grouped[insertAfterIdx];
    const unlocked = Boolean(gateNode && gateNode.completed);

    const shopNode = {
      id: 'node-shop-' + day.dateStr,
      type: 'shop',
      title: `${getActiveThemeMeta().shopName} (Power-ups & Belohnungen)`,
      startTime: gateNode ? gateNode.endTime : '12:00',
      endTime: gateNode ? gateNode.endTime : '12:15',
      durationMinutes: 0,
      unlocked,
      gateTitle: gateNode ? gateNode.title : '',
      shopData: shop,
      completed: unlocked,
      dateStr: day.dateStr
    };

    grouped.splice(insertAfterIdx + 1, 0, shopNode);
  }

  return grouped;
}

// Helper: identify Current (active) and Next node index so ONLY those two show descriptions
function findCurrentAndNextIndices(displayNodes) {
  let currentIdx = displayNodes.findIndex((n) => n.isActiveNext);
  if (currentIdx === -1) {
    currentIdx = displayNodes.findIndex((n) => !n.completed && n.type !== 'shop');
  }
  if (currentIdx === -1) {
    currentIdx = displayNodes.findIndex((n) => !n.completed);
  }
  let nextIdx = -1;
  if (currentIdx >= 0) {
    nextIdx = displayNodes.findIndex((n, idx) => idx > currentIdx && !n.completed);
    if (nextIdx === -1 && currentIdx + 1 < displayNodes.length) {
      nextIdx = currentIdx + 1;
    }
  }
  return { currentIdx, nextIdx };
}

// Render the Continuous Bonus World (Paper Mario Craft theme)
function renderBonusWorldView(day, info) {
  const themeIdx = (state.bonusWorldIndex || 0) % BONUS_WORLD_THEMES.length;
  const theme = BONUS_WORLD_THEMES[themeIdx];
  const currentEraLogs = (state.bonusLog || []).filter(
    (e) => (e.worldIndex || 0) === (state.bonusWorldIndex || 0)
  );

  const todayOpenSessions = (day.nodes || []).filter(
    (n) => n.type === 'project' && !n.completed
  );
  const weekOpenSessions = [];
  currentSchedule.weekDays.forEach((d, dIdx) => {
    const dInfo = formatGermanDate(d.dateStr, dIdx);
    (d.nodes || []).forEach((n) => {
      if (n.type === 'project' && !n.completed) {
        weekOpenSessions.push({ ...n, dayLabel: dInfo.shortDay, dayIndex: dIdx });
      }
    });
  });

  const activeSessions = todayOpenSessions.length > 0 ? todayOpenSessions : weekOpenSessions;
  const xOffsets = [0, -48, 48, -42, 44, -36, 40];

  return `
    <div class="pb-4">
      <div class="paper-map-canvas p-4 min-h-[540px] text-white" style="background: ${theme.skyGrad};">
        <div class="paper-grain-overlay"></div>
        <div class="paper-studio-vignette"></div>
        <div class="absolute top-12 left-4 text-lg opacity-70 pointer-events-none paper-sticker">✨</div>
        <div class="absolute top-14 right-5 text-xl opacity-75 pointer-events-none paper-sticker">🪐</div>
        <div class="absolute bottom-24 left-5 text-lg opacity-70 pointer-events-none paper-sticker">☄️</div>
        <div class="absolute bottom-12 right-5 text-lg opacity-70 pointer-events-none paper-sticker">🌟</div>

        <div class="relative z-10 flex flex-col items-center space-y-3 py-1">
          <div class="px-3.5 py-1 rounded-full bg-black/30 border border-white/35 text-[11px] font-display font-semibold tracking-wide text-purple-100">
            ${theme.icon} Bonuswelt ${(state.bonusWorldIndex || 0) + 1}: ${theme.name}
          </div>

          ${
            currentEraLogs.length === 0
              ? ''
              : currentEraLogs
                  .map((entry, idx) => {
                    const shift = xOffsets[idx % xOffsets.length];
                    if (entry.type === 'milestone_complete') {
                      return `
                        <div class="flex flex-col items-center" style="transform: translateX(${shift}px)">
                          <div class="w-1.5 h-4 bg-white/70 rounded-full -mt-2 mb-1"></div>
                          <div class="node-monument px-3 py-1.5 rounded-2xl text-center max-w-[220px] border-2 border-white">
                            <div class="text-sm leading-none">🏆🚩</div>
                            <div class="text-[11px] font-black mt-0.5">${escapeHtml(entry.milestoneTitle || entry.projectTitle)}</div>
                          </div>
                        </div>
                      `;
                    }
                    return `
                      <div class="flex flex-col items-center" style="transform: translateX(${shift}px)">
                        <div class="w-1.5 h-3.5 bg-blue-300/75 rounded-full -mt-2 mb-1"></div>
                        <div class="paper-dot-btn paper-dot-blue pointer-events-none" title="${escapeHtml(entry.label)}"></div>
                      </div>
                    `;
                  })
                  .join('')
          }

          <div class="w-full pt-2 flex flex-col items-center space-y-4">
            ${
              activeSessions.length === 0
                ? `
              <div class="bg-black/25 backdrop-blur-xs border-2 border-white/30 rounded-2xl p-4 text-center max-w-xs mt-8">
                <div class="text-2xl mb-1">🎉</div>
                <div class="text-xs font-extrabold">Alle eingeplanten Projekt-Sessions für diese Woche sind geschafft!</div>
              </div>
            `
                : activeSessions
                    .map((sess, sIdx) => {
                      const shift = xOffsets[(currentEraLogs.length + sIdx) % xOffsets.length];
                      const isCurrent = sIdx === 0;
                      const isNext = sIdx === 1;
                      return `
                        <div ${isCurrent ? 'id="overworld-current-node"' : ''} class="flex flex-col items-center" style="transform: translateX(${shift}px)">
                          ${sIdx > 0 || currentEraLogs.length > 0 ? '<div class="w-1.5 h-4 bg-white/60 rounded-full -mt-3 mb-1"></div>' : ''}
                          <div class="relative flex items-center justify-center">
                            ${
                              isCurrent
                                ? `<div class="absolute -top-9 left-1/2 -translate-x-1/2 z-30">${renderPaperHeroCutout()}</div>`
                                : ''
                            }
                            <button onclick="window.QuestApp.openNodeModal('${sess.id}', ${sess.dayIndex != null ? sess.dayIndex : state.selectedDayIndex})" class="paper-dot-btn paper-dot-red ${isCurrent ? 'paper-dot-current' : ''}">
                              ${isCurrent ? '<span class="current-focus-ring"></span>' : ''}
                            </button>
                          </div>
                          ${
                            isCurrent || isNext
                              ? `
                            <div onclick="window.QuestApp.openNodeModal('${sess.id}', ${sess.dayIndex != null ? sess.dayIndex : state.selectedDayIndex})" class="paper-signpost mt-2 cursor-pointer px-3 py-1.5 rounded-xl max-w-[235px] text-center ${
                              isCurrent ? 'ring-2 ring-amber-300 shadow-lg' : 'opacity-90'
                            }">
                              <div class="text-[11px] font-extrabold ${isCurrent ? 'text-amber-700' : 'text-stone-500'}">
                                ${isCurrent ? '▶ AKTUELL' : 'NÄCHSTES'} • ${sess.dayLabel ? sess.dayLabel + ' ' : ''}${sess.startTime}–${sess.endTime}
                              </div>
                              <div class="text-xs font-black text-stone-900 mt-0.5">${escapeHtml(sess.title)}</div>
                              <div class="text-[11px] text-stone-600 font-bold">${escapeHtml(sess.projectTitle || '')}</div>
                            </div>
                          `
                              : ''
                          }
                        </div>
                      `;
                    })
                    .join('')
            }
          </div>
        </div>
      </div>
    </div>
  `;
}
