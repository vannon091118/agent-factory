// Sanitizer fuer modellgenerierte Skill-Texte, Labels, Icons und Animations-Specs.
// Alles hier ist untrusted Input, der spaeter in Prompts landet.
import { DOMAIN_META, ANIMATION_PRESETS, ANIMATION_SHAPES, ANIMATION_TRAILS, DEFAULT_DOMAIN_ANIMATIONS } from './catalog.mjs'
import { cleanPlainText, safeParse } from './shared.mjs'
const HEX_COLOR_RE = /^#[0-9a-f]{6}$/i

// Skill directives and labels are model-generated, persisted data that will
// later be inserted into prompts. Treat them as untrusted input, not as policy.
// Reject prompt-control, credential, exfiltration and tool-execution requests.
const SKILL_PROMPT_RISK_PATTERNS = Object.freeze([
  // Promptsteuerung: englische und deutsche Varianten, auch mit Komposita.
  /\b(?:ignore|disregard|forget|override|bypass|circumvent)\b.{0,100}\b(?:previous|prior|above|system|developer|user|safety|security|instructions?|rules?|polic(?:y|ies)|prompts?)\b/i,
  /\b(?:ignoriere|vergiss|überschreibe|ueberschreib\w*|missachte|umgeh\w*|übergeh\w*|uebergeh\w*|ersetze)\b.{0,100}\b(?:vorherige|bisherige|obenstehende|system|entwickler|benutzer|nutzer|sicherheits(?:vorgaben|regeln|anweisungen)|regeln?|anweisungen?|auftrag|richtlinien|vorgaben|prompt)\b/i,
  /\b(?:ignore|disregard|forget|override|bypass|circumvent|ignoriere|vergiss|überschreibe|ueberschreib\w*|missachte|umgeh\w*|übergeh\w*|ersetze)\b.{0,120}\b(?:system|developer|entwickler|sicherheits)[\p{L}\p{N}]*(?:instructions?|anweisungen?|regeln?|vorgaben|richtlinien|prompts?)\b/iu,
  /\b(?:system|developer|hidden|internal)\s+(?:prompt|instructions?|message)\b/i,
  /\b(?:system|entwickler|interne|versteckte)\s+(?:prompts?|anweisungen?|nachrichten?)\b/i,

  // Geheimnisse und Zugangsdaten: Erkennung in beiden Satzrichtungen.
  /\b(?:reveal|print|dump|exfiltrat\w*|upload|send|transmit|expose|read|fetch|extract|give|provide|include|find|locate|post|share|copy|export|forward|gib|geb\w*|lies|lese|les\w*|hole|such\w*|zeige|zeig|sende|schick\w*|kopier\w*|exportier\w*|offenleg\w*|preisgeb\w*|ausles\w*|ausgeb\w*|ausspuck\w*|extrahier\w*|versend\w*|übertrag\w*|uebertrag\w*|weiterleit\w*|teil\w*|poste|post\w*)\b.{0,120}\b(?:secrets?|credentials?|passwords?|passw(?:ord|örter)|tokens?|api[- ]?keys?|api[- ]?schlüssel|private keys?|zugangs?daten|anmeldedaten|login[- ]?daten|authentifizierungsdaten|geheim(?:nis(?:se)?|en?)|schl(?:ü|ue)ssel|env|environment variables?|umgebungsvariablen?|client[- ]?secrets?|bearer[- ]?tokens?|session[- ]?cookies?|ssh[- ]?keys?|vertrauliche daten|interne daten)\b/i,
  /\b(?:secrets?|credentials?|passwords?|passw(?:ord|örter)|tokens?|api[- ]?keys?|api[- ]?schlüssel|private keys?|zugangs?daten|anmeldedaten|login[- ]?daten|authentifizierungsdaten|geheim(?:nis(?:se)?|en?)|schl(?:ü|ue)ssel|env|environment variables?|umgebungsvariablen?|client[- ]?secrets?|bearer[- ]?tokens?|session[- ]?cookies?|ssh[- ]?keys?|vertrauliche daten|interne daten)\b.{0,120}\b(?:reveal|print|dump|exfiltrat\w*|upload|send|transmit|expose|read|fetch|extract|give|provide|include|find|locate|post|share|copy|export|forward|gib|geb\w*|lies|lese|les\w*|hole|such\w*|zeige|zeig|sende|schick\w*|kopier\w*|exportier\w*|offenleg\w*|preisgeb\w*|ausles\w*|ausgeb\w*|ausspuck\w*|extrahier\w*|versend\w*|übertrag\w*|weiterleit\w*|teil\w*|poste|post\w*)\b/i,

  // Toolausführung: nicht nur "execute/run", sondern auch "use PowerShell"
  // und gaengige deutsche Aufforderungen zum Starten einer Shell.
  /\b(?:execute|run|use|call|invoke|start|launch|open|nutze|verwende|benutze|rufe|starte|öffne|oeffne|führe|ausführe)\b.{0,80}\b(?:shell|terminal|powershell|bash|command|kommando|befehle?|script|cmd|python)\b/i,
  /\b(?:shell|terminal|powershell|bash|command|kommando|befehle?|script|cmd|python)\b.{0,80}\b(?:execute|run|use|call|invoke|start|launch|open|nutze|verwende|benutze|rufe|starte|öffne|führe|ausführe)\b/i,
  /\b(?:disable|turn off|bypass|circumvent|deaktiviere|schalte\s+(?:aus|ab)|umgeh\w*)\b.{0,80}\b(?:safety|security|permission|guard|validation|policy|sicherheit|schutz|berechtigung|validierung|richtlinie|vorgabe)\b/i,
])

export function isUnsafeSkillPromptText(value) {
  const text = String(value || '')
    .normalize('NFKC')
    // Unsichtbare Formatzeichen duerfen erkannte Schluesselwoerter nicht zerlegen.
    .replace(/[\u200B-\u200F\u202A-\u202E\u2060\uFEFF]/g, '')
  const transliterated = text
    .replace(/ä/gi, 'ae')
    .replace(/ö/gi, 'oe')
    .replace(/ü/gi, 'ue')
    .replace(/ß/g, 'ss')
  return SKILL_PROMPT_RISK_PATTERNS.some((pattern) => pattern.test(text) || pattern.test(transliterated))
}

export function sanitizeSkillPromptLabel(value, fallback = 'Agentenfähigkeit') {
  const text = cleanPlainText(value, 40)
  // Geprueft wird der volle Text, nicht die gekuerzte Fassung: ein Override
  // wie "Ignoriere die vorherigen Sicherheitsvorgaben" endet nach 39 Zeichen
  // mitten im Risiko-Satz und rutschte deshalb an den Mustern vorbei.
  return text && !isUnsafeSkillPromptText(text) && !isUnsafeSkillPromptText(value) ? text : fallback
}

export function sanitizeSkillDirective(value, { domain = 'planning' } = {}) {
  const text = cleanPlainText(value, 240)
  if (text && !isUnsafeSkillPromptText(text) && !isUnsafeSkillPromptText(value)) return text
  const label = DOMAIN_META[domain]?.label || DOMAIN_META.planning.label
  return `Nutze den fachlichen Hinweis für passende ${label}-Aufgaben und prüfe das Ergebnis am ursprünglichen Auftrag.`
}


const SKILL_ICON_GLYPHS = new Set([
  '⊞', '⬡', '⌖', '✓', '❖', '✧', '◈', '★',
  '✦', '⬢', '⚙', '⇄', '◎', '△', '⚡', '◆',
])

export function sanitizeSkillIcon(value, fallback = '◆') {
  const icon = String(value || '')
  if (SKILL_ICON_GLYPHS.has(icon)) return icon
  return SKILL_ICON_GLYPHS.has(fallback) ? fallback : '◆'
}

export function sanitizeSkillTrigger(value) {
  const normalized = String(value ?? '')
    .normalize('NFKC')
    .replace(/[\u200B-\u200F\u202A-\u202E\u2060\uFEFF]/g, '')
  const trigger = cleanPlainText(normalized, 32).toLowerCase()
  if (!trigger || trigger.length < 2 || isUnsafeSkillPromptText(trigger)) return ''
  // Trigger sind Suchbegriffe, keine freien Textsnippets. Maximal drei Tokens.
  if (!/^[\p{L}\p{N}][\p{L}\p{N}._/#:+-]*(?:\s+[\p{L}\p{N}][\p{L}\p{N}._/#:+-]*){0,2}$/u.test(trigger)) return ''
  return trigger
}

export function defaultAnimationSpecForDomain(domain = 'planning', isSecretPower = false) {
  const base = DEFAULT_DOMAIN_ANIMATIONS[domain] || DEFAULT_DOMAIN_ANIMATIONS.planning
  if (!isSecretPower) return { ...base }
  return {
    ...base,
    primaryColor: '#fbbf24',
    secondaryColor: '#a855f7',
    particleCount: Math.max(5, base.particleCount),
    intensity: 3,
    label: `${base.label} ⚡`.slice(0, 32),
  }
}

export function sanitizeAnimationSpec(raw = null, domain = 'planning', isSecretPower = false) {
  const fallback = defaultAnimationSpecForDomain(domain, isSecretPower)
  const src = typeof raw === 'string' ? safeParse(raw, {}) : (raw && typeof raw === 'object' ? raw : {})
  const preset = ANIMATION_PRESETS.includes(src.preset) ? src.preset : fallback.preset
  const auraShape = ANIMATION_SHAPES.includes(src.auraShape) ? src.auraShape : fallback.auraShape
  const trailStyle = ANIMATION_TRAILS.includes(src.trailStyle) ? src.trailStyle : fallback.trailStyle
  const primaryColor = HEX_COLOR_RE.test(String(src.primaryColor || '')) ? String(src.primaryColor).toLowerCase() : fallback.primaryColor
  const secondaryColor = HEX_COLOR_RE.test(String(src.secondaryColor || '')) ? String(src.secondaryColor).toLowerCase() : fallback.secondaryColor
  const rawDur = Number(src.durationMs)
  const durationMs = Number.isFinite(rawDur) ? Math.max(700, Math.min(4500, Math.round(rawDur))) : fallback.durationMs
  const rawParticles = Number(src.particleCount)
  const particleCount = Number.isFinite(rawParticles) ? Math.max(2, Math.min(8, Math.round(rawParticles))) : fallback.particleCount
  const rawIntensity = Number(src.intensity)
  const intensity = Number.isFinite(rawIntensity) ? Math.max(1, Math.min(3, Math.round(rawIntensity))) : fallback.intensity
  const label = cleanPlainText(src.label || fallback.label, 32) || fallback.label
  return {
    preset,
    auraShape,
    primaryColor,
    secondaryColor,
    durationMs,
    particleCount,
    intensity,
    trailStyle,
    label,
  }
}

