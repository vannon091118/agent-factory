#!/usr/bin/env node
// Patch-003 — Hot-Path nach Patch-002.
// Schliesst die Luecken, die 002 offen laesst:
//   Ein Resume des Orchestrators bleibt auf dem Agenten-Modell. Kein erneuter
//   Spread ueber alle Provider mitten in der Delegationskette.
//   providerStatus() laeuft nicht, wenn der Provider schon feststeht.
//   meta.routing_weights wird hoechstens alle 2s gelesen.
// Patch-002 muss vorher gelaufen sein (weightsFor).
//   node patches/Patch-003-routing-hotpath.mjs [repo-root]

import { join } from 'node:path'
import { readFileSync } from 'node:fs'
import { swap, requireRoot } from './kanon.mjs'

const SPREAD_FROM = `  const configuredProviders = !wantedModel && !pinnedStrategy && allProvidersEnabled`

const SPREAD_TO = `  const configuredProviders = !wantedModel && !explicitProvider && !pinnedStrategy && allProvidersEnabled`

const WEIGHT_FROM = `export function weightsFor(scope) {
  let raw = ''
  try {
    raw = get('SELECT value FROM meta WHERE key = ?', WEIGHT_META)?.value || ''
  } catch {
    raw = ''
  }`

const WEIGHT_TO = `export function weightsFor(scope) {
  const cached = weightCache.at && Date.now() - weightCache.at < 2000 && weightCache.raw
  let raw = cached ? weightCache.raw : ''
  if (!cached) {
  try {
    raw = get('SELECT value FROM meta WHERE key = ?', WEIGHT_META)?.value || ''
  } catch {
    raw = ''
  }
  }`

const CACHE_AT_FROM = `    weightCache = { raw, value: parsed }`

const CACHE_AT_TO = `    weightCache = { raw, value: parsed, at: Date.now() }`

const ROUTE_FROM = `  const selection = chooseRoute({
    role: job.role,
    task: job.task,
    model: job.model || '',
    preferredModel: agent?.model || '',
    preferredProvider: agent?.provider || '',
    config,`

const ROUTE_TO = `  const boundModel = resumed && !job.model ? (agent?.model || '') : ''
  const boundProvider = boundModel ? (agent?.provider || '') : ''
  const selection = chooseRoute({
    role: job.role,
    task: job.task,
    model: job.model || boundModel,
    providerId: boundProvider,
    preferredModel: boundModel ? '' : (agent?.model || ''),
    preferredProvider: boundProvider ? '' : (agent?.provider || ''),
    config,`

function main() {
  const root = requireRoot(process.argv[2])
  console.log('Patch-003 auf ' + root)
  const model = join(root, 'factory/lib/model-router.mjs')
  const orch = join(root, 'factory/lib/orchestrator.mjs')
  swap(model, SPREAD_FROM, SPREAD_TO, 'kein providerStatus bei festem Provider')
  if (!readFileSync(model, 'utf8').includes('function weightsFor')) {
    console.error('weightsFor fehlt. Zuerst Patch-002 ausfuehren.')
    process.exit(1)
  }
  swap(model, WEIGHT_FROM, WEIGHT_TO, 'routing_weights hoechstens alle 2s')
  swap(model, CACHE_AT_FROM, CACHE_AT_TO, 'Gewicht-Cache mit Zeitstempel')
  swap(orch, ROUTE_FROM, ROUTE_TO, 'Resume bleibt auf dem gebundenen Modell')
  console.log('Patch-003 fertig.')
}

main()
