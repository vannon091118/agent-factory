// Die Besetzung des Leitstands. Ein Pool aus dreissig Gesichtern, nicht neun
// Platzhalter: jede Rolle hat ihr eigenes Portraet, und zwei Instanzen
// derselben Rolle bekommen nicht dasselbe Gesicht. Der Pool ist gross genug
// fuer ein Board mit zwoelf Agenten und eine Gilde mit dreissig Identitaeten.
//
// Die fuenf erzaehlerischen Perspektiven sind der Kern-Cast:
//   Shinon   Orchestrierung
//   Vannon   Betreiber (Eigentuemerplatte, kein Agentenknoten)
//   Lhytaria praezise Aenderungen
//   Lillith  adversariales Review (evil-twin)
//   Jenova   unabhaengiger Belegabgleich (crosscheck)
// Die uebrigen Rollen tragen eigene Gesichter mit eigener Aesthetik, aber
// dieselbe Welt: warme Werkstatt, ein Signal-Gruen, ruhige Palette.
//
// Fantasy-Register, keine Zitate: jede Figur ist eine Gattung (Sukkubus,
// Androidin, Teufelsmaedchen, Spiegelzeugin, Gargoyle, Ork, Kobold ...), keine
// bekannte Figur aus einem fremden Werk. Jedes Gesicht traegt genau drei
// Merkmale, und kein Paar teilt mehr als eines davon — das ist die Abnahme,
// nicht der Geschmack. `PORTRAIT_MARKS` ist die Quelle; `test:portraits`
// prueft Anzahl, Eindeutigkeit und Paarueberschneidung.
//
// Namensregel: Nur der Kern-Cast und die sechs verbliebenen Seed-Rollen tragen
// einen Personennamen. Unbekannte Rollen zeigen ihren Rollennamen — hier wird
// kein Name erfunden.
export const CORE = Object.freeze([
  { id: 'shinon', role: 'orchestrator', name: 'Shinon', accent: '#6ef7c8', perspective: 'Die Orchestratorin' },
  { id: 'vannon', role: 'main', name: 'Vannon', accent: '#ffae82', perspective: 'Der Solo Developer' },
  { id: 'lhytaria', role: 'editor', name: 'Lhytaria', accent: '#c29bff', perspective: 'Die Edit-Expertin' },
  { id: 'lillith', role: 'evil-twin', name: 'Lillith', accent: '#ff5cae', perspective: 'The Evil Rein' },
  { id: 'jenova', role: 'crosscheck', name: 'Jenova', accent: '#78c8ff', perspective: 'Die Zeugin mit zwei Blicken' },
])

// P9: Avatar-Persona. Nur eine Figur traegt Zustandsbilder; alle anderen
// Rollen bleiben beim Portraet. Der Name kommt aus CORE, nicht aus einer
// zweiten Tabelle im Browser. `legacy-shinon` zeigt dieselbe Figur, weil das
// die Rolle des bestehenden Legacy-Agenten ist.
const CORE_BY_ID = new Map(CORE.map((entry) => [entry.id, entry]))
function avatarPersona(role, coreId) {
  const entry = CORE_BY_ID.get(coreId)
  return Object.freeze({
    id: entry.id,
    role,
    name: entry.name,
    accent: entry.accent,
    perspective: entry.perspective,
  })
}
export const AVATAR_PERSONAS = Object.freeze({
  orchestrator: avatarPersona('orchestrator', 'shinon'),
  'legacy-shinon': avatarPersona('legacy-shinon', 'shinon'),
})

export function avatarPersonaFor(role) {
  return AVATAR_PERSONAS[String(role || '')] || null
}

// Rollen mit eigenem Portraet. Der Schluessel ist die Job-Rolle, der Wert die
// Pool-ID. Jede aktive Rolle aus factory/jobs/*.json steht hier; `runner` ist
// der Reserveplatz fuer volle Boards.
// Die fuenf Legacy-Gesichter gehoeren ab jetzt den Legacy-Rollen
// (legacy-*). Projektrollen duerfen sie nicht mehr leihen. Bis eigene
// Portraets existieren, tragen diese fuenf Rollen die neutrale Reserve.
const PROJECT_NEUTRAL = 'runner'
export const ROLE_PORTRAIT = Object.freeze({
  orchestrator: PROJECT_NEUTRAL,
  main: PROJECT_NEUTRAL,
  editor: PROJECT_NEUTRAL,
  'evil-twin': PROJECT_NEUTRAL,
  crosscheck: PROJECT_NEUTRAL,
  'legacy-shinon': 'shinon',
  'legacy-vannon': 'vannon',
  'legacy-lhytaria': 'lhytaria',
  'legacy-lillith': 'lillith',
  'legacy-jenova': 'jenova',
  'department-manager': 'department-manager',
  'team-lead': 'team-lead',
  thinker: 'thinker',
  atomizer: 'atomizer',
  'static-analyst': 'static-analyst',
  'test-agent': 'test-agent',
  'code-searcher': 'code-searcher',
  'code-researcher': 'code-researcher',
  basher: 'basher',
  compress: 'compress',
  distill: 'distill',
  'export-mapper': 'export-mapper',
  'file-picker': 'file-picker',
  'function-mapper': 'function-mapper',
  gate: 'gate',
  harden: 'harden',
  harvest: 'harvest',
  kontext: 'kontext',
  'post-commit': 'post-commit',
  preflight: 'preflight',
  publish: 'publish',
  reason: 'reason',
  'red-team': 'red-team',
  synthesize: 'synthesize',
  'git-scout': 'code-searcher',
  'git-rebaser': 'basher',
  'git-conflict-thinker': 'reason',
  'git-integrator': 'post-commit',
})

// Die sichtbare Reihenfolge des Pools. Zuerst der Kern-Cast, dann die Rollen.
export const POOL = Object.freeze([...new Set([
  ...CORE.map((entry) => entry.id),
  ...Object.entries(ROLE_PORTRAIT)
    .filter(([, id]) => !CORE.some((entry) => entry.id === id))
    .map(([, id]) => id),
  'runner',
])])

// Drei Merkmale pro Gesicht. Wer ein Bild neu zieht, aendert hier die Merkmale
// mit — nicht stillschweigend das PNG. Die Texte beschreiben, was im Bild
// tatsaechlich zu sehen ist; sie sind keine Wunschliste.
export const PORTRAIT_MARKS = Object.freeze({
  shinon: { archetype: 'Sukkubus-Orchestratorin', marks: ['Elfenbeinhörner', 'gefaltete Fledermausflügel', 'grüne Dirigierfäden'] },
  vannon: { archetype: 'Schmiedemeister', marks: ['rußiges Stirnband', 'Schutzbrille im Haar', 'Hammer mit Funken'] },
  lhytaria: { archetype: 'Uhrwerk-Androidin', marks: ['Segmentnähte im Porzellangesicht', 'Messingzahnrad an der Schläfe', 'silberne Pinzette'] },
  lillith: { archetype: 'Teufelsmädchen', marks: ['zwei rote Hörner', 'Spatenschwanz', 'einzelner Fangzahn'] },
  jenova: { archetype: 'Spiegelzeugin', marks: ['Silberhaar mit rosafarbenem Schimmer', 'Heterochromie aus Rot und Grau', 'rot-schwarze Reißverschlussjacke'] },
  'department-manager': { archetype: 'Drachenblut-Quartiermeisterin', marks: ['Drachenschuppen-Schulter', 'bernsteinfarbene Augen', 'Buch am Gürtel'] },
  'team-lead': { archetype: 'Zwergen-Feldwebel', marks: ['Kupferbart mit Ringen', 'Signalpfeife im Mundwinkel', 'eiserner Halsreif'] },
  thinker: { archetype: 'Orakel', marks: ['milchige Augen', 'Mondsichel-Reif', 'schwebende Tintentropfen'] },
  atomizer: { archetype: 'Alchemistin', marks: ['Messingbrille mit grünen Gläsern', 'Brandnarbe an der Schläfe', 'Glasretorte'] },
  'static-analyst': { archetype: 'Runenleserin', marks: ['Runen auf der Wange', 'Kette aus Rechenpfennigen', 'schwerer Foliant'] },
  'test-agent': { archetype: 'Golem-Tüftlerin', marks: ['Lehmgolem auf der Schulter', 'Meißel in der Hand', 'geflickte Schürze'] },
  'code-searcher': { archetype: 'Spurenleserin', marks: ['Federkapuze', 'Narbe über der Nase', 'Messingfernrohr'] },
  'code-researcher': { archetype: 'Archivmagier', marks: ['Halbmondbrille', 'Eule auf der Schulter', 'Tintenfinger'] },
  basher: { archetype: 'Ork-Schmied', marks: ['Stoßzähne', 'graugrüne Haut', 'Eisenkette'] },
  compress: { archetype: 'Gargoyle', marks: ['einzelnes Stirnhorn', 'grün glühende Steinrisse', 'gefaltete Steinflügel'] },
  distill: { archetype: 'Hexe', marks: ['Spitzhut mit Amuletten', 'schwarze Katze', 'Kupferkessel'] },
  'export-mapper': { archetype: 'Kartograf', marks: ['Sternkarte', 'Messingsextant', 'Narbe an der Braue'] },
  'file-picker': { archetype: 'Schlüsselmeisterin', marks: ['Rabenfederumhang', 'Schlüsselring', 'weiße Haarsträhne'] },
  'function-mapper': { archetype: 'Spinnmagierin', marks: ['Mottenflügel hinter den Ohren', 'Silberfäden', 'Nadel am Gürtel'] },
  gate: { archetype: 'Torwächter-Troll', marks: ['moosgrüne Steinhaut', 'übergroßer Tor-Schlüssel', 'Handlaterne'] },
  harden: { archetype: 'Walküre', marks: ['geflügelter Helm', 'blonder Zopf', 'Rundschild auf dem Rücken'] },
  harvest: { archetype: 'Druidin', marks: ['Hirschgeweih', 'Moosumhang', 'Schale mit leuchtenden Samen'] },
  kontext: { archetype: 'Sphinx', marks: ['Löwenohren', 'Federkranz', 'Schriftrolle'] },
  'post-commit': { archetype: 'Zeitmönch', marks: ['Uhr-Tätowierung am Kopf', 'Sanduhr am Hals', 'Zahnrad-Rosenkranz'] },
  preflight: { archetype: 'Greifenreiterin', marks: ['Feder-Schulterplatte', 'Fliegerbrille', 'Windnarbe'] },
  publish: { archetype: 'Herold', marks: ['Federhut', 'Messingtrompete', 'Wappenrock mit grünem Zeichen'] },
  reason: { archetype: 'Vampirgelehrter', marks: ['hoher Stehkragen', 'blasse Haut', 'Kelch mit dunklem Rot'] },
  'red-team': { archetype: 'Schattenassassine', marks: ['rote Halbmaske', 'zwei Dolche', 'zerrissener roter Schal'] },
  synthesize: { archetype: 'Chimärenbeschwörerin', marks: ['verschiedenfarbige Augen', 'zwei schwebende Leuchtkugeln', 'genähter Lederkragen'] },
  runner: { archetype: 'Kobold-Bote', marks: ['große Fledermausohren', 'Ledertasche über der Brust', 'geschuppte Unterarme'] },
})

const ROLE_ACCENT = Object.freeze({
  orchestrator: '#6ef7c8',
  main: '#ffae82',
  editor: '#c29bff',
  'evil-twin': '#ff5cae',
  crosscheck: '#78c8ff',
  'department-manager': '#a58cff',
  'team-lead': '#ff9d6e',
  thinker: '#7fb2ff',
  atomizer: '#ff9ec4',
  'static-analyst': '#a8e6cf',
  'test-agent': '#ffc9a8',
  'code-searcher': '#8ae0a8',
  'code-researcher': '#e8c79a',
  basher: '#d98c6a',
  compress: '#b9c6d8',
  distill: '#e0a95e',
  'export-mapper': '#8f9cff',
  'file-picker': '#d8b46a',
  'function-mapper': '#6ad4e0',
  gate: '#e06a5e',
  harden: '#a9b4c2',
  harvest: '#9fd66a',
  kontext: '#b08ae0',
  'post-commit': '#c9a77a',
  preflight: '#e0d06a',
  publish: '#7aa8e0',
  reason: '#b79ae0',
  'red-team': '#ff7a6e',
  synthesize: '#6ae0c0',
  'git-scout': '#8ae0a8',
  'git-rebaser': '#d98c6a',
  'git-conflict-thinker': '#b79ae0',
  'git-integrator': '#c9a77a',
  runner: '#c9b8a0',
})

// Die Laufzeitnamen der neun Seed-Rollen. Sie bleiben, wie sie sind: die fuenf
// Perspektiven stiften das Gesicht, nicht einen zweiten Namen im Chat. Wer hier
// umbenennt, muss Intake-Prompt, Direktkanal, Ambient-Zeilen und die Seed-CSV
// mitziehen — ein eigener Auftrag, kein Nebenprodukt einer Bildrunde.
const CAST_NAMES = Object.freeze({
  orchestrator: 'Kuro',
  'department-manager': 'Aoi',
  'team-lead': 'Ren',
  thinker: 'Sora',
  atomizer: 'Mio',
  editor: 'Yui',
  crosscheck: 'Nao',
  'static-analyst': 'Hana',
  'test-agent': 'Rin',
  'legacy-shinon': 'Shinon',
  'legacy-vannon': 'Vannon',
  'legacy-lhytaria': 'Lhytaria',
  'legacy-lillith': 'Lillith',
  'legacy-jenova': 'Jenova',
})

// Neun feste Rollenplaetze fuer Team- und Wachstumsleisten. Reihenfolge und
// Rollen bleiben, weil die Leisten danach gruppieren; nur Name und Gesicht
// kommen aus dem neuen Cast.
export const CAST = Object.freeze([
  'orchestrator',
  'department-manager',
  'team-lead',
  'thinker',
  'atomizer',
  'editor',
  'crosscheck',
  'static-analyst',
  'test-agent',
].map((role) => ({
  role,
  name: CAST_NAMES[role],
  accent: ROLE_ACCENT[role],
  portrait: portraitById(ROLE_PORTRAIT[role]),
})))

const SLOT = new Map(CAST.map((entry, index) => [entry.role, index]))
const HASH_FALLBACKS = 12 // Palette fuer unbekannte Rollen

function hashOf(value) {
  const text = String(value ?? '')
  let hash = 0
  for (const char of text) hash = (hash * 31 + char.charCodeAt(0)) >>> 0
  return hash
}

// Derselbe Rollenname ergibt denselben Slot. Kein Math.random: ein Reload
// darf kein neues Gesicht wuerfeln.
export function slotFor(role) {
  const key = String(role || '')
  const fixed = SLOT.get(key)
  if (fixed !== undefined) return fixed
  return hashOf(key) % CAST.length
}

export function poolIdFor(role) {
  const key = String(role || '')
  return ROLE_PORTRAIT[key] || POOL[hashOf(key) % POOL.length]
}

export function portraitById(poolId) {
  const id = POOL.includes(poolId) ? poolId : 'runner'
  return '/ui/agent-' + id + '.png'
}

export function portraitSrc(role) {
  return portraitById(poolIdFor(role))
}

export function accentFor(role) {
  const key = String(role || '')
  return ROLE_ACCENT[key] || ['#6ef7c8', '#c29bff', '#ffae82', '#78c8ff', '#ff9ec4', '#a8e6cf',
    '#ffe08a', '#d8b4ff', '#ffc9a8', '#8ae0a8', '#b9c6d8', '#e0a95e'][hashOf(key) % HASH_FALLBACKS]
}

export function nameFor(role) {
  const key = String(role || '')
  return CAST_NAMES[key] || key
}

export function castEntry(role) {
  return CAST[slotFor(role)]
}

// Instanz-Zuweisung. Rolle zuerst: die erste Instanz einer Rolle traegt das
// Rollengesicht, jede weitere weicht deterministisch auf einen freien Platz aus.
// Derselbe Agent behaelt sein Gesicht ueber Reloads, und keine zwei sichtbaren
// Agenten teilen sich eines, solange der Pool reicht.
export function assignPortraits(agents = []) {
  const taken = new Set()
  const assignment = new Map()
  const seen = new Set()
  const ordered = []
  for (const entry of agents) {
    const id = typeof entry === 'string' ? entry : String(entry?.id ?? '')
    const role = typeof entry === 'string' ? '' : String(entry?.role ?? '')
    if (!id || seen.has(id)) continue
    seen.add(id)
    ordered.push({ id, role })
  }
  ordered.sort((a, b) => (a.id < b.id ? -1 : a.id > b.id ? 1 : 0))

  // Durchlauf 1: das Rollengesicht, wenn es noch frei ist.
  const rest = []
  for (const entry of ordered) {
    const index = POOL.indexOf(ROLE_PORTRAIT[entry.role])
    if (index >= 0 && !taken.has(index)) {
      taken.add(index)
      assignment.set(entry.id, POOL[index])
    } else {
      rest.push(entry)
    }
  }

  // Durchlauf 2: Kollisionen und unbekannte Rollen. Eine zweite Instanz nimmt
  // zuerst die Reserve, statt sich das Gesicht einer fremden Rolle zu leihen.
  const RESERVE = POOL.indexOf('runner')
  for (const entry of rest) {
    const start = ROLE_PORTRAIT[entry.role] ? RESERVE : hashOf(entry.id) % POOL.length
    for (let step = 0; step < POOL.length; step += 1) {
      const index = (start + step) % POOL.length
      if (taken.has(index)) continue
      taken.add(index)
      assignment.set(entry.id, POOL[index])
      break
    }
  }
  return assignment
}
