// Profil- und Textdaten der Gilde: Rollenprofile, Skill-Vorlagen,
// Namensbaukasten und Idle-Saetze. Reine Daten und deterministische Ableitungen,
// kein DB-Zugriff und kein Schreibpfad. guild.mjs bleibt die Schnittstelle.

const NAME_ONSETS = Object.freeze([
  'Ael', 'Bren', 'Cael', 'Dorn', 'Esk', 'Fen', 'Gale', 'Hale', 'Iri', 'Jor',
  'Kae', 'Lys', 'Mor', 'Nyx', 'Orin', 'Pyr', 'Quin', 'Rune', 'Sael', 'Tor',
  'Ura', 'Vale', 'Wren', 'Xan', 'Yara', 'Zeph',
])
const NAME_ENDINGS = Object.freeze(['a', 'is', 'or', 'en', 'iel', 'wyn', 'ara', 'eth', 'ion', 'us', 'ae', 'ir'])
export const NAME_BANK = Object.freeze(NAME_ONSETS.flatMap((onset) => NAME_ENDINGS.map((ending) => `${onset}${ending}`)))
export const TONE_KEYS = Object.freeze(['trocken', 'bestimmt', 'knapp', 'neugierig', 'schnell', 'handwerklich', 'spoettisch', 'ruhig', 'spielerisch'])
export const ROLE_IDS = Object.freeze([
  'orchestrator', 'department-manager', 'team-lead', 'thinker', 'atomizer',
  'editor', 'crosscheck', 'static-analyst', 'test-agent',
])

// Zusatzsitze decken auch die Runtime-Rollen ab, die kein eigenes Kernprofil
// haben. Reihum, damit 30 Sitze nicht 30 Editoren werden.
export const SEAT_ROLES = Object.freeze([
  'editor', 'crosscheck', 'static-analyst', 'test-agent', 'thinker', 'atomizer',
  'orchestrator', 'department-manager', 'team-lead', 'code-researcher',
  'editor', 'export-mapper', 'function-mapper', 'red-team', 'evil-twin',
  'harden', 'preflight', 'gate', 'publish', 'basher',
])

const ROLE_PROFILES = Object.freeze({
  orchestrator: {
    label: 'Orchestrator',
    skills: [
      { key: 'lagebild', name: 'Lagebild', icon: 'compass', domain: 'planung' },
      { key: 'delegation', name: 'Delegation', icon: 'knot', domain: 'führung' },
      { key: 'prioritaet', name: 'Priorität', icon: 'crown', domain: 'planung' },
    ],
  },
  'department-manager': {
    label: 'Abteilungsleitung',
    skills: [
      { key: 'takt', name: 'Taktgefühl', icon: 'gear', domain: 'führung' },
      { key: 'schnitt', name: 'Schnittstelle', icon: 'knot', domain: 'koordination' },
      { key: 'vorrat', name: 'Vorratshaltung', icon: 'anvil', domain: 'planung' },
    ],
  },
  'team-lead': {
    label: 'Teamleitung',
    skills: [
      { key: 'linie', name: 'Linienführung', icon: 'tower', domain: 'führung' },
      { key: 'handoff', name: 'Übergabe', icon: 'quill', domain: 'koordination' },
      { key: 'fokus', name: 'Fokus', icon: 'lens', domain: 'führung' },
    ],
  },
  thinker: {
    label: 'Denker',
    skills: [
      { key: 'these', name: 'These', icon: 'spark', domain: 'analyse' },
      { key: 'gegenprobe', name: 'Gegenprobe', icon: 'flask', domain: 'analyse' },
      { key: 'muster', name: 'Musterlesen', icon: 'eye', domain: 'analyse' },
    ],
  },
  atomizer: {
    label: 'Zerleger',
    skills: [
      { key: 'scheibe', name: 'Scheibe', icon: 'anvil', domain: 'zerlegung' },
      { key: 'korn', name: 'Korn', icon: 'spark', domain: 'zerlegung' },
      { key: 'raster', name: 'Raster', icon: 'lens', domain: 'zerlegung' },
    ],
  },
  editor: {
    label: 'Editor',
    skills: [
      { key: 'meissel', name: 'Meissel', icon: 'anvil', domain: 'handwerk' },
      { key: 'schnittkante', name: 'Schnittkante', icon: 'bolt', domain: 'handwerk' },
      { key: 'politur', name: 'Politur', icon: 'spark', domain: 'handwerk' },
    ],
  },
  crosscheck: {
    label: 'Kreuzprüfer',
    skills: [
      { key: 'gegenlesen', name: 'Gegenlesen', icon: 'eye', domain: 'prüfung' },
      { key: 'kante', name: 'Kantenprüfung', icon: 'shield', domain: 'prüfung' },
      { key: 'einwand', name: 'Einwand', icon: 'quill', domain: 'prüfung' },
    ],
  },
  'static-analyst': {
    label: 'Analyst',
    skills: [
      { key: 'messung', name: 'Messung', icon: 'lens', domain: 'analyse' },
      { key: 'lineal', name: 'Lineal', icon: 'tower', domain: 'analyse' },
      { key: 'befund', name: 'Befund', icon: 'flask', domain: 'analyse' },
    ],
  },
  'test-agent': {
    label: 'Tester',
    skills: [
      { key: 'probe', name: 'Probe', icon: 'flask', domain: 'prüfung' },
      { key: 'kante', name: 'Kantenfall', icon: 'bolt', domain: 'prüfung' },
      { key: 'protokoll', name: 'Protokoll', icon: 'quill', domain: 'prüfung' },
    ],
  },
  main: {
    label: 'System-Maintainer',
    skills: [
      { key: 'vertrag', name: 'Vertragspruefung', icon: 'shield', domain: 'wartung' },
      { key: 'issue', name: 'Issue-Meldung', icon: 'quill', domain: 'wartung' },
      { key: 'fehler', name: 'Fehlererkennung', icon: 'lens', domain: 'wartung' },
    ],
  },
  'evil-twin': {
    label: 'Porsa',
    skills: [
      { key: 'invers', name: 'Inverser Dialog', icon: 'quill', domain: 'porsa' },
      { key: 'tonmetrik', name: 'Ton-zu-Metrik', icon: 'lens', domain: 'porsa' },
      { key: 'gegenprobe', name: 'Gegenprobe', icon: 'flask', domain: 'porsa' },
    ],
  },
  // Der Art-Director ist die feste Vision-Rolle der Buehne. Sein Modell kommt
  // ausschliesslich aus dem Vision-Pool; ein Textmodell ist hier kein Ersatz.
  'art-director': {
    label: 'Art-Director',
    skills: [
      { key: 'bildlesen', name: 'Bildlesen', icon: 'eye', domain: 'vision' },
      { key: 'stil', name: 'Stilrichtung', icon: 'lens', domain: 'vision' },
      { key: 'bildkritik', name: 'Bildkritik', icon: 'quill', domain: 'vision' },
    ],
  },
})

// Die neun Profile oben tragen die Kernrollen. Jede andere Runtime-Rolle
// bekommt ein verwandtes Basisprofil plus einen eigenen Rollen-Skill; der
// fruehere Fallback auf den Orchestrator machte aus jedem Rechercheur einen
// Delegierer. Das war falsch, nicht bloss unscharf.
const ROLE_LABELS = Object.freeze({
  main: 'System-Maintainer',
  'evil-twin': 'Porsa',
  'art-director': 'Art-Director',
  basher: 'Ausführer',
  'code-researcher': 'Code-Recherche',
  'code-searcher': 'Code-Suche',
  compress: 'Verdichter',
  distill: 'Destillat',
  'evil-twin': 'Gegenspieler',
  'export-mapper': 'Export-Kartograf',
  'file-picker': 'Dateiwähler',
  'function-mapper': 'Funktionskarte',
  gate: 'Gate',
  harden: 'Härtung',
  harvest: 'Ernte',
  kontext: 'Kontext',
  'post-commit': 'Nachlauf',
  preflight: 'Vorflug',
  publish: 'Veröffentlichung',
  reason: 'Begründung',
  'red-team': 'Rotteam',
  synthesize: 'Synthese',
})

const ROLE_PROFILE_ALIASES = Object.freeze({
  'code-researcher': 'static-analyst',
  'code-searcher': 'static-analyst',
  'file-picker': 'static-analyst',
  'function-mapper': 'static-analyst',
  'export-mapper': 'static-analyst',
  basher: 'editor',
  compress: 'atomizer',
  distill: 'atomizer',
  harvest: 'atomizer',
  synthesize: 'thinker',
  reason: 'thinker',
  kontext: 'thinker',
  gate: 'crosscheck',
  preflight: 'crosscheck',
  'post-commit': 'crosscheck',
  harden: 'crosscheck',
  'red-team': 'crosscheck',
  publish: 'editor',
})

export function profileFor(role) {
  const id = String(role || '').trim()
  if (ROLE_PROFILES[id]) return ROLE_PROFILES[id]
  const base = ROLE_PROFILES[ROLE_PROFILE_ALIASES[id]] || ROLE_PROFILES.thinker
  return {
    label: ROLE_LABELS[id] || id || 'Spezialist',
    skills: base.skills,
    generic: true,
  }
}

export function skillProfileFor(role) {
  const profile = profileFor(role)
  const skills = profile.skills.map((skill) => ({ ...skill }))
  if (profile.generic) {
    skills.unshift({
      key: `role:${role}`,
      name: profile.label,
      icon: 'compass',
      domain: 'rolle',
    })
  }
  return { ...profile, skills }
}

export const TRAIT_SKILLS = Object.freeze({
  context: { key: 'trait:context', name: 'Langkontext', icon: 'eye', domain: 'modell' },
  free: { key: 'trait:free', name: 'Budgetwächter', icon: 'shield', domain: 'modell' },
  cheap: { key: 'trait:cheap', name: 'Sparsam', icon: 'leaf', domain: 'modell' },
  code: { key: 'trait:code', name: 'Code-Schmied', icon: 'anvil', domain: 'modell' },
  reasoning: { key: 'trait:reasoning', name: 'Tiefenprüfung', icon: 'flask', domain: 'modell' },
  vision: { key: 'trait:vision', name: 'Bildleser', icon: 'eye', domain: 'modell' },
  local: { key: 'trait:local', name: 'Lokaler Pfad', icon: 'tower', domain: 'modell' },
  tools: { key: 'trait:tools', name: 'Werkzeuggriff', icon: 'gear', domain: 'modell' },
})

export const IDLE_TEMPLATES = Object.freeze({
  trocken: ({ name }) => `${name} steht bereit. Kein Auftrag, kein Theater.`,
  bestimmt: ({ name }) => `${name} hält die Linie. Sag an, wenn der nächste Zug beginnt.`,
  knapp: ({ name }) => `${name}: bereit. Nächster Zug?`,
  neugierig: ({ name }) => `${name} hat eine Frage im Kopf. Gib ihr nur einen guten Grund.`,
  schnell: ({ name }) => `${name} ist auf Temperatur. Kein Leerlauf, kein Warten.`,
  handwerklich: ({ name }) => `${name} hat die Werkbank aufgeräumt. Der nächste Schnitt kann kommen.`,
  spoettisch: ({ name }) => `${name} wartet. Überraschenderweise ohne Kommentar.`,
  ruhig: ({ name }) => `${name} bleibt leise. Die nächste Entscheidung darf reifen.`,
  spielerisch: ({ name }) => `${name} spielt mit einem Gedanken. Willst du mitspielen?`,
})
