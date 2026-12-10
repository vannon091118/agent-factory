// Ein Manifest fuer alle: Vorschau-Labor, Animations-Sheet und (spaeter) die
// Produktion lesen dieselben Namen, Pfade und Rechtecke. Keine zweite Wahrheit
// in CSS, JSX und Doku.
//
// Die fuenf Figuren sind redaktionelle Perspektiven, keine Runtime-Identitaeten
// und keine Aliasnamen. Was ein Agent tun darf, entscheiden weiterhin
// Rollenprofil, Capabilities und Job-Hierarchie.
export const AGENT_ASSETS = Object.freeze({
  version: 1,
  generated: '2026-12-08',
  source: 'Freebuff Bild-API, Referenzbanner docs/banners/characters/*.webp',
  stateDir: 'states',
  sheetDir: 'sheets',
  // Zustandsbilder: 384 px, quadratisch, Brustbild.
  statePx: 384,
  // Animations-Sheet 4x2 (eine Zeile pro Animation). Eine Zustandstafel gibt es
  // nicht mehr: sie war dieselben sechs Zustandsbilder als Raster und wurde von
  // keiner Seite geladen.
  sheets: Object.freeze({
    anim: Object.freeze({ cell: 160, columns: 4, rows: 2, gutter: 4, width: 660, height: 332 }),
  }),
  agents: Object.freeze([
    Object.freeze({
      id: 'shinon',
      name: 'Shinon',
      perspective: 'Die Orchestratorin',
      tagline: 'Planung, Delegation, Überblick',
      accent: '#6ef7c8',
      // Was auf der Buehne unter dem Bild steht. Kein Rollen-Alias, nur Text.
      plate: 'orchestrierung',
      // P9: Avatar-Asset, keine Runtime-Rolle. Nur diese Figur hat einen
      // Zustandsbranch; der Zustand kommt aus AGENT_STATES, nicht aus einem
      // zweiten Enum.
      avatar: Object.freeze({ role: 'orchestrator', stateMachine: true }),
    }),
    Object.freeze({
      id: 'vannon',
      name: 'Vannon',
      perspective: 'Der Solo Developer',
      tagline: 'Richtung, Scope, Umsetzung',
      accent: '#ffae82',
      plate: 'betreiber',
    }),
    Object.freeze({
      id: 'lhytaria',
      name: 'Lhytaria',
      perspective: 'Die Edit-Expertin',
      tagline: 'Präzise Änderungen, Patch-Disziplin',
      accent: '#c29bff',
      plate: 'änderung',
    }),
    Object.freeze({
      id: 'lillith',
      name: 'Lillith',
      perspective: 'The Evil Rein',
      tagline: 'Adversariales Review, Risiko, Gegenprobe',
      accent: '#ff5cae',
      plate: 'gegenprobe',
    }),
    Object.freeze({
      id: 'jenova',
      name: 'Jenova',
      perspective: 'Die Zeugin mit zwei Blicken',
      tagline: 'Unabhängiger Belegabgleich',
      accent: '#78c8ff',
      plate: 'beleg',
    }),
  ]),
})

// Die sechs Zustaende sind die sechs Health-States der Runtime
// (factory/ui/swarm-health.js), nicht eine zweite Erfindung. Label und Farbe
// kommen von dort; hier stehen nur Bildname und Reihenfolge.
export const AGENT_STATES = Object.freeze([
  Object.freeze({ id: 'idle', health: 'idle', label: 'ruht', hex: '#a19280', order: 5, note: 'bereit im Atelier' }),
  Object.freeze({ id: 'active', health: 'running', label: 'schmiedet', hex: '#d7ff3f', order: 0, note: 'arbeitet an einem Auftrag' }),
  Object.freeze({ id: 'review', health: 'verifying', label: 'wägt ab', hex: '#78c8ff', order: 1, note: 'prüft Ergebnis oder Ping' }),
  Object.freeze({ id: 'waiting', health: 'waiting', label: 'harrt', hex: '#ffb84d', order: 2, note: 'wartet auf Queue, Kindjob oder Abruf' }),
  Object.freeze({ id: 'failed', health: 'failed', label: 'gescheitert', hex: '#ff6259', order: 3, note: 'Auftrag fehlgeschlagen oder blockiert' }),
  Object.freeze({ id: 'done', health: 'healthy', label: 'gestärkt', hex: '#6ef7c8', order: 4, note: 'sauber abgeschlossen' }),
])

// Zwei Animationen liegen als echte Frames im Sheet (deterministische
// Ausschnitte des Zustandsbildes). Die restlichen Bewegungen sind CSS-Pläne:
// eine UI braucht keine 12-Frame-Sprites, sie braucht stabile Bilder und
// billige Transformationen.
export const AGENT_ANIMATIONS = Object.freeze([
  Object.freeze({
    id: 'breathe',
    label: 'Atemzug',
    from: 'idle',
    kind: 'sheet',
    row: 0,
    frames: Object.freeze([
      Object.freeze({ scale: 1.0, dx: 0, dy: 0, brightness: 1.0 }),
      Object.freeze({ scale: 1.022, dx: 0, dy: -5, brightness: 1.02 }),
      Object.freeze({ scale: 1.008, dx: 0, dy: -2, brightness: 1.01 }),
      Object.freeze({ scale: 1.0, dx: 0, dy: 3, brightness: 0.985 }),
    ]),
    fps: 2.4,
    loop: true,
    trigger: 'Zustand ruht, keine laufende Arbeit',
    production: 'Bühnenknoten 60 px, Dossier 46 px, Avatar 22 px',
  }),
  Object.freeze({
    id: 'work',
    label: 'Arbeitspuls',
    from: 'active',
    kind: 'sheet',
    row: 1,
    frames: Object.freeze([
      Object.freeze({ scale: 1.012, dx: -2, dy: 0, brightness: 1.0 }),
      Object.freeze({ scale: 1.028, dx: -3, dy: -3, brightness: 1.05 }),
      Object.freeze({ scale: 1.016, dx: -1, dy: -1, brightness: 1.03 }),
      Object.freeze({ scale: 1.004, dx: 0, dy: 1, brightness: 0.99 }),
    ]),
    fps: 4,
    loop: true,
    trigger: 'Zustand schmiedet (Job läuft)',
    production: 'Bühnenknoten, Live-Aktivitätskarte',
  }),
  Object.freeze({
    id: 'wait',
    label: 'Warten',
    from: 'waiting',
    kind: 'css',
    durationMs: 6400,
    loop: true,
    trigger: 'Zustand harrt',
    production: 'Bühnenknoten: 1,6° Neigung, 2 px Schwebe, Amber-Puls am Ring',
  }),
  Object.freeze({
    id: 'weigh',
    label: 'Abwägen',
    from: 'review',
    kind: 'css',
    durationMs: 3200,
    loop: true,
    trigger: 'Zustand wägt ab',
    production: 'Bühnenknoten: Scanlinie über dem Porträt, Ringfarbe Sky',
  }),
  Object.freeze({
    id: 'fail',
    label: 'Bruch',
    from: 'failed',
    kind: 'css',
    durationMs: 420,
    loop: false,
    trigger: 'Zustand gescheitert (einmalig beim Übergang)',
    production: 'Bühnenknoten: 3 px Shake, roter Ringblitz, dann Stillstand',
  }),
  Object.freeze({
    id: 'hold',
    label: 'Abschluss',
    from: 'done',
    kind: 'css',
    durationMs: 900,
    loop: false,
    trigger: 'Zustand gestärkt (einmalig beim Übergang)',
    production: 'Bühnenknoten: grüner Ring, einmaliger Halo, kein Dauerleuchten',
  }),
  Object.freeze({
    id: 'enter',
    label: 'Auftritt',
    from: 'idle',
    kind: 'css',
    durationMs: 320,
    loop: false,
    trigger: 'Knoten erscheint oder Ansicht wechselt',
    production: 'Bühnenknoten: 6 px Rise + Fade, gestaffelt nach Slot',
  }),
])

export function stateById(id) {
  return AGENT_STATES.find((state) => state.id === id) || AGENT_STATES[0]
}

export function agentById(id) {
  return AGENT_ASSETS.agents.find((agent) => agent.id === id) || AGENT_ASSETS.agents[0]
}

export function stateSrc(agentId, stateId) {
  return `states/${agentId}-${stateId}.png`
}

// Der Avatar liest die bereits ausgelieferten Zustands-Freisteller aus
// factory/ui. `stateSrc` bleibt der Pfad des Asset-Labors; diese Funktion ist
// die schmale Bruecke fuer genau eine Figur. Unbekannte Agenten bekommen
// `null`, damit der Aufrufer auf das Portraet zurueckfaellt.
export const AVATAR_AGENT_ID = 'shinon'

export function avatarStateSrc(agentId, stateId) {
  if (String(agentId || '') !== AVATAR_AGENT_ID) return null
  const known = AGENT_STATES.some((state) => state.id === stateId)
  const id = known ? String(stateId) : 'idle'
  return `/ui/state-${AVATAR_AGENT_ID}-${id}-cut.png`
}

export function avatarFallbackSrc(agentId = AVATAR_AGENT_ID) {
  return `/ui/agent-${String(agentId || AVATAR_AGENT_ID)}.png`
}

export function sheetSrc(agentId, kind) {
  return `sheets/${agentId}-${kind}.png`
}

// Ausschnitt eines Sheet-Frames als CSS-Hintergrund. Die Gutters gehoeren zum
// Sheet, nicht zum Frame; wer hier rechnet, muss sie mitrechnen.
export function frameRect(kind, column, row) {
  const sheet = AGENT_ASSETS.sheets[kind]
  return {
    x: sheet.gutter + column * (sheet.cell + sheet.gutter),
    y: sheet.gutter + row * (sheet.cell + sheet.gutter),
    size: sheet.cell,
  }
}
