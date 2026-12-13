// Extrahiert die Design-Primitives aus den CSS-Quellen des Leitstands.
// Kein npx-Paket, kein Live-Browser: die Quelle ist der Baum, nicht eine
// oeffentliche Seite. Das Ergebnis ist ein Starter-Satz, keine Autoritaet.
import { mkdirSync, readFileSync, readdirSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'

const UI = 'factory/ui'
const OUT = 'artifacts/kapitel6/design-system'
const files = readdirSync(UI).filter((name) => name.endsWith('.css')).sort()
const css = Object.fromEntries(files.map((name) => [name, readFileSync(join(UI, name), 'utf8')]))
const all = files.map((name) => css[name]).join('\n')

const stripComments = (text) => text.replace(/\/\*[\s\S]*?\*\//g, '')
const rootBlocks = [...all.matchAll(/:root\s*\{([\s\S]*?)\}/g)].map((match) => stripComments(match[1])).join('\n')
const vars = {}
for (const match of rootBlocks.matchAll(/--([\w-]+)\s*:\s*([^;]+);/g)) vars[match[1]] = match[2].trim()

const isColor = (value) => /^(#[0-9a-f]{3,8}|rgba?\(|hsla?\()/i.test(value)
const byName = (pattern) => Object.fromEntries(Object.entries(vars).filter(([name]) => pattern.test(name)))

const colors = Object.fromEntries(Object.entries(vars).filter(([name, value]) => isColor(value) && !/^--(shadow|rim)/.test(name)))
const typography = byName(/^(mono|display|serif|sans)$/)
const radii = byName(/^r-/)
const spacing = byName(/^(pad|gap|dock-h)$/)
const fontSizes = byName(/^fs-/)
const lineHeights = byName(/^lh-/)
const tracking = byName(/^track-/)

const colorPattern = /#[0-9a-f]{3,8}\b|rgba?\([^)]*\)|hsla?\([^)]*\)/gi
const bodyWithoutRoot = files
  .map((name) => css[name].replace(/:root\s*\{[\s\S]*?\}/g, ''))
  .join('\n')
const literals = {}
for (const match of stripComments(bodyWithoutRoot).matchAll(colorPattern)) {
  const value = match[0].replace(/\s+/g, ' ').replace(/,\s*\)/, ')')
  const key = value.toLowerCase()
  literals[key] = (literals[key] || 0) + 1
}
const literalEntries = Object.entries(literals).sort((a, b) => b[1] - a[1])
const literalTotal = literalEntries.reduce((sum, [, count]) => sum + count, 0)

const usage = {}
for (const match of all.matchAll(/var\(--([\w-]+)/g)) usage[match[1]] = (usage[match[1]] || 0) + 1
const defined = Object.keys(vars)
const definedUnused = defined.filter((name) => !usage[name]).sort()
const usedUndefined = Object.keys(usage).filter((name) => !defined.includes(name)).sort()

const tokens = {
  source: {
    files,
    revision: 'debf27a',
    extractedAt: '2026-12-09',
    note: 'Aus den CSS-Quellen extrahiert; kein oeffentlicher Live-Lauf, keine Autoritaet fuer Komponenten.',
  },
  colors,
  typography,
  radii,
  spacing,
  fontSizes,
  lineHeights,
  tracking,
  audit: {
    tokensDefined: defined.length,
    tokensUsed: Object.keys(usage).length,
    definedUnused,
    usedUndefined,
    hardcodedColorOccurrences: literalTotal,
    hardcodedColorUnique: literalEntries.length,
    topLiterals: literalEntries.slice(0, 12),
  },
}

mkdirSync(OUT, { recursive: true })
writeFileSync(`${OUT}/tokens.json`, `${JSON.stringify(tokens, null, 2)}\n`)

const cssLines = [
  '/* Extrahierte Tokens aus factory/ui (HEAD debf27a), nur als Artefakt.',
  '   Keine App-Datei wurde ueberschrieben; die produktive Quelle bleibt',
  '   factory/ui/theme-base.css. */',
  ':root {',
  ...Object.entries(vars)
    .filter(([name]) => /^(void|wall|wood|panel|card|card-hi|paper|muted|dim|faint|hair|hair2|hair-strong|signal|signal-dim|warn|bad|mint|lavender|peach|sky|sakura|butter|mono|display|serif|sans|r-|pad|gap|dock-h|fs-|lh-|track-|shadow-|rim-)/.test(name))
    .map(([name, value]) => `  --${name}: ${value};`),
  '}',
  '',
]
writeFileSync(`${OUT}/tokens.css`, cssLines.join('\n'))

console.log(`Quelldateien: ${files.length} (${files.join(', ')})`)
console.log(`Tokens: ${defined.length} definiert, ${Object.keys(usage).length} benutzt`)
console.log(`Farbtokens: ${Object.keys(colors).length}`)
console.log(`Hartkodierte Farben ausserhalb :root: ${literalTotal} Vorkommen, ${literalEntries.length} verschiedene`)
console.log('Top-Literale:')
for (const [value, count] of literalEntries.slice(0, 8)) console.log(`  ${count.toString().padStart(3)}x ${value}`)
console.log(`Definiert, nie benutzt: ${definedUnused.length ? definedUnused.join(', ') : 'keine'}`)
console.log(`Benutzt, nicht definiert: ${usedUndefined.length ? usedUndefined.join(', ') : 'keine'}`)
