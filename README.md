# MAS Workflow-Projekt (WiSe 2026/27) – Team 14: Greifwerk GmbH

Dieses gemeinsame Git-Repository dient der Zusammenarbeit, Sicherung gemeinsamer Projektstände und technischen Integration aller Artefakte (BPMN-Prozessmodelle, Camunda-Formulare, JavaScript-Skripte und UiPath-RPA-Bots) für das Workflow-Projekt der **Greifwerk GmbH** (Nachrüstung kollaborativer Roboterzellen zum Kauf oder zur Miete).

---

## 1. Lokales Setup & Technische Umgebung

Da kein zentraler Hochschul-Deployment-Server zur Verfügung steht, entwickelt und testet jedes Teammitglied lokal auf dem eigenen Rechner mit **Camunda Platform Run**. Um ein einheitliches technisches Grundverständnis sicherzustellen und Kompatibilitätsprobleme zu vermeiden, nutzt das gesamte Team verbindlich folgende Versionen:

* **Workflow-Engine:** Camunda Platform Run **7.23.0**
* **Java-Version:** Java **17** (LTS, z. B. Eclipse Temurin / OpenJDK 17) -> Verbindlich festgelegt für Integrationstest, Partnertest und Abgabe; mit Java 25 starten in Camunda 7.23 keine Prozesse mit JavaScript-Tasks.
* **Modellierung:** Camunda Modeler **5.x** (mit aktiviertem `bpmnlint`)
* **RPA-Umgebung:** UiPath Studio (ausgeführt auf dem Windows-PC von Tobias Meyer)

### Lokale Deploy- und Testlogik
1. **Repository klonen / aktualisieren:** Das Repository wird lokal geklont und vor jedem Arbeitsbeginn über `git pull` auf den neuesten Stand gebracht.
2. **Camunda Run starten:** Die lokale Camunda-Run-Instanz wird über `start.bat` (Windows) bzw. `./start.sh` (macOS/Linux) gestartet und ist unter `http://localhost:8080/camunda/` erreichbar.
3. **Deployment & lokaler Test:**
   * Prozessmodelle (`.bpmn`), Formulare (`.form`) und externe Skripte (`.js`) werden direkt aus den jeweiligen Projektordnern über den **Camunda Modeler** (Deploy-Button) oder die REST-API auf die lokale Engine deployed.
   * Neue und geänderte Prozesse werden zunächst lokal in der **Camunda Tasklist** durchgespielt und im **Camunda Cockpit** auf Variablenübergabe, Gateways und Fehlerfreiheit geprüft, bevor sie ins Repository gepusht werden.

---

## 2. Ordnerstruktur

Alle für die gemeinsame Weiterentwicklung und Integration relevanten Dateien werden ausschließlich in den folgenden Verzeichnissen abgelegt:

```
/
├── bpmn/                  # Ausführbare BPMN-2.0-Prozessmodelle (.bpmn)
├── forms/                 # Camunda-Formulare (.form) für Start-Events und User Tasks
├── scripts/               # Externe JavaScript-Dateien (.js) für Service-/Script-Tasks (REST-Aufrufe)
├── bots/                  # UiPath-RPA-Projekte und Testdaten für B1, B2 und B3
│   ├── B1_TasklistBot/    # Tasklist-Bot (Aufgabe 3B – Massenstart von Anfragen)
│   ├── B2_ErsatzteilBot/  # Ersatzteil-Bestell-Bot im Lieferantenportal
│   └── B3_HRAnlageBot/    # HR-Anlage-Bot in OrangeHRM
├── docs/                  # Begleitende technische Dokumentation, Beispiel-Payloads und Testdaten
└── README.md              # Projektdokumentation, Setup, Konventionen und Integrationsablauf
```

---

## 3. Benennungsregeln

Alle Dateinamen verwenden **ausschließlich ASCII-Zeichen** (keine Umlaute `ä/ö/ü/ß`, keine Leerzeichen oder Sonderzeichen).

### 3.1 BPMN-Modelle (`/bpmn`)
* **Schema:** `PascalCase.bpmn` (identisch zur Prozess-ID im Camunda Modeler)
* **Verbindliche Dateinamen:**
  * `AnfrageBearbeiten.bpmn` *(Auftrag/Bestellung)*
  * `ZelleEinrichten.bpmn` *(Wertschöpfung – Hauptprozess)*
  * `InbetriebnahmeBeimKunden.bpmn` *(Wertschöpfung – Subprozess / Call Activity)*
  * `StoerungBearbeiten.bpmn` *(Service)*
  * `PersonalGewinnen.bpmn` *(Recruiting – Hauptprozess)*
  * `Onboarding.bpmn` *(Recruiting – Subprozess / Call Activity)*

### 3.2 Camunda-Formulare (`/forms`)
* **Regel:** `<Prozesskuerzel>_<ExakterTaskNameInPascalCase>.form`
  * `<Prozesskuerzel>` ist immer `Anfrage`, `Zelle`, `Stoerung` oder `Personal`.
  * `<ExakterTaskNameInPascalCase>` entspricht **zeichengetreu dem vollständigen Namen des Start-Events bzw. User Tasks im BPMN-Modell** (zusammengeschrieben in PascalCase, Umlaute als `ae`/`oe`/`ue`/`ss`, Leerzeichen und Bindestriche entfallen; für das Startformular wird `Start` verwendet).
* **Verbindliche Beispiele (passend zu den Modellen):**
  * `Anfrage_Start.form`, `Anfrage_MachbarkeitPruefen.form`, `Anfrage_AngebotErstellen.form`
  * `Zelle_Start.form`, `Zelle_ProjektPlanen.form`, `Zelle_ZelleAuslegen.form`
  * `Stoerung_Start.form`, `Stoerung_StoerungAusDerFerneAnalysieren.form`, `Stoerung_WareneingangBestaetigen.form`
  * `Personal_Start.form`, `Personal_BewerbungsunterlagenPruefen.form`, `Personal_BewerbungsgespraechFuehren.form`

### 3.3 Skripte / REST-Anbindungen (`/scripts`)
* **Schema:** `camelCase.js` (benannt nach externem Dienst und Aktion)
* **Verbindliche Dateinamen:**
  * `openrouteserviceFahrzeit.js` *(REST-Aufruf Geocoding & Directions im Prozess Anfrage bearbeiten)*
  * `githubIssueAnlegen.js` *(REST-Aufruf GitHub Issues API im Prozess Zelle einrichten)*
  * `githubIssueSchliessen.js` *(REST-Aufruf GitHub Issues API im Subprozess Inbetriebnahme)*
  * `slackBereitschaftAlarmieren.js` *(REST-Aufruf Slack Web API im Prozess Störung bearbeiten)*
  * `slackLoesungMelden.js` *(REST-Aufruf Slack Web API Thread-Antwort im Prozess Störung bearbeiten)*

### 3.4 RPA-Bots (`/bots`)
* **Schema:** `B<Nummer>_<BotName>` als Unterordner mit UiPath-Projektdateien (`Main.xaml`, `project.json`) sowie ggf. Testdaten (`.csv`/`.xlsx`)
* **Verbindliche Ordnernamen:**
  * `B1_TasklistBot/`
  * `B2_ErsatzteilBot/`
  * `B3_HRAnlageBot/`

---

## 4. Organisation der Zusammenarbeit & Arbeitsregeln

1. **Paralleles Arbeiten:** Jedes Teammitglied entwickelt und testet zunächst lokal auf dem eigenen Rechner und pflegt primär die Artefakte seines zugewiesenen Prozesses (Hermann: *Anfrage*, Tobias: *Wertschöpfung*, Phi: *Service*, Heldine: *Recruiting & Bots*).
2. **Regelmäßige Zusammenführung & Abstimmung:**
   * Vor größeren Änderungen an gemeinsam genutzten Variablennamen oder Schnittstellen erfolgt eine kurze Abstimmung im Team-Chat.
   * Getestete Änderungen werden zeitnah in den `main`-Branch des Repositories zusammengeführt, spätestens jedoch vor den wöchentlichen Freitags-Meetings (11:00 Uhr) sowie vor Sprintwechseln und Abgaben.
3. **Aussagekräftige Commits:** Jede Änderung wird mit einem klaren Commit-Kommentar inkl. Arbeitspaket-Nummer versehen (z. B. `AP-29: Beispielprozess fuer REST-Aufruf hinzugefuegt`).
4. **Sicherheit & Zugangsdaten:** API-Schlüssel und Tokens (openrouteservice, GitHub PAT, Slack Bot-Token) werden **niemals** im Klartext ins Repository eingecheckt, sondern lokal bzw. über Platzhalter/Umgebungsvariablen eingebunden.

---

## 5. Team-Integrationsstand & Integrationstests

### Herstellung des Team-Integrationsstands
Spätestens vor **Sprintwechseln**, **Integrationsprüfungen** und **Abgaben** wird aus dem aktuellen Stand des `main`-Branches ein verbindlicher **Team-Integrationsstand** hergestellt:
1. Der aktuelle Gesamtstand wird aus dem Repository bezogen (`git pull`).
2. Alle Prozessmodelle, Formulare und Skripte werden gemeinsam in einer sauberen lokalen Camunda-Run-Umgebung deployed.
3. Das Zusammenspiel der Prozesse (insbesondere Variablenübergaben zwischen Haupt- und Subprozessen sowie zwischen *Anfrage bearbeiten* und *Zelle einrichten*), die externen REST-Anbindungen und die RPA-Bots werden durchgängig getestet.
4. Festgestellte Integrationsprobleme werden als Befund dokumentiert und im Team behoben.

### Verantwortlichkeit für Integrationstests (Rollenlogik)
* Die technische Integration ist eine Gemeinschaftsaufgabe des gesamten Teams.
* Der **Qualitätsverantwortliche (Tobias Meyer)** achtet besonders darauf, dass regelmäßig ein integrierter Teamstand hergestellt wird, die Beiträge aller Teammitglieder konsistent zusammenpassen, Inkonsistenzen frühzeitig sichtbar werden und Integrationstests rechtzeitig durchgeführt werden.

---

## 6. Teamübersicht (Team 14)

| Name | Rolle | Hauptprozess / Schwerpunkt |
| :--- | :--- | :--- |
| Hermann Witte | Projektkoordinator | Auftrag/Bestellung (`AnfrageBearbeiten`) |
| Heldine Nitepop Djeazet | Kommunikationsverantwortliche | Recruiting (`PersonalGewinnen` & `Onboarding`), Git & Bots |
| Tobias Meyer | Qualitätsverantwortlicher | Wertschöpfung (`ZelleEinrichten` & `InbetriebnahmeBeimKunden`), Integrationstests |
| Luong Duc Phi Le | Dokumentations- und Medienverantwortlicher | Service (`StoerungBearbeiten`) |

---

## 7. REST-Aufrufe aus JavaScript-Tasks (Beispiel & Vorgehen aus AP-29)

Für die Anbindung externer REST-Dienste (*openrouteservice*, *GitHub REST-API*, *Slack Web API*) nutzt Team 14 **Script Tasks** (`scriptFormat="javascript"`).

### Verbindlicher Weg für alle REST-Aufrufe (Beispiel & S1 bis S3)
* **Externe `.js`-Datei im Ordner `/scripts`:** Sowohl das Referenzbeispiel (`RestAufrufBeispiel.bpmn` → `scripts/restBeispielGitHub.js`) als auch die produktiven Service-Tasks (`S1` bis `S3`) lagern den JavaScript-Code in eigene `.js`-Dateien im Verzeichnis `/scripts` aus und binden diese im Camunda Modeler über **`Script type: External resource`** mit dem Pfad **`deployment://<Dateiname>.js`** ein.
* **HTTP-Kommunikation:** Die Skripte nutzen Javas Standardbibliothek (`java.net.URL` und `java.io.BufferedReader`), um HTTP-Requests zu senden, parsen die JSON-Antwort per `JSON.parse(...)` und schreiben die Ergebnisse über `execution.setVariable(...)` in Prozessvariablen.

### Referenzbeispiel im Repository
* **Prozessmodell:** `bpmn/RestAufrufBeispiel.bpmn` (Prozess-ID: `RestAufrufBeispiel`)
* **Externe Skriptdatei:** `scripts/restBeispielGitHub.js`
* **Externe Test-API:** Öffentlich zugängliche GitHub REST-API (`https://api.github.com/users/<repoOwner>`)

### Vorgehen für lokalen Start, Deployment und Test
1. **Camunda Platform Run starten:**
   * Lokale Engine im Camunda-Run-Ordner über `start.bat` (Windows) bzw. `./start.sh` (macOS/Linux) starten (`http://localhost:8080/camunda/`).
2. **Prozessmodell und externe `.js`-Datei gemeinsam deployen:**
   * `bpmn/RestAufrufBeispiel.bpmn` im **Camunda Modeler** öffnen und unten links auf das Raketen-Symbol (**Deploy**) klicken.
   * Im Deployment-Dialog den Bereich **Include additional files** aufklappen, über **Add file** die zugehörige Datei `scripts/restBeispielGitHub.js` auswählen und auf **Deploy** klicken.
3. **Instanz in der Tasklist starten:**
   * Im Browser `http://localhost:8080/camunda/app/tasklist/` öffnen (`demo` / `demo`) und über **Start process** den Prozess **„AP-29 REST-Aufruf Beispiel“** mit einem GitHub-Benutzernamen (z. B. `camunda`) starten.
4. **Prozessvariablen kontrollieren:**
   * Der Script Task ruft `https://api.github.com/users/<repoOwner>` per `GET` auf und schreibt die Werte in die Prozessvariablen `restStatusCode` (`200`), `githubName` und `publicReposCount`.
   * Diese Werte sind direkt im anschließenden User Task **„REST-Antwort prüfen“** sowie im **Camunda Cockpit** (`http://localhost:8080/camunda/app/cockpit/`) unter *Process Variables* sichtbar.

### openrouteservice in `AnfrageBearbeiten` (S1, AP-38)

* **Skript:** `openrouteserviceFahrzeit.js` sucht die Koordinaten zum `einsatzort` (Geocoding) und berechnet die Fahrt mit dem Auto vom Standort der Greifwerk GmbH in Berlin-Oberschöneweide dorthin (Directions)
* **Ergebnis:** `fahrzeitMinuten` und `entfernungKm`, auf ganze Zahlen gerundet, und `fahrzeitStatus`. Fahrzeit und Entfernung stehen in der Maske „Machbarkeit prüfen“, die Fahrzeit auch in „Angebot erstellen“, der Status nur im Cockpit
* **API-Schlüssel:** steht nicht im Repository, sondern in der Umgebungsvariable `ORS_API_KEY`. Kostenlos nach Anmeldung auf `https://account.heigit.org`. Sie muss gesetzt sein, bevor Camunda Run startet
  * macOS/Linux: `export ORS_API_KEY=...` und danach im selben Terminal `./start.sh`
  * Windows: `set ORS_API_KEY=...` und danach in derselben Eingabeaufforderung `start.bat`
* **Adresse des Dienstes:** `https://api.heigit.org`. Die frühere Adresse `api.openrouteservice.org` ist seit November 2026 abgeschaltet
* **Ohne Schlüssel, ohne Netz oder bei unbekannter Adresse** läuft der Prozess trotzdem bis zum Ende. Fahrzeit und Entfernung bleiben leer, in `fahrzeitStatus` steht der Grund, zum Beispiel `Fahrzeit nicht berechnet (ORS_API_KEY ist nicht gesetzt)`
* **Deployment:** unter **Include additional files** die fünf Dateien `Anfrage_*.form` und `openrouteserviceFahrzeit.js` mitgeben. Fehlt das Skript, lässt sich der Prozess nicht starten

### Slack in `StoerungBearbeiten` (S3, AP-43)

* **Skripte:** `slackBereitschaftAlarmieren.js` postet die Störung in den Kanal `#bereitschaft` (`chat.postMessage`) und holt den Link zur Nachricht (`chat.getPermalink`). `slackLoesungMelden.js` antwortet im selben Thread mit der Maßnahme
* **Ergebnis:** `slackKanal`, `slackTs`, `slackLink` und `slackStatus`. Link und Status stehen in der Maske „Störung aus der Ferne analysieren“, der Status der Antwort in „Einsatzbericht prüfen“
* **Bot-Token:** steht nicht im Repository, sondern in der Umgebungsvariable `SLACK_BOT_TOKEN`. Sie muss gesetzt sein, bevor Camunda Run startet
  * macOS/Linux: `export SLACK_BOT_TOKEN=xoxb-...` und danach im selben Terminal `./start.sh`
  * Windows: `set SLACK_BOT_TOKEN=xoxb-...` und danach in derselben Eingabeaufforderung `start.bat`
* **Ohne Token oder ohne Netz** läuft der Prozess trotzdem bis zum Ende. In `slackStatus` steht dann der Grund, zum Beispiel `Alarm nicht gesendet (SLACK_BOT_TOKEN ist nicht gesetzt)`
* **Deployment:** unter **Include additional files** die sechs Dateien `Stoerung_*.form` und beide `slack*.js` mitgeben. Fehlen die Skripte, lässt sich der Prozess nicht starten
* **Java:** 17 wie in Abschnitt 1, mit 21 ist der Prozess getestet. Mit Java 25 startet in Camunda 7.23 kein Prozess mit JavaScript
* **Nachweis:** Am 19.12.2026 um 11:23 Uhr hat `StoerungBearbeiten` einen echten Alarm in den Kanal gepostet und nach der Behebung im selben Thread geantwortet

![Alarm und Antwort im Slack-Thread](docs/StoerungBearbeiten_BereitschaftAlarmieren_Slack.png)

### GitHub in `ZelleEinrichten` (S2, AP-41)

* **Skripte:** `githubIssueAnlegen.js` legt nach „Projekt planen“ ein Issue für das Roboterprogramm an (`POST /repos/{owner}/{repo}/issues`). `githubIssueSchliessen.js` schreibt am Ende des Subprozesses `InbetriebnahmeBeimKunden` die Inbetriebnahmedaten als Kommentar in das Issue und schließt es (`PATCH`)
* **Ergebnis:** `githubIssueNummer`, `githubIssueUrl` und `githubIssueStatus`. Link und Status stehen in den Masken der Anwendungstechnik, `githubIssueStatus` geht nach dem Subprozess zurück an `ZelleEinrichten`
* **Token:** steht nicht im Repository, sondern in der Umgebungsvariable `GITHUB_TOKEN` (Personal Access Token vom Typ **classic** mit dem Recht `public_repo`). Ein fine-grained Token geht nur mit dem Konto, dem das Repository gehört, nicht für die übrigen Teammitglieder. `GITHUB_REPO` (`owner/name`) ist optional, ohne Angabe gilt dieses Repository. Beide müssen gesetzt sein, bevor Camunda Run startet, wie bei Slack
* **Ohne Token oder ohne Netz** läuft der Prozess trotzdem bis zum Ende. In `githubIssueStatus` steht dann der Grund, zum Beispiel `nicht angelegt: Umgebungsvariable GITHUB_TOKEN fehlt`
* **HTTP:** beide Skripte nutzen `java.net.http.HttpClient`, weil `java.net.URL` kein `PATCH` kann
* **Deployment:** `ZelleEinrichten.bpmn` und unter **Include additional files** `InbetriebnahmeBeimKunden.bpmn`, die 14 Dateien `Zelle_*.form` und beide `github*.js` mitgeben, zusammen 18 Ressourcen
* **Test:** Am 22.12.2026 lief `ZelleEinrichten` mit dem Subprozess auf Camunda Run 7.23.0 und Java 17 ohne Token bis zum Ende. Testfälle und Bilder stehen in [docs/Wertschoepfung_Umsetzung_und_Test.md](docs/Wertschoepfung_Umsetzung_und_Test.md)
* **Nachweis:** Am 27.12.2026 hat `ZelleEinrichten` in diesem Repository das echte [Issue #1](https://github.com/heldine2007/mas-wise26-team14-greifwerk/issues/1) angelegt, nach „Bediener schulen“ mit den Inbetriebnahmedaten kommentiert und geschlossen

![Vom Workflow angelegtes, kommentiertes und geschlossenes Issue](docs/ZelleEinrichten_GithubIssueAnlegen_Issue.png)

---


## 8. E-Mail-Tasks (Vorgehen aus AP-44)

Alle E-Mail-Tasks laufen als **External Task** mit dem Topic `sendEmail`. Der **E-Mail-Worker aus dem Camunda-Tutorial** des Kurses (`emailWorker.js`, Node.js) holt sie ab und verschickt **echte Mails**, einen Testmodus gibt es nicht. Der Worker liegt nicht im Repository, er kommt aus Moodle (`Camunda-WF-Tutorial_emailWorker.zip`).

### Aufbau eines E-Mail-Tasks
* **Send Task** mit **Implementation: External** und **Topic: `sendEmail`**
* Drei Variablen vom Typ String, gesetzt im Execution Listener (Event `start`, JavaScript) oder als Input-Parameter
  * `to` für den Empfänger
  * `subject` für den Betreff
  * `mailText` für den Text, Zeilenumbruch im Skript mit `\n`
* Absender ist immer `noreply@htw-berlin.de`. Anhänge und HTML kann der Worker nicht
* Datumsfelder aus den `.form`-Formularen sind Text im Format `JJJJ-MM-TT`. Für `TT.MM.JJJJ` im Listener umstellen und das Feld im Formular als Pflichtfeld anlegen

  ```javascript
  var d = String(execution.getVariable("gueltigBis"));
  var gueltigBis = d.substring(8, 10) + "." + d.substring(5, 7) + "." + d.substring(0, 4);
  ```
* Im Input-Parameter geht dasselbe direkt im Text mit `${eintrittsDatum.substring(8,10)}.${eintrittsDatum.substring(5,7)}.${eintrittsDatum.substring(0,4)}`

### Übersicht der E-Mail-Tasks
| Prozess | E-Mail-Task | Empfänger (`to`) | Betreff (`subject`) | Variablen im Text (`mailText`) |
| :--- | :--- | :--- | :--- | :--- |
| `AnfrageBearbeiten` | Angebot an den Kunden senden | `kundenEmail` | Angebot `angebotsNummer` der Greifwerk GmbH | `angebotsNummer`, `vertragsart`, `mietdauer`, `angebotsPreis`, `gueltigBis` |
| `AnfrageBearbeiten` | Absage an den Kunden senden | `kundenEmail` | Ihre Anfrage bei der Greifwerk GmbH | `pruefErgebnis` |
| `ZelleEinrichten` | Übergabeprotokoll an den Kunden senden | `kundenEmail` | Übergabeprotokoll Roboterzelle `seriennummer` | `seriennummer`, `auftragsNummer`, `abnahmeAm`, `eingespielteVersion`, `taktzeitIst`, `taktzeitSoll`, `geschulteBediener` |
| `StoerungBearbeiten` | Lösung an den Kunden senden | `kundenEmail` | Störung an Roboterzelle `seriennummer` behoben | `seriennummer`, `massnahme`, `durchVertragGedeckt` |
| `PersonalGewinnen` | Zusage an Bewerber senden | `bewerberEmail` | Zusage und Arbeitsvertrag – `stellenTitel` bei der Greifwerk GmbH | `bewerberName`, `stellenTitel`, `eintrittsDatum` |
| `PersonalGewinnen` | Absage an Bewerber senden | `bewerberEmail` | Ihre Bewerbung bei der Greifwerk GmbH als (`stellenTitel`) | `bewerberName` |

### Einmalig einrichten
1. Node.js installieren und `emailWorker.js` in einen eigenen Ordner außerhalb des Repositorys legen (Tutorial 1.5)
2. In diesem Ordner `npm init -y` und danach `npm install axios nodemailer` ausführen
3. In Camunda unter **Admin** den Nutzer `worker` anlegen und in die Gruppe `camunda-admin` aufnehmen (Tutorial 1.6). Das Passwort steht im Tutorial und gehört nicht ins Repository


### Starten und testen
1. Camunda Run starten und den Prozess im **Camunda Modeler** deployen. Unter **Include additional files** alle `.form`-Dateien des Prozesses mitgeben, so wie die `.js`-Datei in Abschnitt 7. Für `StoerungBearbeiten` sind das die sechs Dateien `Stoerung_*.form` und die zwei Skripte `slack*.js`, ohne sie lässt sich der Prozess in der Tasklist nicht starten
2. Im Cockpit alte Testinstanzen löschen, die noch an einem E-Mail-Task warten. Der Worker verschickt jeden offenen E-Mail-Task
3. Worker in einem zweiten Terminal mit `node emailWorker.js` starten und laufen lassen. Er fragt alle 5 Sekunden nach offenen E-Mail-Tasks
4. Prozess in der Tasklist starten und die Aufgaben über den Filter **All tasks** bis zum E-Mail-Task abschließen. Als Empfänger die **eigene HTW-Adresse** eintragen, den kürzesten Weg zeigt die Tabelle
5. Im Terminal erscheinen `E-Mail erfolgreich verschickt.` und `Task ... abgeschlossen.`. Danach den Eingang im Postfach prüfen
6. Worker mit `Strg+C` beenden

| Prozess | Adresse eintragen in | Kürzester Weg zur Mail |
| :--- | :--- | :--- |
| `StoerungBearbeiten` | Startformular | „Störung aus der Ferne analysieren“ ohne Ersatzteil, „Störung beheben“, „Einsatzbericht prüfen“. Mit Ersatzteil wartet der Prozess vorher auf den Bot B2 |
| `AnfrageBearbeiten` | Startformular | „Machbarkeit prüfen“, nicht machbar führt zur Absage. Machbar führt über „Angebot erstellen“ zum Angebot |
| `ZelleEinrichten` | Startformular | alle Aufgaben bis „Abnahme mit dem Kunden durchführen“, Abnahme bestanden. `InbetriebnahmeBeimKunden` vorher auch deployen |
| `PersonalGewinnen` | „Bewerbungsunterlagen prüfen“ | „Stellenausschreibung formulieren und veröffentlichen“, dann die Nachricht unten schicken. Vorauswahl nicht bestanden führt zur Absage, sonst geht es über „Bewerbungsgespräch führen“ und „Arbeitsvertrag erstellen“ zur Zusage |

Auf die Bewerbung wartet `PersonalGewinnen` mit einem Nachrichtenereignis. Solange nur eine Instanz wartet, löst dieser Aufruf es aus (Terminal, unter Windows die Eingabeaufforderung)

```bash
curl -X POST http://localhost:8080/engine-rest/message -H "Content-Type: application/json" -d "{\"messageName\":\"Message_BewerbungEingegangen\"}"
```

### Das ist zu beachten
* **Nur HTW-Adressen:** Der Worker erreicht nur Empfänger unter `@htw-berlin.de` und `@student.htw-berlin.de`, andere lehnt der Mailserver ab (`please authenticate to relay`)
* **Nur die eigene Adresse:** Eine erfundene HTW-Adresse kann jemandem gehören, die Mail kommt dann wirklich an. In der Eingabetabelle des Tasklist-Bots (B1) steht im Repository ein Platzhalter, die eigene Adresse nur lokal eintragen
* **Mail abgelehnt:** Der Prozess wartet am E-Mail-Task, im Cockpit erscheint kein Incident. Der Grund steht nur im Terminal des Workers. Im Cockpit unter *Variables* den Wert von `to` korrigieren, nach etwa einer Minute versucht es der Worker wieder
* **Mail kommt mehrfach:** Scheitert der Schritt direkt nach der Mail, bleibt der E-Mail-Task offen und der Worker verschickt dieselbe Mail jede Minute noch einmal. Worker sofort beenden, den Fehler im Modell beheben und die alte Instanz im Cockpit löschen
* **`Fehler beim fetchAndLock`:** Camunda läuft nicht oder der Nutzer `worker` fehlt. Die Zeile `Keine sendEmail-Tasks gefunden.` danach stimmt dann nicht
* **Verbindungsfehler beim Versand:** Der Worker erreicht den Mailserver über Port 25, manche Netze sperren ihn

### Nachweis
Am 17.12.2026 um 16:16 Uhr hat der Worker aus `StoerungBearbeiten` eine echte Mail an eine HTW-Adresse verschickt, sie kam in derselben Minute im Postfach an. Auf beiden Bildern stehen der Betreff mit der Seriennummer `GW-2026-1712` und die Uhrzeit, die Adresse ist geschwärzt.

**Terminal des Workers**

![Terminal des Workers mit der Meldung „E-Mail erfolgreich verschickt“](docs/StoerungBearbeiten_LoesungSenden_Terminal.png)

**Mail im Postfach**

![Mail im Postfach mit demselben Betreff](docs/StoerungBearbeiten_LoesungSenden_Postfach.png)

### Nachrichten-Events im Prozess `PersonalGewinnen` (Recruiting)

Der Prozess `PersonalGewinnen` wartet an zwei Stellen auf eingehende Nachrichten (Intermediate Message Catch Events):
1. **`Message_BewerbungEingegangen`** (nach dem User Task *Stellenausschreibung formulieren und veröffentlichen*)
2. **`Message_VertragEingegangen`** (nach dem E-Mail-Task *Zusage an Bewerber senden*)

#### Korrelation im Test (inkl. Schutz bei mehreren laufenden Instanzen)

Warten zwei Prozessinstanzen gleichzeitig auf dieselbe Nachricht, lehnt Camunda einen Aufruf ohne Angabe der Instanz-ID mit dem Fehler `ENGINE-13031` ab. Im Test sollte die Nachricht daher immer gezielt an die jeweilige Prozessinstanz gesendet werden (`POST http://localhost:8080/engine-rest/message`):

* **JSON-Payload (für `curl` oder Postman):**
  ```json
  {
    "messageName": "Message_BewerbungEingegangen",
    "processInstanceId": "<ID-der-laufenden-Prozessinstanz>"
  }
  ```

* **Direkter Aufruf in der Windows PowerShell (für den Bewerbungseingang):**
  ```powershell
  Invoke-RestMethod -Uri "http://localhost:8080/engine-rest/message" -Method Post -ContentType "application/json" -Body '{"messageName":"Message_BewerbungEingegangen","processInstanceId":"<HIER_INSTANZ_ID_EINTRAGEN>"}'
  ```

* **Direkter Aufruf in der Windows PowerShell (für den unterschriebenen Arbeitsvertrag):**
  ```powershell
  Invoke-RestMethod -Uri "http://localhost:8080/engine-rest/message" -Method Post -ContentType "application/json" -Body '{"messageName":"Message_VertragEingegangen","processInstanceId":"<HIER_INSTANZ_ID_EINTRAGEN>"}'
  ```

*(Hinweis: Die `processInstanceId` lässt sich im **Camunda Cockpit** unter dem jeweiligen Prozess direkt aus der Spalte **Instance ID** ablesen.)*
