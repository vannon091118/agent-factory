# SYSTEMBESCHREIBUNG

Was die Runtime tatsächlich tut: Mechanik, Rechte, Routing, Betrieb, Tests und
die technischen Nachträge. Diese Datei ist kein Einstieg — der steht im
[`README.md`](../README.md). Sie ist auch keine Strukturkarte; die liegt in
[`docs/ARCHITEKTUR.md`](ARCHITEKTUR.md). Zahlen stehen in der
[`docs/metrics/factory-metrics.csv`](metrics/factory-metrics.csv), Historie
im [`CHANGELOG.md`](../CHANGELOG.md).

## Hausordnung

### 1. Lesen und Schreiben sind getrennte Rechte

Die Standardrechte folgen dem Rollenprofil:

- Researcher und Reviewer erhalten lesende Werkzeuge wie `read_file`,
  `list_dir` und `search_code`.
- Der Editor erhält zusätzlich `write_file` und `replace_in_file`.
- Der Test-Agent erhält freigegebene Testwerkzeuge. Ausführbare Testkommandos
  und deren Freigaben begrenzt die Runtime.
- Manager erhalten Delegationswerkzeuge wie `dispatch_job` und
  `dispatch_jobs`, können Kindjobs freigeben und gezielte Reparaturen
  veranlassen.

Es gibt keine allgemeine Shell für Modelljobs. Git-Operationen laufen über den
separaten Release-Service. Interne Hooks kontrollieren Rollen, Pfade, Symlinks
und Freigaben; geschützt sind Secrets, Datenbank, State, Git-Metadaten und
Runtime-Dateien. Zum Werkzeug-/Freigabekern gehören auch die Missionslogik
(`lib/mission.mjs`, `lib/mission/` mit Plan, Gate und Abbruch) und die
Gewichtung (`lib/weighting.mjs`): ein Agent mit Schreibrecht kann sie nicht
überschreiben, ein Schreibversuch wird mit Pfad und Grund abgewiesen. Ein
Modell kann sich keine Rechte durch eine überzeugende Prompt-Formulierung
verschaffen.

### 2. Patchen ist ein eigener Betreiberpfad

Die Patch-Schnittstelle nimmt strukturierte JSON-Daten statt ausführbarer
Skripte entgegen. Sie schreibt ausschließlich in ein über
`FACTORY_PATCH_ROOT` freigegebenes Verzeichnis und verweigert Secrets, `.git`
und Datenbankpfade.

Die Engine plant die betroffenen Dateien vor dem Schreiben, verwendet temporäre
Dateien plus Rename und hält Backups für einen Rollback bei Fehlern vor. Der
Nachweis liegt unter `.factory-patch/`. Das schützt gegen gewöhnliche
Schreibfehler und Teilfehler, ist aber keine transaktionale
Dateisystemgarantie gegen Stromausfall mitten in einer Rename-Sequenz.

### 3. Fehler bleiben Teil der Historie

Scheitert ein Kindjob, bleibt sein Zustand sichtbar. Ein Manager kann einen
Reparaturjob starten, muss den alten Job aber über `replaces_job_id`
referenzieren. So bleibt nachvollziehbar, welcher Versuch ersetzt werden sollte
und worauf die Reparatur reagiert. Ein neuer Versuch löscht keinen alten
Fehler; er ergänzt die Historie.

### 4. Ein Contract ist eine prüfbare Abschlussbedingung

Jeder Job muss einen Contract liefern. Die Runtime prüft Rolle, Status, Summary,
Evidence und Board-Felder; das aktuelle Schema steht auf Version 1. Ein Manager
kann die Mission nicht als erledigt markieren, solange Kindjobs laufen oder
offene Fehler dem Abschluss entgegenstehen.

Ob ein Manager wartet, weiterläuft, das Rundenlimit trifft oder einen Abschluss
über fehlgeschlagenen Kindern ablehnt, entscheidet `decideStep` in
`lib/loop.mjs`. Die Funktion ist rein: Zustand, aktive Kinder, Runde und
Kind-Fehler hinein, Aktion hinaus. Orchestrator und Manager liefern die Daten;
die Decision Table ist ohne Daemon prüfbar.

Ein valider Contract bestätigt Struktur und Pflichtfelder. Er beweist nicht,
dass jede inhaltliche Aussage wahr ist. Dafür braucht es Diffs, Testergebnisse
und Gegenprüfungen.

### 5. Kontext wird verwaltet, nicht grenzenlos angehäuft

Sessions sammeln gewichtete Notizen. Daraus entsteht ein Digest innerhalb eines
definierten Byte-Budgets; auch der Prompt wird anhand des verfügbaren
Modellfensters begrenzt. Was nicht mehr hineinpasst, wird als ausgelassen
markiert, einschließlich Rolle, Job-ID und Zustand. Der Manager kann weitere
Ergebnisse über `read_job_result` abrufen, auch tiefer im eigenen Auftragsbaum.
Ein begrenzter Auszug wird nicht als vollständiger Verlauf ausgegeben.

### 6. Skill-Lernen baut auf tatsächlichen Ergebnissen auf

Sauber abgeschlossene Jobs und verifizierte Missionsstufen erzeugen idempotente
Lernimpulse. Daraus entstehen pro Agent Skill-Slots mit Level, XP, Triggern,
Direktive und Animationsprofil. Fehlgeschlagene, abgebrochene und blockierte
Arbeit erzeugt keine Erfolgs-Skills.

Vor einem normalen Modellaufruf vergleicht die Runtime Aufgabe und Kontext mit
gespeicherten Skill-Triggern. Passende Fähigkeiten werden vor dem bestehenden
Prompt-Budgeting injiziert. Aktivierungen landen in `skill_activations`, werden
am Agenten im Graph dargestellt und im Job-Drawer mit Match-Grund und
Direktive ausgewiesen.

Ein Skill-Outjob ist ein eigener, mit dem Ursprungsjob verknüpfter Queue-Job. Er
liest Auftrag, Ergebnis, Agenten-Ledger, Skills und Session-Notizen und kann
genau einen Skill samt Triggern, Direktive und Animation erstellen oder
verbessern. Er ist read-only und wird nicht als normale Agenten- oder
Modellleistung gewertet. Automatische Auslösung ist standardmäßig deaktiviert;
ein fertiger Auftrag kann bewusst über „Skill aus letzter Arbeit veredeln“ im
Agenten-Drawer weitergegeben werden. Optional lässt sich die automatische
Erzeugung global über `FACTORY_SKILL_OUTJOB=1` oder pro Session über
`skillOutjob: true` aktivieren. Die manuelle Route lautet
`POST /api/jobs/:jobId/skill-outjob`; `{"force":true}` stößt einen bereits
erledigten Outjob bewusst erneut an.

Die Automatisierung ist in drei Stufen geteilt (`autonomy` in
`factory/config.json`, Default 1):

1. `1` — manuell: kein automatischer Outjob, im Outjob keine Fusion.
2. `2` — lernen: nach einem sauberen Job startet der vorhandene
   `skill_outjob` selbst; er legt Skills an und verbessert sie, fusioniert aber
   nicht.
3. `3` — fusion: wie 2, im Outjob zusätzlich Fusion erlaubt.

Alle Stufen benutzen denselben `skill_outjob` und denselben Sanitizer; die
Stufe baut keinen zweiten Hintergrund-Job. `FACTORY_AUTONOMY=1|2|3` und ein
explizites `FACTORY_SKILL_OUTJOB=1|0` überschreiben die Datei. Ein Session-Flag
oder ein Agenten-Schalter bleibt eine bewusste Einzelentscheidung. Das Release
ist davon getrennt: `release.mode` bleibt standardmäßig `manual`, die Stufe
pusht nichts.

### 7. Ein Neustart setzt fort, statt zu begraben

Beim Start liest die Runtime die Zustaende aus SQLite, nicht aus dem Log. Was
`running` war, ohne lebenden Prozess, wird als derselbe Job wieder eingeordnet:
gleiche Rolle, gleiche Freigaben, gleicher Workspace, gleicher Contract. Ein
wartender Manager ohne lebendes Kind kommt ebenfalls zurueck in die Queue; ein
wartender Manager mit laufenden Kindern bleibt wartend. Eine laufende Mission
wird nur fortgesetzt, wenn ihre Stufe einen deutbaren Job hat.

Drei Regeln halten den Lauf im Zaun. Erstens das Limit: hoechstens drei
Wiederaufnahmen je Auftrag, gezaehlt in `recoveries`; danach `blocked` mit Grund
und Exit 92. Zweitens fail-closed: unlesbare Freigaben, ein fehlender Workspace,
ein fehlender Parent, eine alte Missionsrevision oder eine Stufe ohne Job-Zeile
werden blockiert, nicht geraten. Drittens die Sperre: `restart.resume.lock` in
`meta` mit Frist; zwei gleichzeitig startende Daemons fuehren den Lauf nur
einmal aus. Jede Wiederaufnahme steht als Zeile in `recoveries`
(`kind = restart_resume`), nicht nur im Trace.

## Model Router und Provider

FACTORY verwaltet mehrere Provider parallel. Jeder Provider besitzt seinen
eigenen Key-Pool; ein Groq-Aufruf verwendet keinen NVIDIA-Key. Lokale Endpoints
wie Ollama und LM Studio können ohne Provider-Key teilnehmen, sofern ihr
Endpoint erreichbar und ein Modell routbar ist.

### Katalog und Auswahl

Der Router verwendet ausschließlich Modelle aus den ausgewählten Pools.
Provider-Templates liefern Kandidaten, sind aber keine stille Vorauswahl. Der
**Fetch** im Konfigurations-Drawer fragt die echte `/models`-API ab, sofern der
Provider diesen Endpunkt anbietet. Ein Key ist optional, wenn der Endpunkt
öffentlich antwortet.

Katalog und Nutzerauswahl sind getrennte Zustände:

- Der Katalog hält Herkunft, Metadaten und den Fetch-Status.
- `pool` kennzeichnet die Auswahl für das Routing.
- Das Gewicht bestimmt die Präferenz innerhalb des Pools.
- `stale` kennzeichnet ein früher ausgewähltes Modell, das eine vollständige
  Fetch-Liste nicht mehr meldet.
- `enabled` ist aus Auswahl, Aktualität und Gewicht abgeleitet und keine zweite
  unabhängige Wahrheit.

Ein Fetch überschreibt weder Pool-Auswahl noch Gewicht. Neue Modelle starten
als nicht ausgewählte Kandidaten. Fehlende Modelle werden nur bei einer
vollständigen Liste entsprechend behandelt; Template-Modelle entfernt ein
unvollständiger Fetch nicht. Eine frische Datenbank startet mit leerem Pool.
Gewicht 1 ist neutral; höhere Werte bevorzugen ein Modell stärker, ersetzen
aber keine Capability- oder Verfügbarkeitsprüfung. Ein Job-Modell-Pin muss
ebenfalls im Pool liegen. `FACTORY_ROUTE_STRATEGY=pinned` pinnt `FACTORY_MODEL`
nur, wenn dieses Modell ausgewählt ist. Ohne routbaren Pool-Treffer gibt es
keinen stillen Default-Fallback.

### Scores aus dem Job-Ledger

Der Router bewertet Aufgabenklasse, Modellfähigkeiten, Kontextgröße, Auslastung
und gespeicherte Job-Ergebnisse. Pro Aufgabenklasse, Provider und Modell werden
Qualität, Zuverlässigkeit, Geschwindigkeit, Effizienz, Verfügbarkeit und
Contract-Gültigkeit berücksichtigt.

Die Scores werden aus dem **Job-Ledger** abgeleitet. Ein Provider-Versuch ohne
fertigen Job zählt nicht als abgeschlossene Modellleistung. Ein fertiger Job
zählt genau einmal für das Modell, das ihn geliefert hat.
`contractRejectRate` ist eine abgeleitete Kennzahl; `contractValidity` ist die
sechste Dimension des Score-Vektors. Ein ungültiger Contract kann die Route
verlassen lassen; der nächste Versuch geht an den nächsten Kandidaten.

Warum kein Modell geantwortet hat, steht im Fehlercode: `no_key` (nichts
konfiguriert), `key_rejected` (401/403 für einen Schlüssel, während kein
anderer frei ist — mit Providertext, Provider und Modell), `bad_request`
(400/404/422: Request falsch, kein Retry, kein Cooldown), `keys_busy`
(RPM-Fenster oder Cooldown voll) und `provider_unavailable` (Netz, 5xx, kein
JSON). Alle vier Klassen und ihre Exit-Codes stehen in genau einer Tabelle
(`factory/lib/llm/status.mjs`): `llm.mjs` liest daraus die Aktion, `job-exit.mjs`
das Exit-Mapping. Ein abgelehnter Schlüssel wird nicht als volles Limit
gemeldet und umgekehrt. Ein 5xx mit Folgeroute wechselt sofort; ohne
Folgeroute wird mit 250 ms Backoff bis zu dreimal erneut gesendet, dann
`provider_unavailable`. `versuche` zählt Netzanfragen statt Warteschleifen.

### Reasoning-Stufe

Modelle, deren Capability `supportsThinking` belegt ist, bekommen eine
Reasoning-Stufe (`low`, `medium`, `high`) mitgeschickt; bei allen anderen
bleibt das Feld leer. Der Katalog deklariert die Capability derzeit für ein
NVIDIA-Modell (Stufen `none`, `low`, `high`, Quelle NIM-Referenz). Ein
unbekanntes Feld an einem Modell ohne Support ist ein Providerfehler, keine
Qualitätsverbesserung. Leer heißt unbekannt, nicht „kein Denken“.

Der Startwert ist eine Heuristik aus Rolle, Aufgabenklasse, Aufgabentext und
Job-Form. Sie wird erst überstimmt, wenn der Job-Ledger für dieselbe
Aufgabenklasse, dasselbe Modell und dieselbe Stufe genug abgeschlossene Jobs
hat. Die Stichprobe besteht ausschließlich aus terminalen Jobs. Kostet eine
hohe Stufe messbar mehr Tokens ohne bessere Qualität, fällt die Wahl zurück.
Nennt die Capability erlaubte Stufen (`reasoningEfforts`), wird die Wahl auf den
nächsten erlaubten kleineren Wert abgebildet. Die tatsächlich gesendete Stufe
steht an `jobs.reasoning_effort`; sie ist der einzige Beleg, den der Ledger
später vergleichen kann.

### Key-Pools, Limits, Fehlerklassen

Provider-Key-Variablen akzeptieren kommagetrennte Listen; fünf Agnes-Keys
laufen zum Beispiel in `AGNES_API_KEY`. Bei mehreren Keys berücksichtigt die
Auswahl Calls im gleitenden Zeitfenster und die Latenz. Die Latenz ist dort ein
Tiebreaker zwischen Keys; die Modell-Rangfolge (`rankCandidates`) hat keinen
Latenzterm. Familien (`modelFamily`) sind nur eine abgeleitete Anzeige-Gruppe,
kein Routing-Feld. Keys
am RPM- oder Inflight-Limit sowie im Cooldown werden nicht neu belegt; ein
einzelner laufender Call schließt einen Key nicht grundsätzlich aus.

429-Antworten beeinflussen die gelernte RPM-Grenze und setzen einen Cooldown.
401/403 führen ebenfalls zur Rotation. Ist ein Key gesperrt, bewertet der
Router die nächste Route. Keylose Provider können gleichberechtigte Kandidaten
sein, sofern Auth-Art und Capability dies zulassen. Sind Kandidaten nur
vorübergehend im Cooldown, wartet der Router innerhalb des konfigurierten
Budgets auf die nächste Verfügbarkeit. RPM, TPM, Latenz, Cooldown und gelernte
Grenzen werden in SQLite persistiert.

Key-Werte erscheinen nicht in Konfigurationsansichten oder API-Antworten.
Routing-Traces verwenden Key-IDs. An Provider gehen Keys ausschließlich über
den vorgesehenen Authorization- oder `x-api-key`-Header.

### Unterstützte Provider

NVIDIA NIM, Agnes AI, OpenRouter, Groq, Google Gemini, Mistral AI, Cerebras,
Together AI, Ollama, LM Studio und eigene OpenAI-kompatible Endpoints. GitHub
Models ist als retired markiert. Die tatsächliche Nutzbarkeit hängt von
Endpoint, Modellverfügbarkeit, Key, Tarif und Provider-Limits ab. Eine
Provider-Zeile in der Konfiguration ist kein Verfügbarkeitsversprechen.

Das Routing ist adaptiv, aber kein Modelltraining. Scores sind aus beobachteten
Ergebnissen abgeleitete Heuristiken; sie verwandeln eine schlechte Antwort
nicht nachträglich in eine gute.

## Kontext, Sessions und Scope

Der Scope ist ein versioniertes Feld der Mission. `PATCH /api/missions/:id`
erhöht die `revision` und entwertet die Arbeit unter der alten Revision: Der
aktive Stufenjob wird abgebrochen, die Abbruchwirkung läuft auf seine Kinder
weiter. Laufende Jobs enden am nächsten Schritt als `cancelled`; ein bereits
laufender Provider-Call wird nicht gewaltsam abgeschnitten.

Sobald der alte Lauf terminal ist, reiht der Heartbeat die Stufe unter der neuen
Revision erneut ein. Der Prompt erhält `SCOPE (Revision n)` und `ABNAHME`. Aus
`blocked` heraus kann die Mission auf demselben Weg neu eingeordnet werden.
`POST /api/missions/:id/resume` setzt dagegen einen unveränderten Scope fort.
Ein abgebrochener Manager darf keine neuen Kinder mehr dispatchen; sonst würde
alte Arbeit die neue Revision überleben.

Ein wartender Manager hat keinen permanent laufenden Modell-Loop. Nachrichten an
ihn landen in `job_inbox` und werden beim nächsten Resume als User-Message
zugestellt. Bei einem laufenden Manager bringt sie der Schritt-Hook ein.
Menschen können ihn aus Board-Threads aufwecken, auch aus Threads eines Kindes.
Manager können Zwischenberichte über `report_progress` abgeben; diese landen in
`mission_reports` und im Mission-Panel. Der konfigurierbare Stall-Watchdog
(`config.missionStageStallMs`, Default 20 Minuten) dokumentiert einen
Stillstand mit Stufendauer, Jobzustand und Zahl aktiver Kinder.

## Leitstand

Die Oberfläche ist ein Client der Runtime. Sie besitzt keine zweite Job- oder
Routing-Wahrheit; der Daemon bleibt Schreiber des persistenten Zustands.

**Einordnung eines Auftrags:** Jeder neue Auftrag aus dem Composer läuft durch
`lib/intake/classify.mjs` — eine reine Leiter, kein Modell. Sie prüft in fester
Reihenfolge: erzwungene Lane, Orchestrator-Rolle, Umfang (mehr als 600 Zeichen,
fünf Zeilen oder ein Codeblock), starkes Missionswort, Datei- oder Code-Hinweis,
Frage, schwaches Missionswort, Handlungsverb, Auftragsabsicht. Umfang, starke
und schwache Missionswörter ergeben die Mission; Datei, Handlung und Absicht
einen einzelnen Job; nur eine Frage oder eine Nachricht ohne Auftrag landet im
Chat ohne Werkzeuge. `test:intake` prüft die Regel.

Der Leitstand fragt Status und Trace per Polling ab und bezieht den
Ereignisstrom primär über `/api/events` als Server-Sent Events. Nach einem
Reconnect wird ab der letzten ID weitergelesen; `/api/trace?since=` ergänzt
Lücken. Der Client dedupliziert über Event-IDs, weil Live-Stream und Replay
dieselben Ereignisse überlappen können. Ein Heartbeat hält die Verbindung als
lebendig erkennbar. Ist der Replay-Bereich abgeschnitten, meldet der Server das
explizit; die Oberfläche bleibt veraltet markiert, bis die Nachladung
vollständig aufgeholt hat. Modellantworten werden nicht Token für Token in den
Chat gestreamt.

Die SVG-Bühne zeigt Agenteninstanzen und ihre Beziehungen, nicht bloß die
Rollen-Registry:

- Der Orchestrator steht als Eigentümer des Laufs am Anfang der
  Delegationsansicht.
- Agenten erscheinen mit stabilem Gesicht, Rollenidentität und Statuswort.
- Tatsächliche Delegationsbeziehungen werden aus `parentId` abgeleitet und
  getrennt von Forum-Verbindungen gezeichnet.
- Forum-Kanten zeigen den Nachrichtenstatus: zugestellt, abgerufen, gelesen oder
  beantwortet. Sprechblasen sind Dialoge: `deriveDialogues` ordnet echte
  Board-Kommentare, `board.*`-/`job.delegated`-Ereignisse, Gilden-Status oder den
  Idle-Dialog nach Zeitfenstern; Rohtext verdichtet die Sprachstelle zu Fakten.
  Die Blase trägt zwei Namensebenen (Gilden-Identität und Cast-Figur), ihre Farbe
  kommt aus einem stabilen Hash des Gilden-Keys. Die Einblenddauer ist
  `2000 ms + 60 ms * Zeichen` und auf 4–12 s geklemmt; danach fliegt die Blase als
  Brief über die Routing-Linie zum Empfänger. `prefers-reduced-motion` springt
  ohne Flug, `stage-dialog.mjs` prüft Formel, Farbe und Wechsel ohne Browser.
- Provider und Key-Pools liegen am anderen Ende; Schlüssel-Hops zeigen
  RPM-Zustand, Inflight und Cooldown, TPM und Latenz stehen in Tooltip und
  Schlüssel-Panel.
- Skills, Aktivierungen und mögliche Fusionen werden direkt am Agentenknoten
  dargestellt.

Die Bühne bleibt stabil über Polls hinweg; bei Gleichstand entscheidet die ID
statt einer zufälligen Neusortierung. Eine aktive Rolle ohne konkrete Instanz
wird nicht still als echte Instanz ausgegeben. Dreißig Charakterporträts geben
den Kernrollen und jeder aktiven Rolle ein eigenes Gesicht; zwei Instanzen
derselben Rolle teilen keines. Der Cast ist ein Fantasy-Register — Sukkubus,
Androidin, Teufelsmädchen, Spiegelzeugin, Gargoyle, Ork, Kobold —, keine Figur aus
einem fremden Werk, und jedes Gesicht trägt genau drei Merkmale, die kein
zweites teilt (`PORTRAIT_MARKS` in `factory/ui/cast.js`, Lesefassung
`docs/agent-assets/CAST.md`). Die Zuordnung ist deterministisch. Fällt ein Bild
aus, bleibt das Monogramm sichtbar. Identitätsfarbe und Statusfarbe sind
getrennte Signale.

Der Raum ist eine Bildebene der L4-Bühne (`factory/web/ui/stage/RoomStage.jsx`),
keine zweite HTML-Ebene: der Vanilla-Leitstand mit `studio.js`, `.studio-room`
und den gezeichneten Wäschen ist gelöscht. Die Pfadwahrheit für Räume,
Requisiten und Porträts ist `factory/web/ui/assets.js`; die Situationen sind
Einträge daraus (`deepnight` heißt in der Anzeige „Nachtschicht“). Fehlt ein
Raumbild, bleibt die Figurenebene sichtbar — ein Ausweichbild gibt es nicht.

Das Board ist als Forum gestaltet. Beiträge tragen Autor, Rollenidentität,
Kommentare, Pings, Adressaten und Offen-Status; die Etiketten Frage, Antwort und
Ergebnis werden aus dem Thread-Zustand abgeleitet. Vorgänge lassen sich in der
kompakten Panelansicht überblicken oder in einer Vollansicht mit Rolle,
Aufgabe, Phase, Zustand, Grund, Dauer und Token öffnen.

Graph und Chat besitzen explizite Fokuslagen: Graph, geteilt und Chat. Der Modus
verteilt Fläche, ohne Daten oder Funktionen auszutauschen. Unterhalb des
Desktop-Breakpoints wird das Layout zur Spalte; die KPI-Leiste bleibt horizontal
bedienbar, der Composer wechselt in eine kompakte Form, und der Schwarm behält
eine lesbare Mindestbreite mit Pan. Die vollständige Gestaltung steht in
[`factory/ui/DESIGN.md`](../factory/ui/DESIGN.md).

Die Workspace-Verwaltung ist Teil der Sidebar. Das Plus öffnet den
Registrierungsdialog: Ordner im serverseitigen Baum wählen, Name und Modus
prüfen, ausdrücklich bestätigen. Ein `file://`-Pfad aus Drag-and-drop wird
übernommen; liefert der Browser nur den Ordnernamen, öffnet die UI den Baum,
statt einen Host-Pfad zu erfinden. Env-Workspaces aus `FACTORY_WORKSPACES`
bleiben unveränderlich, registrierte Workspaces lassen sich entfernen. Der
Schreibmodus ist standardmäßig aus und muss separat bestätigt werden.

### Forum-Chronik der Figuren

Das Forum zeigt, was im Baum tatsächlich passiert ist, in der Stimme der Figur,
die es getan hat. Der Weg ist einbahnig: Ereignis zuerst, Post danach. Ohne
Ereignis entsteht kein Text.

- **Anlass.** Der Dispatcher der Outbox hält je Ereignistyp eine Liste von
  Handlern. An `job.end` hängt neben dem Weckruf die Chronik; dazu kommen
  `mission.blocked`, `mission.falsification_block`, `relation.evidence`,
  `agent.spawn` und `progression.level_up`.
- **Abbildung.** Ein beendeter Job mit Exit 0 ergibt `erledigt`, sonst
  `verloren` mit Exit und Fehlertext. Eine blockierte oder falsifizierte
  Missionsstufe ergibt `ueberrascht`, ein Befund gegen den eigenen Rivalen
  `stichelei`, ein Spawn mit Vorgänger `zurueckgekehrt`, eine neue Stufe
  `gestiegen`.
- **Stumm bleibt:** ein Battle (kein belegbarer Einzelautor), ein pensionierter
  Agent, Board-Pings, Skill-Outjobs und Team-Meetings, Jobs ohne auflösbare
  Figur und Ereignisse ohne Pflichtfakt.
- **Figur.** Zuerst die Gilde am Job (`jobs.guild_identity_id`), sonst der
  Agent (`agent_id` → `agents.role` → `agent_identities`). Keine Figur, kein
  Post.
- **Ein Schreiber.** `lib/forum/scribe.mjs` schreibt; `event_seq` ist unique,
  damit eine zweite Zustellung desselben Ereignisses keinen zweiten Post
  ergibt, `fact_key` ist unique, damit derselbe Fakt aus einem zweiten Ereignis
  keinen zweiten Post ergibt. Die Texte baut `lib/forum/voice.mjs`
  deterministisch aus den Fakten, ohne Zufallspool.
- **Lesen.** `GET /api/forum` liefert neueste zuerst, Standard 30, Deckel 100,
  Cursor als `at|id`, optional gefiltert nach Figur. `total` zählt immer alle
  Posts, auch bei gesetztem Figurenfilter.
- **Grenzen.** Ein Battle ist ein Team-Meeting mit fünf Panel-Rollen und ohne
  Einzelautor, deshalb kein Post. Rivalität ist eine Tabelle
  (`agent_rivalry`), kein Ereignis; Sticheleien hängen deshalb an
  `relation.evidence` und nur gegen den eingetragenen Rivalen. Ein
  fehlgeschlagener Schreibvorgang landet als `forum.post_error` im Trace und
  zieht die Outbox nicht in den Retry.

## Bühne, Identitäten und L4-UI

Jeder abgeschlossene Turn bekommt eine Identitätszeile. Der Contract trägt
optional `stageText` (höchstens 280 Zeichen); der Orchestrator schreibt sie
zusammen mit Status-Dialog und Idle-Satz in SQLite. `factory/ui/cast.js` ist die
einzige Cast-Quelle (Name, Ton, Akzent, Porträt, Perspektive); `factory/identities.csv`
ist der getrackte Spiegel für 17 Rollen, `factory/data/agent-identities.csv` der
Laufzeit-Export. `legacy-*` ist dieselbe Person unter einem Laufzeit-Alias, kein
zweiter Name. Pro Rolle sammelt sich ein Pool aus maximal 100 Bausteinen;
`POST /api/identities/compress` und `POST /api/identities/outjob` verdichten ihn
in einem LLM-Aufruf — Redundanz runter, Variation rauf, Nutzerton bleibt.

Die Bühne zeigt das in `#p-net`: eine Bühnen-Karte mit wechselnden Sätzen,
Level-Popups bei echten Aufstiegen und Briefe aus Board-Kommentaren und
Delegationen. Was leer ist, bleibt leer.

Seit dem Gilden-Schnitt ist der Model-Pool keine bloße Liste: jedes
Modell/Provider-Paar bekommt eine Identität mit ID, Name, Icon, Rolle, Ton und
eigenen Skills; Zusatzsitze (`…::modell#n`) geben dem Pool Personal für jede
Rolle, ohne eine zweite Modell-Wahrheit zu erfinden. Eine neue Installation
startet mit 30 Sitzen (Decke 100), der Room führt bis zu 12 davon. XP bleiben
aus `progression_ledger` abgeleitet, der Router-Score aus `model_scores` — keine
zweite Wahrheit. Pro Identität liegen höchstens 100 Bausteine;
`compressGuildPool` verdichtet deterministisch. `runGuildOutjob`
(`factory/lib/guild/outjob.mjs:97`, re-exportiert in `factory/lib/guild.mjs:27`)
ist ein optionaler LLM-Aufruf ohne Aufrufer: keine Route, kein Job und kein
Test ruft ihn. Der Live-Pfad ist `scheduleSkillOutjob`
(`factory/lib/orchestrator/api/board.mjs:87`); er reiht einen normalen Job mit
`job_kind = 'skill_outjob'` über `enqueue` ein und ist über
`orchestrator/turn/settle.mjs:80`, `server/routes/agents.mjs:256` und
`POST /api/jobs/:jobId/skill-outjob` erreichbar.

Die Rangfolge verbindet XP, Router-Treue, saubere Jobs und Frische mit
gemessener Kompetenz (`agent_work_telemetry`), Kosten je Job und bestätigten
Fremdbefunden; die Gewichte wachsen mit der Evidenzmenge
(`meta.guild_weights`), der Modell-Router bleibt unverändert. `GET /api/guild`
liefert Pool, Team, Rivalität und Gewichte; `POST /api/guild/select` pinnt eine
Persona je Rolle, `null` gibt sie an die Automatik zurück. Jeder Job trägt seine
Persona in `jobs.guild_identity_id`, damit Telemetrie und XP bei der richtigen
Person landen statt beim ältesten Agenten der Rolle.

Die Relation Combo (`factory/lib/relation.mjs`) liegt außerhalb der vier
Skill-Slots: Prüfer speichern belegbare Befunde je genanntem oder über den
Elternjob belegtem Maker und Fehlerklasse; ohne Nennung bleibt der Befund ohne
Ziel. Der
Fokus steigt mit bestätigter Quote und Schwere (0 normal, ab 1
Export-Gegenprobe, ab 2 statische Export-Analyse, ab 3 zwei Researcher plus
Crosscheckerin). Nach jedem terminalen Turn gehen Telemetrie und Evidenz sofort in
die DB; der persistente Kontext (`agent_context_state`) hält Zusammenfassung,
Lehren, Marker und Schwelle. Jede Rolle rivalisiert aus gepaarten Messläufen, die Paarung wechselt nur
bei echtem Vorsprung; das decayte Gewicht je Rolle und Frage geht in die
Antwort- und Vote-Eingabe des Team-Meetings.
`GET /api/relation?actorId=…` liest den Zustand, ohne ihn zu verändern.

Es gibt **einen** Einstieg: `/` liefert `factory/ui/l4.html` und lädt
`factory/ui-dist/l4-app.js`, gebaut aus `factory/web/*.jsx` mit Vite. `/klassik`
und `/index.html` antworten mit einem 302 auf `/`; der zweite (Vanilla-)Leitstand
ist gelöscht. Die Shell `factory/web/App.jsx` kennt keine Panels: Register,
Monitor, Bühne und Overlays kommen aus der Registry (`factory/web/ui/panels.jsx`,
`registry.js`), getauscht wird per Eintrag.

Die Bühne ist PNG-first. `factory/web/ui/assets.js` ist die einzige
Pfadwahrheit (sechs Räume, fünf Requisiten, 30 Porträts, Zustandsbilder der fünf
Kernfiguren); `RoomStage.jsx` legt Raum und Requisiten als Ebenen unter die
Figuren, `SwarmStage.jsx` zeichnet Gesichter, Namensschilder und SVG-Kanten. Die
Bühnenschnitte der Räume (`room-<situation>-stage.png`, 1060×560) entstehen mit
`npm run assets:rooms` aus den 16:9-Originalen. Optik bleibt: Cinzel, Plus
Jakarta Sans und JetBrains Mono liegen lokal als WOFF2 und werden über
`/ui/fonts.css` geladen; `theme-base.css` führt Tokens und Flächen,
`theme-l4.css` die Shell, `stage-room.css` die PNG-Bühne. Der Build ist kein
Browser-Nachweis.

API: `GET /api/identities`, `GET /api/identities/:role/pool`,
`POST /api/identities/{compress,outjob,update}`; `GET /api/guild`,
`GET /api/guild/:id/pool`, `POST /api/guild/{compress,outjob}`.
`factory/data/guild-identities.csv` ist Laufzeit-Export, kein getrackter Seed.

## API, MCP und Integrationen

- **Web-Leitstand:** Jobs, Agenten, Sessions, Board, Missionen, Traces, Events,
  Routing und Provider-Einstellungen.
- **HTTP API:** Jobs und Sessions steuern sowie Status, Events, Missionen,
  Freigaben und Ergebnisse abfragen.
- **Letzter Lauf:** `GET /api/jobs/:jobId/last-run` und das MCP-Werkzeug
  `factory_last_run` liefern Aufgabe, Rolle, Versuche, Endphase, Fehlerklasse,
  beruehrte Dateien und Ergebnis des vorigen Laufs. Derselbe Bericht steht beim
  Start im Kontext der Rolle; fehlt er, nennt der Bericht den Grund.
- **MCP/stdio:** FACTORY an MCP-kompatible Clients anbinden.
- **Optionale IDE-Hooks:** Freebuff-/Claude-artige Tool-Aufrufe auf dieselben
  Guard-Regeln abbilden.
- **GitHub-Integration:** Repository-bezogene Abläufe über Connector- und
  Release-Pfade.

## Starten

Voraussetzung ist Node.js 24.15 oder neuer; die Runtime verwendet die
eingebaute `node:sqlite`-API.

```bash
node --version
npm install
npm start
```

Leitstand: `http://127.0.0.1:7717`. Der Daemon lässt sich auch direkt starten:

```bash
node factory/server.mjs --ensure   # detached, wartet auf Health
node factory/server.mjs            # Vordergrund
node factory/mcp.mjs               # MCP über stdio
npm run daemon:restart             # Arbeitsbaum auf origin/main, Daemon auf 7717
```

`npm run daemon:restart` ist der Neustart auf den geholten `origin/main`, ohne
den Hauptbaum anzufassen: eigener Arbeitsbaum unter dem System-Temp, die
bestehende `factory/data/factory.db`, Log unter `artifacts/daemon-<port>-<hash>.log`,
losgelöster Prozess auf `127.0.0.1:<port>`. Der Befehl endet erst, wenn
`/api/health` und `/api/status` geantwortet haben, und druckt PID, Commit und
Missionen. Laufen Missionen, bricht er mit Exit 2 ab und beendet nichts; ein
fremder Listener auf dem Port bleibt unangetastet (Ausnahme: `--force`).

### Von null bis laufender Leitstand

Eine neue Datenbank startet leer: kein Modell im Pool, keine Gilde, kein Team,
keine Persona. Der Daemon legt den Startbestand beim ersten Start selbst
idempotent an — Katalog aus `factory/providers/index.json`, Personas und
Cast, Gilde und Team; nur Fehlendes wird ergänzt, vorhandene Zeilen fasst
er nicht an. `npm run bootstrap` macht dieselbe Arbeit ausdrücklich von
Hand. Forum, Missionen und Jobs bleiben leer; es gibt keinen Backfill.

```bash
npm install
npm run bootstrap    # Katalog, Cast, Gilde, Team; zweiter Lauf legt nichts doppelt an
npm start            # Daemon auf 127.0.0.1:7717
```

Prüfen, ob die Installation steht:

```bash
curl -s http://127.0.0.1:7717/api/pool     # Modelle und Provider belegt
curl -s http://127.0.0.1:7717/api/guild    # Identitaeten und Team belegt
curl -s http://127.0.0.1:7717/api/forum    # total 0, kein Backfill
```

Vorhandene Katalogzeilen fasst der Befehl nicht an: eine Pause (Gewicht 0), ein
Entfernen aus dem Pool oder ein eigener Fetch bleibt die Entscheidung des
Betreibers. Fehlt nach dem Lauf Pool, Gilde, Team oder Persona, endet der
Befehl mit Exit 1 und nennt den leeren Teil.

Für Browser-E2E wird Chromium einmalig installiert:
`npm run test:ui:install`. Danach fehlen auf einer nackten Kiste trotzdem die
Systembibliotheken, und der Start stirbt mit `error while loading shared
libraries: libglib-2.0.so.0`. `npm run test:ui:libs` schließt diese Lücke ohne
root: es lädt die Pakete als `.deb`, entpackt sie nach
`factory/test/.browser-libs` und hängt das Verzeichnis per `LD_LIBRARY_PATH`
und `FONTCONFIG_FILE` ein. Die Suiten importieren denselben Helfer
(`factory/tools/browser-libs.mjs`), ein zweiter Lauf liest nur und ändert
nichts. Fehlt `apt-get` oder schlägt der Download fehl, endet das Skript mit
Exit 1 und nennt die fehlende Bibliothek — es täuscht keinen grünen Lauf vor.
Dasselbe Skript legt `gh` nach `~/.local/bin` (offizielles Release-Tarball,
Probe ist `gh --version`; zweiter Lauf geht nicht ins Netz). Ohne `gh` kommt
`release.branch_binding` nie an seine Prüfung: die Suite scheitert vorher am
fehlenden Werkzeug, und das Ergebnis sieht wie eine Umgebungslücke aus, obwohl
eine Prüfung fehlt. Das Schreiben von `fonts.conf` passiert nur in der
Einrichtung; der Testpfad liest und schreibt nie. Fehlt `apt-get` oder
`dpkg-deb`, bleibt `npx playwright install --with-deps chromium` der Ausweg —
der braucht root.

**Ein fehlender Browser ist rot, kein Skip.** `skipVerdict` in
`factory/test/runner-gate.mjs` gibt `chromium` kein Skip-Recht: fehlt das
Binary, wird die UI-Suite als Fehler mit Namen gewertet. `browser.mjs` beendet
sich bei fehlenden Systembibliotheken ebenfalls mit Exit 1 und `FAIL`.
`npm run test:deep` muss `skip=0` und `run=complete` melden; die vier früheren
Skips (`responsive`, `releaseLock`, `poolUi`, `releaseApi`) sind geschlossen,
`releaseLock` hatte nie einen Browser und trug nur die falsche Registrierung.
Provider-Keys gehören in lokale Konfiguration oder Secret-Dateien, nicht in
Git.

Die kanonische Arbeitsumgebung ist das Workspace-System der Factory:
jeder Workspace läuft in einem eigenen Baum (Git-Worktree) mit eigener
Datenbank (`factory/data/stores/<id>/factory.db`); der Originalcode wird
nie direkt angefasst. Änderungen entstehen als Patches und werden nur mit
Freigabe übernommen — automatisch bei definiertem Schreibrecht im
Workspace oder per expliziter Freigabe des Nutzers (Opt-in).

Verpackung (optional): `docker-compose.yml` legt denselben Daemon in
einen Container (`npm run pipeline:docker`); der Container ist
Auslieferungsform, nicht der Arbeitsweg. Testläufe erhalten eine
bereinigte Workspace-Kopie ohne `.env`, Secrets, Git-Historie, Datenbank
oder `node_modules`; Provider-Keys werden nicht an den Testprozess
vererbt.

Die Sandbox begrenzt den Arbeitsbaum, nicht den Host vor Prozessen, denen der
Betreiber selbst Schreibrechte gibt. Standardbindung ist Loopback; exponierte
Bindings verlangen einen Token, Wildcard-Bindings werden abgewiesen. Jede
`/api`-Route prüft zusätzlich den `Host`-Header gegen die gebundene Adresse,
`localhost`, `127.0.0.1`, `[::1]` und `FACTORY_EXTRA_ORIGINS`; ein fremder Name
endet mit 403. Der Grund: ein GET trägt keinen `Origin`, und Lesen ist nicht
harmlos (Missionsziele, Release-Evidenz, Workspace-Wurzeln). Hinter einem Proxy
gehört dessen Host in `FACTORY_EXTRA_ORIGINS`.

## Qualität, Risiko und Kontextgüte

Drei Größen waren vorher Theater: die „Qualität" eines Jobs, das Risiko einer
Persona und die Güte eines Prompts. Jede hat jetzt eine Formel über Signale,
die der Job selbst liefert.

**Qualität** (`factory/lib/skill-quality.mjs`).
`agent_work_telemetry.quality_score` entsteht nicht mehr aus sieben
if-Zweigen, sondern aus dem Job-Zustand (clean, warn, blocked,
Contract-Fehler, sonst), der Contract-Gültigkeit und -Struktur
(role/status/summary), der Anzahl der Evidence-Einträge, der Vielfalt der
Evidence-Arten (path, command, test, claim, object) und daraus, ob ein
Nachweis einen Pfad oder Begriff des Auftrags nennt. Jeder Anteil ist eine
exportierte Konstante mit Kommentar; die Signale werden als `quality_signals`
neben dem Wert gebucht. Monotonie gilt je Zustand: gleicher Zustand mit mehr
belegter Evidenz ergibt nie einen kleineren Wert. Ein reicher Warn-Job darf
über einem leeren Clean-Job liegen — der Zustand allein ist die schlechtere
Aussage.

**Kein Backfill.** Zeilen von vor dieser Änderung behalten ihren Wert. Die
alten Signale (Evidence-Arten, Nachweis zum Auftrag) stehen in keiner Spalte;
sie wären nur teilweise über `jobs.contract` und gekürzte Vorschauen
rekonstruierbar. Eine rückwirkende Neubewertung wäre eine Schätzung, keine
Messung, und findet deshalb nicht statt.

**Risiko** (`factory/lib/analytics/risk.mjs`). Zwei Kennzahlen, zwei Fragen:
CVaR zum Niveau 0.10 über `quality_score` je Agent (wie schlecht sind die
schlechtesten zehn Prozent?) und Wilson-Untergrenze mit z = 1,96 aus
`completed`/`failed` (welche Quote ist bei dieser Stichprobe noch plausibel?).
1,96 ist die 97,5-%-einseitige Schranke; 95 % einseitig wären 1,645. Der
konservative Wert bleibt, die Beschriftung war falsch.
Unter `CVAR_MIN_SAMPLES = 37` Messläufen liefert CVaR `null` plus Grund statt
einer Zahl. Die 37 sind die Mindeststichprobe der Anzeige, nicht die Bedingung
der Messung: `cvarStability` rechnet mit einem eigenen Mindest-n
(`CVAR_STABILITY_MIN_SAMPLES = 1`) und meldet `stableFrom` als Ergebnis.
`factory/tools/cvar-sample-size.mjs` bucht 40 gemischte Läufe durch den echten
Pfad und misst je n, wie weit sich der Tail beim nächsten Lauf bewegt; der Lauf
vom 11.12.2026 wird ab n = 37 stabil, bei `CVAR_STABILITY_EPSILON = 0.01`.
Die frühere Aussage „stabil ab 36“ war zirkulär: die Reihe begann erst bei 36
und konnte deshalb nur 36 bestätigen. Die Tabelle mit dem erzeugenden Lauf steht
in [`docs/audits/analytics/cvar-stichprobe.md`](audits/analytics/cvar-stichprobe.md);
die Schwelle 37 ist der kleinste Wert, den dieser Lauf deckt. 36 wäre eine
Schwelle, die sich selbst bestätigt; eine 32 aus einem Fremdlauf ohne Beleg im
Repo ist verworfen. Die früheren 20 waren eine Setzung. Beide Werte stehen als
`risk` in Rangliste und Snapshot; die gewichtete Summe in `guild/ranking.mjs`
liest sie nicht und bleibt unverändert.

**Risiko in der Oberfläche.** Wo eine Persona mit Rang und Score steht (Teamliste
im Gilden-Panel, `factory/web/TeamGrowth.jsx`), steht eine Zeile darunter:
`CVaR 15 % · Wilson 49 % · n 24`. Fehlt die Stichprobe, steht dort der Grund statt
einer Zahl: `CVaR zu wenig Messungen (5/37)`. Prozente sind ganzzahlig, damit
keine Nachkommastelle eine Genauigkeit vortäuscht, die die Stichprobe nicht hat;
`Number(null)` ist 0, deshalb wird ein fehlender Wert ausdrücklich als fehlend
behandelt und nicht als Messwert gerendert. Der Titel der Zeile nennt Tail-Niveau,
Mindestmenge und den vollen Grund.

**Kosten bleiben Token, nicht Geld.** Es gibt keine Preistabelle und keinen
Euro-Wert, weder in der Rangliste noch in der Doku.

**Kontextgüte Gamma** (`factory/lib/analytics/context-gamma.mjs`). Der
Prompt-Bauer verortet je kritischem Abschnitt (Auftrag, Ziel, Abnahme) den
`atom_id`, die Position `position_x` als 0..1 relativ zur Promptlänge und die
`format_flags` (Whitespace zusammengezogen, Casing geändert). Diese Zeilen
stehen in `agent_work_telemetry` (`context_atoms`, `context_gamma`,
`context_gamma_reason`).

```
Gamma = exp(-sum(prioritaet * rho(position_x) * tau(format_flags)))
rho(x) = rho_max * 4x(1-x)
tau(f) = 1 + 0.5 * whitespace_geaendert + 0.25 * casing_geaendert
```

`rho_max` ist konfigurierbar, Default 0.03. Ein Override je Provider ist
vorgesehen, aber die Tabelle bleibt leer: es gibt keinen Kalibrierlauf mit
echten Provider-Antworten, also keinen belegten providerspezifischen Wert.
**Offene Kalibrierung.**

Das Messwerkzeug dafür steht: `factory/tools/gamma-calibration.mjs` zieht aus
`agent_work_telemetry` je Provider die Fälle mit `context_atoms`, also
`atom_id`, `position_x` und `format_flags`, und schätzt `rho_max` als die
Stelle im Raster 0 … 0.2, an der Gamma den gebuchten `quality_score` am besten
trifft (kleinste Fehlerquadratsumme, Modellannahme im Modul dokumentiert).
Ausgegeben werden Fallzahl, Schätzwert, RMSE und SSE. Unter
`GAMMA_CALIBRATION_MIN_CASES = 30` Fällen ist der Schätzwert `null` mit Grund —
drei Zeilen sind keine Kalibrierung. Das Werkzeug schreibt nie in die Tabelle;
ein gemessener Wert wird von Hand eingetragen, mit Fallzahl im Kommentar.

Ein Abschnitt, der nicht im Prompt steht, bekommt keine Wunschposition; er
zählt als fehlend, und ohne einen gefundenen Abschnitt ist Gamma `null` mit
Grund.

## Tests und Nachweise

Die Testkette trennt schnelle deterministische Gates, ausführliche native
Prüfungen, Browser-E2E, Container-Fälle und echte Gewichts-Benchmarks. Ein
einzelnes grünes Kommando ist kein Beweis für alle Betriebsarten; welche
Betriebsart gilt, steht in [`AGENTS.md`](../AGENTS.md#zwei-betriebsarten).

**Der Dev-Server ist der Klick-Host.** `npm run dev:ui` liefert `index.html`
(Quell-Boot) und proxyt `/api` und `/ui` auf den Daemon. `changeOrigin` bleibt
aus, weil der Daemon `Host` und `Origin` gegen dieselbe Allowlist prueft; den
Dev-Port traegt `FACTORY_EXTRA_ORIGINS` ein. `npm run test:ui:klick`
(`factory/test/ui-klick.mjs`) startet einen eigenen Wegwerf-Daemon, klickt jeden
Fall im echten Chromium und endet bei Abweichung mit `FAIL` und Screenshot. Die
Abhakliste steht in
[`docs/audits/ui-klick/2026-12-12-inventar.md`](audits/ui-klick/2026-12-12-inventar.md).

**Zeitbudget.** Das Gesamtbudget steht in `factory/test/budgets.mjs`
(`totalBudget`) und wächst mit den gemessenen Dauern der Teile, die wirklich
an sind; es ist keine feste Zahl aus einem alten Lauf. Die Grenze je Teil ist
2x die gemessene Dauer — ohne feste Untergrenze und ohne Deckel; ein Teil ohne
eigene Messung bekommt den Median der gemessenen Teile. Ein gerissenes Budget
endet als namentlicher Fehlschlag der Testzeit und wird nicht mit
`--no-verify` umgangen: wer die Grenze umgeht, hat keinen Nachweis, sondern
eine Ausrede.

**Werkzeuge werden geprobt, nicht geraten.** Jede Suite, die ein Werkzeug
braucht, traegt in `factory/test/suites.mjs` ein `requires`: `gh`, `chromium`
oder `posix`. `factory/test/probes.mjs` fuehrt die Sonde vor dem Start aus:
`gh --version` fuer die CLI, ein echter Chromium-Start mit leerem Kontext fuer
den Browser, `process.platform` fuer POSIX-Signale. Jede Sonde liefert `ok`,
`command` und `detail`. Fehlt das Werkzeug, wird die Suite nicht gestartet und
zaehlt als `skip` mit Grund und Sonde; ist es da und die Suite scheitert, ist
das ein `fail` ohne Ausrede. Die fruehere Zeile
die frühere Sammelzeile für Läufe mit Umgebungslücken ist entfallen: sie machte aus vier nie
gelaufenen Teilen einen gruenen Lauf.

**Der Vertrag wird gegen den Pruefer gehalten, nicht gegen die Doku.**
`contracts/output.json` fuehrt `plan.step.purpose` als Pflichtfeld eines
Plan-Schritts; `planProblem` in `lib/domain/contract.mjs` prueft `id`, `title`,
`depends_on`, `expected_result` und `acceptance`. Ein Schritt ohne Zweck bestand
also jede Abnahme. Jetzt liest der Pruefer die Feldliste aus dem Katalog
(`planStepFields()`); ein neues Feld im Vertrag ist damit sofort Pflicht, ohne
Handgriff im Code. Dasselbe fuer Befunde (`findingRequired: ["problem"]`) und
fuer `required`: ein Pflichtfeld, das der Katalog nennt, wird generisch geprueft.
`factory/test/contract-fields.mjs` prueft die Regel, nicht das eine Feld — auch
mit einem erfundenen Feld `rollback`.

**Ein Netzfehler ist ein Befund, kein 500.** `refreshCapabilityMetadata` nimmt
den Transport als Parameter (`fetchImpl`). Fehlt der Ausgang, warf der alte Pfad
`TypeError: fetch failed` ohne Code; die Route antwortete 500, und `session-api`
brach an dieser Stelle ab — 36 Pruefungen liefen nie. Jetzt ist der Fehler
typisiert (`capabilities.unreachable` mit Provider und Grund, `provider_error`
mit HTTP-Status), die Route uebersetzt ihn in 502/409/404/400 mit `error` und
`code`, und der Store bleibt ueber einen Stub-Transport testbar. Eine Sonde
braucht es nicht: der Stub deckt den Store, ein geschlossener lokaler Port deckt
die Route.

**Extern heisst: kein Kind-Job.** `gate`, `preflight`, `post-commit` und
`publish` stehen mit Grund in `EXTERNAL_ROLES`. `factory/test/external-roles.mjs`
belegt beide Haelften: `factory_enqueue` und `POST /api/jobs` nehmen sie oben an
(Rolle existiert als Datei), `dispatch_job` weist sie als Kind ab, und eine
Rolle ohne Datei wird oben mit 400 `feld: role` abgewiesen.

**Eine Rolle, eine Quelle.** Wer prueft, stand vorher an drei Stellen: neun
Rollen in `lib/relation/base.mjs`, sechs in `lib/review-independence.mjs` (davon
`reviewer` und `auditor` ohne Rollendatei), vier im Vertrag
`contracts/output.json`. Dieselbe Rolle war damit je nach Leser Pruefer oder
nicht. Jetzt fuehrt `factory/lib/role-truth.mjs` die Liste (neun Rollen, jede mit
Datei); `relation/base.mjs` und `review-independence.mjs` lesen daraus, der
Vertrag nennt keine eigene Fassung mehr. `isReviewRole` in `model-router.mjs`
und `orchestrator.mjs` und die Buchfuehrung in `relation.mjs` und
`relation/evidence.mjs` sagen damit dasselbe.

**Jede Rolle hat einen Auftraggeber oder einen Grund.** Von 39 Rollendateien
waren 21 ohne Manager im Baum — darunter alle fuenf Legacy-Charaktere, `main`
und `art-director`, also Figuren mit Portraet ohne Auftrag. 17 Rollen haengen
jetzt im Baum (`main` und `art-director` am Orchestrator, die Legacy-Rollen am
Abteilungsmanager, die Recherche- und Werkzeugrollen am Teamlead). `gate`,
`preflight`, `post-commit` und `publish` stehen mit Grund in `EXTERNAL_ROLES`:
sie brauchen ein externes Protokoll und wuerden im Baum `blocked` liefern. Sie
haben keinen Gilden-Sitz mehr. 39 = 35 erreichbar + 4 extern.

**Der Drift-Test zaehlt.** `factory/test/catalog-drift.mjs` (Gate-Suite
`catalogDrift`, 11 Pruefungen) vergleicht Rollendateien, `HIERARCHY`,
`EXTERNAL_ROLES`, Pruefrollen, Vertrag, Charaktere, Gilden-Sitze, Cast-Tabelle,
Rollenklassen und Spezialisierungen. Vier Pruefungen bauen absichtlich eine
Abweichung ein — eine Rolle aus dem Baum entfernt, eine Phantom-Rolle in den
Baum, ein Sitz ohne Datei, eine zweite Pruefrollenliste im Vertrag — und
verlangen, dass sie mit Ort und Rolle benannt wird. Ohne diese vier waere "0
Abweichungen" nur eine Behauptung ueber eine Funktion, die immer 0 liefert.

**Der eigene Daemon ist der eigene.** Ein fester Testport gehoert der Suite,
nicht dem Prozess, der zufaellig darauf lauscht. `factory/test/lib/daemon-identity.mjs`
belegt den Port vor dem Start (`portHold`) und vergleicht nach dem Health-Poll
die `pid` aus `/api/health` mit dem gestarteten Kind (`assureOwnDaemon`).
`session-api`, `delegation-loop`, `routing-live`, `contract-advance`,
`release-lock` und `events-pipeline` benutzen den Waechter; `release-api` hatte
den `ownOnly`-Zaun schon. Der Grund steht im Changelog `0.0.13j`: ein fremder
Rest-Daemon mit totem Stub antwortete mit 200, die Suiten hielten ihn fuer ihren
eigenen, und 25 Jobs starben mit `Provider nicht erreichbar (netz)`, waehrend
der eigene Stub null Aufrufe zaehlte. Heute ist das ein FAIL mit Port, fremder
PID und DB.

**Vier Zustaende, vier Zahlen.** Der Lauf schreibt
`SUMMARY  status pass=… fail=… skip=… not_run=… run=complete|incomplete` und
`SUMMARY  skips=…` mit jedem Grund. `factory/lib/run-summary.mjs` ist die
einzige Ableitung; `verify.mjs`, `tools/metrics-record.mjs` und
`test/docs-metrics.mjs` lesen dieselbe Zeile. Ein Lauf mit `skip > 0` oder
`not_run > 0` ist `incomplete`, endet mit Exit 1 und ersetzt **keine** Messung:
`metrics.json` bleibt stehen, stattdessen entsteht
`docs/metrics/testrun-<datum>-incomplete.md` mit Datum, Zahlen und Skip-Liste.
`docs-metrics --from-log` verweigert ein Log ohne diese Zeile oder mit Skips.
Damit kann ein halber Lauf nicht mehr als Messstand in die Doku wandern.

**Eine Uhr, die der Test stellt.** Das RPM-Fenster rechnet in
`factory/lib/routing/window.mjs`; `keyFreeAt`, `waitFrom` und `rpmPlan`
bekommen den Zeitpunkt uebergeben und lesen selbst keine Uhr. Der Router liest
`Date.now()` genau einmal pro Entscheidung. `factory/test/rpm-clock.mjs` schiebt
die Zeit selbst vor und prueft Freigabe, Wartezeit und Deckel gegen die
injizierte Zeit; der Integrationstest `rpm-window.mjs` prueft danach nur noch,
dass der Daemon die Rechnung benutzt, und benutzt fuer den Deckel-Fall ein
Fenster, das den Test ueberdauert.

**Warten ist begrenzt, aber nicht auf einen Versuch.** Ein volles Fenster
beantwortet `pickKey` mit `keys_busy` und der Restzeit. `chat()` wartet diesen
Rest und versucht es erneut; das wiederholt sich, solange Budget
(`config.keyWaitMs`, Default 60000 ms) und Versuchsanzahl (8) es zulassen. Ein
einzelner Versuch war zu wenig: bei einer Welle ueber der RPM-Grenze wachen
mehrere Aufrufer am selben Fensterrand auf, nur einer bekommt den Slot, und die
uebrigen brauchen den naechsten Versuch statt eines Exit 3. `rpm-wave.mjs`
belegt beides: drei gleichzeitige Aufrufe bei einem Slot werden fertig (einer
mit mehreren Warteversuchen), und ein kleines Budget endet weiterhin mit
`keys_busy`.

**Welche Läufe es gibt.** Von den vielen `test:*`-Skripten in `package.json`
 sind nur wenige Pflicht. Die Wahrheit über Suiten und Pflichtfälle führen
`factory/test/suites.mjs` und `factory/test/checks.mjs`; diese Tabelle sagt
nur, wann welcher Lauf gefahren wird:

| Lauf | Kommando | Wann |
|---|---|---|
| Standardlinie (Pflicht vor jedem Push) | `npm test` | fährt `npm run test:docs` vorweg, dann die schnellen Suiten ohne Netz, Browser und Modell |
| Nur Doku | `npm run test:docs` | bei reinen Doku-Änderungen; kein Ersatz für die Standardlinie vor Push |
| Bereichslauf | `npm run test:scope -- <bereich>` bzw. `npm run test:scope:auto` | während der Arbeit am Zweig, Sekunden statt Minuten |
| Tiefenlauf | `npm run test:deep`, allein `npm run test:separated` | Release-Abnahme: alle registrierten Suiten, Browser nur mit E2E |
| Browser | `npm run test:e2e`, `npm run test:deep:e2e`, `npm run test:ui:klick` | manuell/opt-in, braucht Chromium |
| Eigene Abnahme | `npm run test:e2e:live`, `npm run test:docker:all`, `npm run benchmark:weights -- --yes` | echter Provider, Container oder echte Gewichte; nie Teil der Standardlinie |
| Einzel-Suiten | alle übrigen `test:*`-Skripte | manuell zur Fehlersuche; rot oder grün hier ist kein Gate-Urteil |

Die lange Kommandoliste darunter ist das Nachschlagewerk zu den Einzel-Suiten,
keine Pflichtliste:

```bash
npm test                              # schnelles Gate inklusive Doku-Check
npm run test:scope -- ui              # nur die Bereiche, die der Zweig anfasst (Sekunden)
npm run test:scope:auto               # Bereiche aus `git diff --base origin/main` ableiten
npm run test:deep                     # ausführliche native Tiefenabnahme ohne E2E
npm run test:separated                # Mission, lokales Release, Progression, Delegation seriell
npm run test:e2e                      # kontrollierter Browser-E2E-Lauf
npm run test:deep:e2e                 # Tiefenabnahme mit zugeschaltetem E2E
npm run test:hooks                    # Rollen, Pfade, Werkzeuge und Guards
npm run test:paths                    # absolute und interne Pfadgrenzen
npm run test:workspaces               # Workspace-Registry, Duplikate, Browse-Auth
npm run test:routing                  # Router, Matrix, Persistenz und Live-Pfad
npm run test:models                   # Modell-Pool, Katalog, Auswahl und Gewicht
npm run test:weights                  # Skalen, Prompt-Budget, Eskalation
npm run weights:report                # read-only Report zu Regret und Kosten
npm run benchmark:weights -- --yes    # echte Probe mit neutralen Gewichten
npm run test:sessions                 # Sessions, Capabilities und Kontext
npm run test:hierarchy                # Delegation und atomare Batches
npm run test:intake                   # Lane-Entscheidung chat/quick/mission
npm run test:events                   # Event-Envelope, SSE, Replay, Reconnect
npm run test:github                   # OAuth, Repos, Klone, Worktrees gegen Stub
npm run test:job-input                # Eingabeklassifikation und Scope
npm run test:missions                 # Missionsstufen, Evidenz, Release-Gate
npm run test:idle-channel             # Inbox, Wake, Abbruch, Scope-Revision
npm run test:domain                   # Domänenregeln
npm run test:identities               # Identitäten, Ton, Pool, CSV, Outjob
npm run test:guild                    # Gilde, Team-Auswahl, Cap, CSV, Outjob
npm run test:relation                 # Sitzplan, Pin/Auto, Evidenz, Fokus, Rivalitaet
npm run test:l4                       # Brief-/Level-Ableitungen, Registry- und PNG-Struktur
npm run test:ui:modules               # Einstieg, Manifest, Registry, keine Legacy-Datei
npm run assets:rooms                  # Bühnenschnitte der Räume neu bauen (sharp)
npm run test:portraits               # 30er-Porträtpool, Merkmale, Eindeutigkeit
npm run test:patches                  # Patch-Engine, Graph und API
npm run test:release                  # Release-Gate mit temporärem Git-Repo
npm run test:release:api              # Daemon und Chromium
npm run test:ui:responsive            # responsive UI-Prüfung
npm run test:ui:libs                  # Browser-Bibliotheken und gh ohne root bereitstellen
npm run test:e2e:live                 # echter Job gegen den echten Provider (eigene Abnahme)
npm run test:docker                   # rotierender Container-Fall
npm run test:docker:all               # alle Container-Fälle
npm run pipeline:docker               # Container bauen, starten, Pipeline fahren
npm run hooks:install                 # lokale Hooks aktivieren
```

`npm test` ist die **Standardlinie**: Es fährt die Suiten mit `fast: true` aus
`factory/test/suites.mjs` in einem begrenzten Worker-Pool (auf Windows
standardmäßig zwei Starter, sonst vier). `fast` heißt gemessen: alles, was auf
dieser Maschine unter sechs Sekunden bleibt — ohne Netz, ohne Browser, ohne
Modell. Wie lange die Linie wirklich braucht, steht als ein Wert im
[Messblock](audits/testkette/runner-messung.md).

Pflicht ist nicht mehr eine Zahl, sondern eine Menge von Namen:
`factory/test/checks.mjs` führt je Suite die Pflichtfälle; `npm run
checks:record` schreibt sie aus einem echten Lauf. Ein fehlender Name ist rot,
ein neuer Name ist eine Warnung. Eine Summe konnte den Tausch zweier Fälle
nicht sehen — gleiche Zahl, andere Abdeckung.

Die Kerntests (Mission, lokales Release, Progression, Delegationskette) laufen
nicht mehr bei jedem Push: der alte Gesamtlauf brauchte gemessen 678,9 s, der
separierte Block allein 348,4 s. Sie laufen im Tiefenlauf mit;
`npm run test:separated` fährt sie allein. Kein Test ist entfallen.
Zeitüberschreitungen und ein gerissenes Pool-Budget werden namentlich als
Fehler benannt. Was nicht Teil der Linie ist, wird als nicht ausgeführt
ausgewiesen und nicht als grüner Test gezählt.

Die Zeitgrenze je Suite kommt aus der Messung: `factory/test/budgets.mjs` setzt
sie auf 2x `estMs`; ohne eigene Messung gilt der Median der gemessenen Teile.
Das Gesamtbudget folgt dem letzten vollständigen Lauf dieser Maschine (2x, in
`factory/test/.tmp/gate-budget.json`) und der Summe der Teile. Ein Timeout nennt
diese Messung und heißt „Grenze falsch bemessen“, nicht „Code kaputt“; ein
Budgetriss bei fremden Läufen zählt als Last, nicht als Code-Fehler.

`npm run test:scope -- <bereich>` fährt nur die Suiten der angefachten Bereiche
(Pfad-Tabelle und Import-Graph in `factory/test/scope.mjs`); `--scope auto`
leitet sie aus `git diff --base` ab. Eine Datei ohne Bereich bricht mit ihrem
Namen ab, statt „dann eben alles“ zu fahren; zwei Bereichsläufe auf einem
Arbeitsbaum schließt ein Lock aus. Der volle Lauf bleibt Pflicht vor `main`.

Jeder Lauf meldet sich mit PID (`factory/test/run-load.mjs`). Läuft parallel ein
fremder Gate-Lauf, gilt ein Timeout als Ressourcenkonkurrenz: der Lauf meldet
`GATE under-last` und endet mit Exit 2, nicht als Code-Fehler. Marker allein
reichen nicht — ein fremder Lauf aus älterem Stand schreibt keinen; deshalb
zählt bei einem Timeout auch die Zahl fremder Node-Testprozesse auf der Maschine.

### Was ist das Tiefen-Gate?

`npm run test:deep` ist derselbe Runner mit `--deep`: Er fährt **alle**
registrierten nativen Suiten, also die Standardlinie plus die langsameren
Teile (Mission, Release, Progression, Delegation, Rotation, Browser-Suiten,
Selbsttests). Die als `separated` markierten Kerntests stecken dort bereits
im Pool; das Zeitfenster der Standardlinie gilt nicht. Browser-E2E läuft nur
mit `--e2e` mit (`npm run test:deep:e2e`), Container nie.

Der echte Provider-Lauf ist eine eigene Abnahme: `npm run test:e2e:live` startet
einen echten Daemon, seeded den Modell-Pool und fährt einen echten Job gegen den
Provider (Secrets `Nvidia`/`Agnes`, Netz nötig). Der Lauf schreibt seinen Beleg
mit maskierten Key-Referenzen nach `docs/evidence/e2e-live/`. Ein fehlender
Key oder ein HTTP 401 ist rot, kein Skip.

Das Tiefen-Gate ist die **Abnahme für einen Release**, nicht der Befehl für
jeden Zwischenstand: Es dauert länger, braucht Chromium für die UI-Teile und
prüft die Registry-Untergrenze. Welche Teile rot sind, steht namentlich in
[`todo.md`](../todo.md); ein grüner Gate-Lauf ersetzt den Tiefenlauf nicht.

### Ein Browser, ein Ziel

Alle Browser-Tests teilen sich einen Helfer: `factory/test/browser.mjs`. Er
liefert Ziel und Browser — und er beweist das Ziel, bevor der erste Klick
passiert.

- **Adresse und Token aus einer Quelle.** Reihenfolge: `FACTORY_URL` (mit
  `FACTORY_TOKEN`), dann `FACTORY_PREVIEW_URL` als ausdrückliche
  Dev-/Preview-Origin, dann der laufende Daemon aus `pid.json` neben der DB,
  dann ein eigener Testdaemon auf freiem Port mit eigenem Datenverzeichnis. Was
  benutzt wurde, steht als Zeile im Log. Eine Preview gilt nur, wenn sie auch
  die API beantwortet; einen zweiten Pfad zur selben Seite baut der Test nicht.
- **Drei Beweise vor dem Start.** `GET /api/health` muss `ok:true` liefern, mit
  gesetztem Token muss `GET /api/status` 200 antworten, und `/` muss den
  L4-Einstieg `/ui/l4-boot.js` ausliefern. Jeder Fehlschlag bricht ab, bevor
  Chromium startet: kein leerer Screenshot, keine stille grüne Null.
- **Headless ist Standard.** Sichtbar nur mit `--headed` (oder
  `FACTORY_TEST_HEADED=1`), und dann mit demselben bewiesenen Ziel.
- **Aufräumen zählt.** Browser und Kontext schließen im `finally`; ein weiterhin
  verbundener Browser ist ein Fehlschlag. Die Suiten melden `browser_clean`,
  `daemon_clean` und die Zahl der Waisen.
- **Token-Grenze.** Die Oberfläche sendet keinen Token; der Test schickt ihn per
  Header an `fetch`/XHR. Der Live-Strom läuft über `EventSource`, und das kann
  keine Header tragen: mit erzwungenem Token bleibt der Strom tot. Ein eigener
  Testdaemon startet deshalb loopback-only und ohne Tokenzwang.

Eine Suite mit eigenem Fixture nimmt nur einen eigenen Testdaemon
(`ownOnly`): `test:release:api` seedet eine Release-Zeile in ihre DB und lehnt
`FACTORY_URL` ab, weil sie sonst eine andere DB prüfte als ihr Fixture.

### Container ist optional

Container-Fälle sind eine eigene Abnahme (`npm run test:docker:all` bzw.
`--docker`), kein Bestandteil von `npm test` oder `test:deep`. Ohne
Container-Laufzeit (Docker) meldet der Lauf `SKIP docker_e2e`; das ist kein Fehlschlag und
kein offener Punkt. Wer Container prüfen will, startet sie bewusst; wer sie
nicht braucht, lässt sie aus. Der Gewichts-Benchmark ist ebenfalls eine echte,
optionale Probe.

Der vorgeschaltete Doku-Check prüft Architekturangaben, Modulzahlen,
UI-Module, Importbeziehungen, Zeilenanker, den Messblock und den Doku-Kanon.
Der lokale Pre-Commit-Hook synchronisiert die Zahlen-CSV; der Pre-Push-Hook
fährt das Gate. Einmal pro Klon werden sie mit `npm run hooks:install`
aktiviert. Es gibt keinen externen CI-Lauf.

## Zahlen und Messstand

`docs/metrics/factory-metrics.csv` ist die datierte Zahlenhistorie: eine Spalte
pro Stand, eine Zeile pro Kennzahl. Der Pre-Commit-Hook synchronisiert sie und
blockiert nie; nach einem Merge-Konflikt trägt `npm run metrics:resolve` eine
neue Spalte ein. Aufbau, Befehle und Grenzen stehen in
[`docs/metrics/README.md`](metrics/README.md).

Der Messblock der Testkette steht in
[`docs/audits/testkette/runner-messung.md`](audits/testkette/runner-messung.md),
die Quelle in `metrics.json`. Ältere Zahlen in Texten sind kein Ersatz für den
aktuellen Messstand.

## Grenzen und Betrieb

FACTORY macht Abläufe nachvollziehbar und erzwingt definierte Übergänge. Sie
kann nicht jede inhaltliche Behauptung eines Modells automatisch verifizieren.

- **Einzelplatzbetrieb:** SQLite und Daemon sind für einen lokalen Betreiber
  ausgelegt, nicht als Mehrbenutzer-Datenbank.
- **Netzwerk:** Standardmäßig Loopback. Exponierte Bindings benötigen einen
  Token; Wildcard-Bindings werden abgewiesen.
- **Inhaltliche Wahrheit:** Ein valider Contract bestätigt Struktur und
  Pflichtfelder. Ob eine Aussage stimmt, prüfen Diff, Trace, Test und Evidenz.
- **Routing:** Scores sind datenbasierte Heuristiken. Ein guter Score
  garantiert keine gute nächste Antwort.
- **Provider:** Keys, Quoten, Preise und Modellverfügbarkeit ändern sich
  außerhalb der Runtime. Der Router kann Ausweichrouten bewerten, keine
  Provider-Verfügbarkeit herstellen.
- **Hardware:** Lokale Modelle sind durch Hardware und Server begrenzt.
- **Dateisystem:** Die Patch-Engine rollt gewöhnliche Fehler zurück, bietet aber
  keine vollständige Crash-Atomizität über beliebige Dateisystemzustände.
- **Modellstreaming:** Antworten werden nicht Token für Token gestreamt;
  Jobfortschritt ist über Events und Trace sichtbar.

Kurz: FACTORY organisiert Agentenarbeit, hält Zustände fest, setzt Rechte und
Abnahmebedingungen durch und macht Entscheidungen prüfbar. Sie verwandelt eine
falsche Prämisse nicht in eine richtige, nur weil mehrere Agenten sie
nacheinander wiederholen.

## Technische Nachträge

Behobene Fehler stehen mit Datum, Ursache und Lauf in
[`CHANGELOG.md`](../CHANGELOG.md); vollständige Auftragsberichte im
[`MILESTONES.md`](../MILESTONES.md); verdichtete Phasen-Audits in
[`docs/archiv/`](archiv/README.md). Offene technische Punkte führt `todo.md`,
nicht dieses Handbuch. Ein Satz, der einen Zustand behauptet, ohne Lauf, ist
Prosa (`docs/DEFINITIONEN.md`).
