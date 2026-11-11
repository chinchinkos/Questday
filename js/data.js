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
      id: 'pu-dice',
      kind: 'powerup',
      icon: '🎲',
      name: 'Extra-Würfel',
      desc: '+1 Neu-Würfeln für die heutige Tages-Challenge',
      price: 20
    },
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
    }
  ]
};
