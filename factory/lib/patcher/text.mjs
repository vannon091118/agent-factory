// Textbehandlung und atomares Schreiben. Kein Zustand, keine Policy: nur
// Zeilenenden, Ankerzaehlung und der Temp-Datei-Rename.
import { randomBytes } from 'node:crypto'
import { renameSync, unlinkSync, writeFileSync } from 'node:fs'
import path from 'node:path'
import { fail } from './paths.mjs'

// Windows-Checkouts tragen CRLF. Anker in Bundles sind LF-notiert, sonst waere
// dieselbe Datei auf zwei Rechnern ein anderer String. Gemischte Zeilenenden
// werden abgelehnt statt still umgeschrieben: das waere ein Diff, den niemand
// bestellt hat.
export function lineEnding(text, rel) {
  const crlf = text.includes('\r\n')
  const lf = text.replace(/\r\n/g, '').includes('\n')
  if (crlf && lf) throw fail('patch_conflict', `${rel}: gemischte Zeilenenden`)
  return crlf ? '\r\n' : '\n'
}

export function normalizeEol(text, eol) {
  return eol === '\r\n' ? text.replace(/\r\n/g, '\n') : text
}

export function restoreEol(text, eol) {
  return eol === '\r\n' ? text.replace(/\n/g, '\r\n') : text
}

export function countOccurrences(haystack, needle) {
  if (!needle) return 0
  let count = 0
  let at = haystack.indexOf(needle)
  while (at !== -1) {
    count += 1
    at = haystack.indexOf(needle, at + needle.length)
  }
  return count
}

export function applyEditsToText(text, spec) {
  const eol = lineEnding(text, spec.path)
  let content = normalizeEol(text, eol)
  for (const edit of spec.edits) {
    if (countOccurrences(content, edit.find) !== edit.count) {
      throw fail('patch_conflict', `${spec.path}: Anker hat sich zwischen Plan und Apply geaendert`)
    }
    content = content.split(edit.find).join(edit.replace)
  }
  return restoreEol(content, eol)
}

export function writeFileAtomic(abs, content) {
  const dir = path.dirname(abs)
  const tmp = path.join(dir, `.factory-patch-tmp-${process.pid}-${randomBytes(4).toString('hex')}`)
  try {
    writeFileSync(tmp, content)
    renameSync(tmp, abs)
  } catch (error) {
    try { unlinkSync(tmp) } catch {}
    throw error
  }
}
