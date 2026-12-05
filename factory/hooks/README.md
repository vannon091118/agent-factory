# Freebuff-Hooks

## Wo sie wirklich liegen

Der Store ist **`~/.agents/hooks.json`** (auf dieser Maschine
`C:\Users\vanno\.agents\hooks.json`). Freebuff liest und schreibt ihn über
`freebuffHost.hooks`; die Fehlermeldung der App verweist ausdrücklich auf
Handarbeit an dieser Datei. Format ist Claude-kompatibel:

```json
{
  "hooks": {
    "PreToolUse": [
      { "matcher": "Bash", "hooks": [{ "type": "command", "command": "..." }] }
    ],
    "PostToolUse": [ ... ]
  }
}
```

Matcher, die die UI als Klassen anzeigt: `*` = Any tool, `Bash` = Terminal
commands, `Edit|Write` = File changes, `Edit` = File edits, `Write` =
File writes, `Read` = File reads, jeder andere Tool-Name (z. B.
`spawn_agents`) = Other. Das Schema kennt optional `displayName` und
`timeout` (max. 60 s); die RTK-Einträge nutzen beides nicht, die
Factory-Einträge auch nicht. Das Timeout-Feld bleibt leer.

Die 14 Factory-Einträge stehen dort neben `rtk hook claude` und
`rtk hook codex`. Die RTK-Einträge bleiben unangetastet. Backup der
Ausgangsdatei: `~/.agents/hooks.json.bak-factory`.

## Freigabe

Die Datei ist die Wahrheit: von Hand eingetragene Hooks liefen auf dieser
Maschine sofort, ohne Dialog. Belegt durch frische Einträge in
`.agents_factory/state/hooks.jsonl` bei echten Tool-Aufrufen
(`before any-tool`, `before terminal-command`, `after any-tool`). Einen
separaten Freigabeschritt gab es dabei nicht.

## Command-Auflösung

`factory-hook` liegt im Projektroot (`.cmd` und Shell-Variante) und zusätzlich
als PATH-Shim unter `~/.local/bin/factory-hook` bzw. `factory-hook.cmd`.
Der Shim sucht vom aktuellen Verzeichnis aufwärts nach
`.agents_factory/ci/hook-dispatch.mjs` und wirkt nur dort; außerhalb ist er
ein No-Op (exit 0), damit globale Hooks fremde Projekte nicht blockieren.

## Importdateien im Repo

- `.agents/hooks/freebuff-hooks.json` — dieselben 14 Einträge, direkt
  importierbar oder als Vorlage.
- `.claude/settings.json` — dieselben sieben Matcher je Phase für Claude.

## Was der Dispatcher tut

`factory-hook before|after <typ>` liest den Hook-Payload von stdin und
entscheidet: Git-Sperre ohne GO, Schreibschutz der Runtime, Queue für
Review-Anfragen, Blocker-Prüfung. Ein Abbruch oder fehlendes `VERDICT`
erzeugt nie GO. Offene Reviews verarbeitet
`node .agents_factory/ci/pipeline.mjs --review`.
