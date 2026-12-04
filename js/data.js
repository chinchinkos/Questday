// QuestDay – Default Data, Categories, Daily Challenges & Starter State

window.QUESTDAY_DATA = {
  categories: {
    study: { id: 'study', name: 'Lernen & Fokus', icon: '📚', color: '#dc2626', bg: '#fef2f2' },
    work: { id: 'work', name: 'Arbeit & Uni', icon: '💼', color: '#3b82f6', bg: '#eff6ff' },
    home: { id: 'home', name: 'Haushalt & Alltag', icon: '🏠', color: '#10b981', bg: '#ecfdf5' },
    finance: { id: 'finance', name: 'Finanzen & Orga', icon: '📑', color: '#f59e0b', bg: '#fffbeb' },
    health: { id: 'health', name: 'Gesundheit & Sport', icon: '🏃', color: '#ec4899', bg: '#fdf2f8' },
    social: { id: 'social', name: 'Soziales & Freunde', icon: '💬', color: '#8b5cf6', bg: '#f5f3ff' },
    project: { id: 'project', name: 'Großprojekt', icon: '🚀', color: '#f43f5e', bg: '#fff1f2' }
  },

  ambitionModes: {
    relaxed: {
      id: 'relaxed',
      name: 'Entspannt',
      emoji: '🌿',
      tagline: 'Luftiger Tag, große Pausen & viel Puffer',
      maxTaskMinutesPerDay: 180,      // Max 3h Aufgaben neben Terminen
      eventBufferMinutes: 20,         // 20 Min Puffer nach festen Terminen
      campfireMinutes: 20,            // 20 Min Rast vor/nach Boss-Aufgaben
      routineBreakMinutes: 15,        // 15 Min Pause nach ~60 Min Aufgaben
      maxBossStagesPerDay: 2,         // Max 2x 30-Min Boss-Etappen pro Tag
      workStartHour: 9,
      workEndHour: 18
    },
    medium: {
      id: 'medium',
      name: 'Mittel',
      emoji: '⚡',
      tagline: 'Gesunde Balance aus Fokus-Etappen & Erholung',
      maxTaskMinutesPerDay: 270,      // Max 4.5h Aufgaben neben Terminen
      eventBufferMinutes: 15,         // 15 Min Puffer nach festen Terminen
      campfireMinutes: 15,            // 15 Min Rast vor/nach Boss-Aufgaben
      routineBreakMinutes: 10,        // 10 Min Pause zwischen Blöcken
      maxBossStagesPerDay: 3,         // Max 3x 30-Min Boss-Etappen pro Tag
      workStartHour: 9,
      workEndHour: 19
    },
    ambitious: {
      id: 'ambitious',
      name: 'Ambitioniert',
      emoji: '🔥',
      tagline: 'Hoher Output bis max. 21:00 Uhr (mit Pflicht-Rast!)',
      maxTaskMinutesPerDay: 390,      // Max 6.5h Aufgaben neben Terminen
      eventBufferMinutes: 10,         // 10 Min Puffer nach Terminen
      campfireMinutes: 15,            // 15 Min Pflicht-Rast bei Bossen
      routineBreakMinutes: 10,
      maxBossStagesPerDay: 5,         // Bis zu 5x 30-Min Boss-Etappen pro Tag
      workStartHour: 8,
      workEndHour: 21                 // Feierabend-Cut um 21:00 Uhr
    }
  },

  chronotypes: {
    lark: {
      id: 'lark',
      name: 'Frühaufsteher (Lärche)',
      emoji: '🌅',
      desc: 'Boss-Aufgaben & Fokus vormittags (08–12 Uhr), leichte Routine nachmittags',
      peakHours: [8, 9, 10, 11],
      lowHours: [14, 15, 16]
    },
    balanced: {
      id: 'balanced',
      name: 'Ausgeglichen',
      emoji: '☀️',
      desc: 'Fokus-Hoch am späten Vormittag (09–13 Uhr) & späten Nachmittag (16–18 Uhr)',
      peakHours: [9, 10, 11, 12, 16, 17],
      lowHours: [13, 14, 15]
    },
    owl: {
      id: 'owl',
      name: 'Nachteule',
      emoji: '🦉',
      desc: 'Sanfter Start morgens, Boss-Kämpfe & Deep-Work nachmittags/abends (15–21 Uhr)',
      peakHours: [15, 16, 17, 18, 19, 20],
      lowHours: [9, 10, 11]
    }
  },

  // ---------- Toad-Basar ----------
  // Tuning-Werte zum Testen: Anzahl Items pro Basar, max. Käufe pro Item & ob immer eine echte Belohnung dabei ist
  shopConfig: {
    itemsPerShop: 3,
    maxPerItem: 2,
    guaranteeRealReward: true
  },

  // Power-ups mit echter Spielwirkung (fester Katalog)
  powerUps: [
    {
      id: 'pu-rest',
      kind: 'powerup',
      icon: '☕',
      name: 'Rast-Verlängerung',
      desc: 'Alle Lagerfeuer-Pausen heute dauern 15 Min länger',
      price: 35
    },
    {
      id: 'pu-star',
      kind: 'powerup',
      icon: '⭐',
      name: 'Münz-Stern',
      desc: 'Doppelte Münzen für das nächste geschaffte Level',
      price: 45
    },
    {
      id: 'pu-bomb',
      kind: 'powerup',
      icon: '💣',
      name: 'Verschiebe-Bombe',
      desc: 'Eine Aufgabe straffrei um 1 Woche verschieben (im Level-Fenster einsetzen)',
      price: 60
    }
  ],

  // Echte Belohnungen – Startauswahl, im Tab „Ambition“ frei editierbar
  defaultRewards: [
    { id: 'rw-series', kind: 'reward', icon: '🍿', name: '2 Folgen Lieblingsserie', price: 80 },
    { id: 'rw-gaming', kind: 'reward', icon: '🎮', name: '1 Stunde Gaming', price: 100 },
    { id: 'rw-cafe', kind: 'reward', icon: '🍰', name: 'Kaffee & Kuchen im Lieblingscafé', price: 120 },
    { id: 'rw-sleep', kind: 'reward', icon: '😴', name: 'Ausschlafen ohne Wecker', price: 150 },
    { id: 'rw-cinema', kind: 'reward', icon: '🎬', name: 'Kinoabend', price: 220 },
    { id: 'rw-pizza', kind: 'reward', icon: '🍕', name: 'Pizza bestellen', price: 250 }
  ],

  // ---------- Projekte ----------
  // Max. aktive Projekte gleichzeitig (Großprojekte + mittelfristige), max. Sessions pro Projekt & Tag
  projectConfig: {
    maxActiveProjects: 2,
    maxSessionsPerDay: 2,
    sessionOptions: [30, 60, 90]
  },

  dailyChallenges: [
    {
      id: 'ch-1',
      title: 'Einer unbekannten Person ein ehrliches Kompliment machen',
      category: 'Soziales & Herz',
      icon: '💛',
      xp: 50,
      coins: 35,
      hint: 'Z. B. beim Bäcker, im Café oder im Vorbeigehen über ein cooles Outfit.'
    },
    {
      id: 'ch-2',
      title: 'Eine Person anschreiben, die du lange nicht kontaktiert hast',
      category: 'Soziales & Herz',
      icon: '💌',
      xp: 50,
      coins: 35,
      hint: 'Eine kurze Sprachnachricht oder „Musste gerade an dich denken!“ reicht völlig.'
    },
    {
      id: 'ch-3',
      title: 'In einem neuen Restaurant essen oder ein neues Gericht testen',
      category: 'Entdecker',
      icon: '🍜',
      xp: 60,
      coins: 40,
      hint: 'Brich aus der Standard-Routine aus – auch ein neues Café oder Rezept zählt!'
    },
    {
      id: 'ch-4',
      title: 'Kein Handy am Abend (ab 20:30 Uhr Flugmodus)',
      category: 'Digital Detox',
      icon: '📵',
      xp: 70,
      coins: 45,
      hint: 'Leg das iPhone in ein anderes Zimmer und gönn deinem Kopf echte Ruhe.'
    },
    {
      id: 'ch-5',
      title: '15 Minuten Spaziergang komplett ohne Kopfhörer & Podcast',
      category: 'Achtsamkeit',
      icon: '🌳',
      xp: 45,
      coins: 30,
      hint: 'Lass deine Gedanken frei schweifen und nimm deine Umgebung bewusst wahr.'
    },
    {
      id: 'ch-6',
      title: 'Einen kleinen Ort in der Wohnung in 10 Minuten perfekt aufräumen',
      category: 'Klarheit',
      icon: '✨',
      xp: 45,
      coins: 30,
      hint: 'Nur eine Schublade, der Schreibtisch oder das Regalbrett.'
    },
    {
      id: 'ch-7',
      title: 'Heute beim Einkaufen oder Kaffeeholen kurz ein nettes Gespräch starten',
      category: 'Soziales & Herz',
      icon: '☕',
      xp: 55,
      coins: 35,
      hint: 'Frag ehrlich nach, wie der Tag der Person bisher läuft.'
    },
    {
      id: 'ch-8',
      title: '3 Dinge aufschreiben, auf die du diese Woche stolz bist',
      category: 'Mindset',
      icon: '🌟',
      xp: 40,
      coins: 25,
      hint: 'Auch kleine Schritte zählen auf deiner Overworld!'
    },
    {
      id: 'ch-9',
      title: 'Einen anderen Heimweg oder eine neue Straße erkunden',
      category: 'Entdecker',
      icon: '🧭',
      xp: 45,
      coins: 30,
      hint: 'Neue Wege aktivieren das Gehirn und bringen frische Perspektiven.'
    },
    {
      id: 'ch-10',
      title: 'Vor dem ersten Blick aufs Handy morgens 1 großes Glas Wasser trinken & strecken',
      category: 'Körper & Energie',
      icon: '💧',
      xp: 50,
      coins: 30,
      hint: 'Starte den Tag im eigenen Körper statt im Newsfeed.'
    },
    {
      id: 'ch-11',
      title: 'Heute immer 5 Minuten zu früh zu Terminen kommen',
      category: 'Fokus & Ruhe',
      icon: '⏱️',
      xp: 55,
      coins: 35,
      hint: 'Ein kleines Zeitpolster nimmt Hektik raus und sorgt für einen entspannten Start.'
    },
    {
      id: 'ch-12',
      title: 'Heute keinen neuen Terminen zusagen',
      category: 'Grenzen & Schutz',
      icon: '🛡️',
      xp: 55,
      coins: 35,
      hint: 'Sag heute freundlich „Ich melde mich morgen dazu“ und schütze deinen eigenen Plan.'
    },
    {
      id: 'ch-13',
      title: 'Heute allen neuen Terminen zusagen, wenn möglich',
      category: 'Spontanität',
      icon: '🎉',
      xp: 60,
      coins: 40,
      hint: 'Sag heute bewusst „Ja!“ zu Gelegenheiten und schau, was sich daraus ergibt.'
    },
    {
      id: 'ch-14',
      title: 'Heute sofort antworten',
      category: 'Kommunikation',
      icon: '⚡',
      xp: 50,
      coins: 35,
      hint: 'Nachrichten und Mails direkt kurz beantworten, statt sie mental mitzuschleppen.'
    },
    {
      id: 'ch-15',
      title: 'Heute bewusst darauf achten, geordnet zu bleiben',
      category: 'Klarheit',
      icon: '🗂️',
      xp: 50,
      coins: 35,
      hint: 'Dinge direkt wieder an ihren Platz legen und Aufgaben ruhig Schritt für Schritt abarbeiten.'
    }
  ],

  // ---------- 3 Vollständige App-Designs (umschaltbar in Einstellungen) ----------
  themes: {
    paper: {
      id: 'paper',
      name: 'Paper Mario Craft',
      subtitle: 'Helles Bastel-Diorama • Warm & verspielt',
      metaColor: '#f6f1e6',
      previewImg: './assets/paper-meadow.jpg',
      swatches: ['#f6f1e6', '#059669', '#ef4444', '#3b82f6'],
      shopName: 'Toads Basar',
      bonusName: 'Bonuswelt',
      dayViewName: 'Overworld',
      backpackName: 'Rucksack'
    },
    zelda: {
      id: 'zelda',
      name: 'Legend of Zelda',
      subtitle: 'Hyrule Sheikah-Karte • Antik, Gold & Blau',
      metaColor: '#101516',
      previewImg: './assets/zelda-central.jpg',
      swatches: ['#101516', '#8a7445', '#facc15', '#38bdf8'],
      shopName: 'Terris Basar',
      bonusName: 'Schrein-Pfad',
      dayViewName: 'Hyrule',
      backpackName: 'Tasche'
    },
    solo: {
      id: 'solo',
      name: 'Solo Leveling',
      subtitle: 'Hologramm-System & Hustler-Modus',
      metaColor: '#030711',
      previewImg: './assets/solo-system-bg.jpg',
      swatches: ['#030711', '#071b36', '#00d8ff', '#818cf8'],
      shopName: 'System-Shop',
      bonusName: 'Dungeon',
      dayViewName: 'Quest',
      backpackName: 'Inventar'
    }
  },

  // 7 Hyrule-Regionen im Hyrule-Warriors / BotW Sheikah-Relief-Stil (1 pro Wochentag)
  zeldaRegions: [
    {
      id: 'central',
      name: 'Zentral-Hyrule',
      sub: 'Ebene & Schlossgraben',
      image: './assets/zelda-central.jpg',
      accent: '#f5c044'
    },
    {
      id: 'eldin',
      name: 'Eldin-Canyon',
      sub: 'Todesberg & Caldera',
      image: './assets/zelda-eldin.jpg',
      accent: '#fb923c'
    },
    {
      id: 'lanayru',
      name: 'Lanayru-Seen',
      sub: 'Zora-Becken & Flüsse',
      image: './assets/zelda-lanayru.jpg',
      accent: '#38bdf8'
    },
    {
      id: 'gerudo',
      name: 'Gerudo-Wüste',
      sub: 'Dünen & Tafelberge',
      image: './assets/zelda-gerudo.jpg',
      accent: '#facc15'
    },
    {
      id: 'hebra',
      name: 'Hebra-Gipfel',
      sub: 'Gletscher & Hochland',
      image: './assets/zelda-hebra.jpg',
      accent: '#7dd3fc'
    },
    {
      id: 'faron',
      name: 'Phirone-Wald',
      sub: 'Urwald & Alte Ruinen',
      image: './assets/zelda-faron.jpg',
      accent: '#4ade80'
    },
    {
      id: 'akkala',
      name: 'Akkala-Hochland',
      sub: 'Herbstküste & Spirale',
      image: './assets/zelda-akkala.jpg',
      accent: '#f59e0b'
    }
  ],

  zeldaBonusMap: './assets/zelda-bonus.jpg',
  soloSystemBg: './assets/solo-system-bg.jpg',
  soloCalendarBg: './assets/solo-calendar-bg.jpg',

  // Dramatische Solo-Leveling-Zitate & trockene Hustler-Sprüche für die Quest-Info
  soloQuotes: [
    'Arise.',
    'Der Wolf ist einsam, weil ihm niemand folgen kann.',
    'Der Schmerz von heute ist der Erfolg von morgen.',
    'I alone level up.',
    'Erwache. Das System wartet auf niemanden.',
    'Während andere schlafen, steigt dein Rang.',
    'Kein Talent. Nur Disziplin und eiskalte Konsequenz.',
    'Die Schwachen suchen Ausreden. Jäger suchen das nächste Gate.',
    'Wer bei E-Rank aufgibt, wird nie den Thron sehen.',
    'Schwer? Gut. Sonst könnte es jeder.',
    'Jede erledigte Quest trennt dich von deinem alten Ich.',
    'The System uses me, and I use the System.',
    'Ruhe kommt nach dem Boss-Raid – nicht davor.',
    'Komfort ist der Dungeon, aus dem niemand aufsteigt.'
  ]
};
