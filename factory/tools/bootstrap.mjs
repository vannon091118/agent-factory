#!/usr/bin/env node
// Von null bis laufender Leitstand: Katalog, Cast, Gilde, Team.
//
// Eine frische DB startet bewusst leer: `template_pool_seed` steht bei einer
// neuen Datei auf 'done', damit kein Upgrade stillschweigend Modelle in den
// Pool schreibt. Fuer eine Installation von null heisst das bisher: Pool 0,
// Gilde 0, Team 0, keine Personas — und der Leitstand ist leer, obwohl die
// Vorlagen in `factory/providers/index.json` stehen.
//
// Dieses Werkzeug schliesst genau diese Luecke und nichts darueber hinaus:
//
//   1. Katalog  — jedes Template-Modell eines nicht stillgelegten Providers
//                 bekommt eine Katalogzeile mit pool=1, sofern es noch keine
//                 Zeile gibt. Vorhandene Zeilen werden NICHT angefasst: eine
//                 Pause (Gewicht 0), ein Remove oder ein eigener Katalog-Fetch
//                 bleibt die Entscheidung des Betreibers.
//   2. Cast     — Personas und Rollen-Identitaeten aus der Cast-Quelle
//                 (`seedIdentities`, idempotent).
//   3. Gilde    — eine Gilden-Identitaet je Pool-Modell plus Zusatzsitze
//                 (`syncGuild`), vorhandene Sitze behalten Name und Rolle.
//   4. Team     — die Buehnenauswahl wird berechnet und persistiert
//                 (`guildSnapshot` schreibt `guild_team`).
//
// Forum, Missionen, Jobs und Events werden nicht beruehrt. Kein Backfill.
//
// Aufruf:  npm run bootstrap
// Zweiter Lauf auf derselben DB legt nichts doppelt an.

import { all, closeDb, DB_FILE, get } from '../lib/db.mjs'
import { MODE, isProduction } from '../shared/runtime-mode.mjs'
import { providers, reloadProviders } from '../lib/providers.mjs'
import { upsertCatalogModel } from '../lib/model-catalog.mjs'
import { identitiesList, personasList, seedIdentities } from '../lib/identities.mjs'
import { guildSnapshot, syncGuild } from '../lib/guild.mjs'
import { poolView } from '../lib/model-router.mjs'

const say = (message) => console.log(message)

function count(sql, ...params) {
  return Number(get(sql, ...params)?.n || 0)
}

// --- 1. Katalog ------------------------------------------------------------
// Quelle ist die versionierte Vorlage, nicht das Netz: kein Key, kein /models.
// Der Provider entscheidet, was ueberhaupt in den Pool darf (Agnes: nur Flash).
function seedCatalog() {
  const created = []
  const skipped = []
  for (const provider of providers().filter((entry) => !entry.retired)) {
    const models = Array.isArray(provider.models) ? provider.models : []
    for (const model of models) {
      const known = get('SELECT model FROM provider_models WHERE provider = ? AND model = ?', provider.id, model.id)
      if (known) {
        skipped.push(`${provider.id}/${model.id}`)
        continue
      }
      upsertCatalogModel(provider.id, {
        model: model.id,
        pool: true,
        source: 'seed',
        ...(model.contextWindow ? { contextWindow: model.contextWindow } : {}),
        ...(model.maxTokens ? { maxOutputTokens: model.maxTokens } : {}),
      })
      created.push(`${provider.id}/${model.id}`)
    }
  }
  return { created, skipped }
}

// --- 2. Cast ---------------------------------------------------------------
function seedCast() {
  seedIdentities()
  return {
    personas: count('SELECT COUNT(*) AS n FROM personas WHERE active = 1'),
    castIdentities: count('SELECT COUNT(*) AS n FROM agent_identities'),
  }
}

// --- 3. Gilde --------------------------------------------------------------
function seedGuild() {
  const sync = syncGuild()
  // Der Snapshot rechnet die Buehnenauswahl und persistiert `guild_team`.
  // Ohne ihn bleibt das Team 0, obwohl die Gilde steht.
  const snapshot = guildSnapshot({})
  return {
    active: count('SELECT COUNT(*) AS n FROM guild_identities WHERE active = 1'),
    created: Number(sync.created || 0),
    updated: Number(sync.updated || 0),
    archived: Number(sync.archived || 0),
    team: Array.isArray(snapshot.team) ? snapshot.team.length : 0,
    pins: count('SELECT COUNT(*) AS n FROM guild_pins'),
  }
}

function main() {
  say(`bootstrap: mode=${MODE} db=${DB_FILE}`)
  // Seed ist Entwicklungswerkzeug: Katalog, Cast, Gilde und Team sind der
  // Startbestand einer Werkbank, nicht der einer ausgelieferten Installation.
  // Wer wirklich bootstrappen will, sagt es — ein stiller Lauf in Produktion
  // waere ein Datenbestand, den niemand angefordert hat.
  if (isProduction && process.env.FACTORY_BOOTSTRAP_ALLOW_PRODUCTION !== '1') {
    console.error('bootstrap: Produktionsmodus — verweigert. Setze FACTORY_BOOTSTRAP_ALLOW_PRODUCTION=1, wenn dieser Bestand gewollt ist.')
    return 1
  }
  const catalog = seedCatalog()
  // Der Provider-Cache haelt die Modelle; nach dem Schreiben muss er neu lesen,
  // sonst sieht die Gilde im selben Prozess noch den leeren Pool.
  reloadProviders()
  const cast = seedCast()
  const guild = seedGuild()
  const pool = poolView()
  const forum = count('SELECT COUNT(*) AS n FROM forum_posts')

  say(`catalog: ${catalog.created.length} angelegt, ${catalog.skipped.length} vorhanden`)
  for (const row of catalog.created) say(`  + ${row}`)
  say(`cast: personas=${cast.personas} rollen=${cast.castIdentities}`)
  say(`guild: aktiv=${guild.active} neu=${guild.created} aktualisiert=${guild.updated} team=${guild.team} pins=${guild.pins}`)
  say(`pool: modelle=${pool.totals.models} routbar=${pool.totals.enabled} provider=${pool.totals.providers} free=${pool.totals.free}`)
  say(`forum: posts=${forum} (unberuehrt)`)

  // Abnahme in einem Satz: eine leere Installation muss danach einen Pool,
  // eine Gilde und ein Team haben. Fehlt eins, ist der Lauf rot.
  const ok = pool.totals.models > 0 && guild.active > 0 && guild.team > 0 && cast.personas > 0
  if (!ok) {
    console.error('bootstrap: unvollstaendig — pool, gilde, team oder personas sind leer')
    return 1
  }
  say('bootstrap: fertig')
  return 0
}

let code = 1
try {
  code = main()
} catch (error) {
  console.error(`bootstrap: ${error.message}`)
  code = 1
} finally {
  closeDb()
}
process.exit(code)
