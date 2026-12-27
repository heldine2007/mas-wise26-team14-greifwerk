# Wertschöpfung (Zelle einrichten) – Umsetzung und Test

Team 14 · Aufgabe 3 · AP-39, AP-40, AP-41 · Tobias Meyer · Stand 27.12.2026

## 1 Dateien

| Ordner | Datei | Inhalt |
| --- | --- | --- |
| `bpmn/` | `ZelleEinrichten.bpmn` | Hauptprozess, Prozess-ID `ZelleEinrichten` |
| `bpmn/` | `InbetriebnahmeBeimKunden.bpmn` | Subprozess, Prozess-ID `InbetriebnahmeBeimKunden`, aufgerufen von der Call Activity „Inbetriebnahme beim Kunden“ |
| `forms/` | `Zelle_Start.form` und 13 weitere `Zelle_<TaskName>.form` | Startformular „Auftrag“ und je ein Formular für die 8 User Tasks des Hauptprozesses und die 5 des Subprozesses (Namen nach README 3.2) |
| `scripts/` | `githubIssueAnlegen.js` | S2 Teil 1: GitHub-Issue für das Roboterprogramm anlegen (POST) |
| `scripts/` | `githubIssueSchliessen.js` | S2 Teil 2: Inbetriebnahmedaten als Kommentar schreiben und Issue schließen (POST, PATCH) |

Jedes Formular hat oben den Namen des Tasks und den Beschreibungstext („Aufgabe: …“), darunter „Angaben aus dem Prozess“ (nur Anzeige) und „Eingaben“, wie die Mockups in D.1.2 der Konzeption. Der Beschreibungstext steht zusätzlich als Dokumentation am User Task.

## 2 Konfiguration für die GitHub-Anbindung

Die Skripte lesen zwei Umgebungsvariablen. Sie stehen nicht im Repository (README 4.4).

| Variable | Pflicht | Inhalt |
| --- | --- | --- |
| `GITHUB_TOKEN` | ja | Personal Access Token vom Typ classic mit dem Recht `public_repo` (reicht für öffentliche Repositorys). Ein fine-grained Token geht nur mit dem Konto, dem das Repository gehört. Kurze Laufzeit wählen und den Token nach dem Test löschen |
| `GITHUB_REPO` | nein | Ziel-Repository `owner/name`; ohne Angabe `heldine2007/mas-wise26-team14-greifwerk` |

Die Variablen müssen gesetzt sein, **bevor** Camunda Run startet, und zwar in derselben Konsole:

```bat
:: Windows (Eingabeaufforderung im Camunda-Run-Ordner)
set GITHUB_TOKEN=ghp_...
start.bat
```

```bash
# macOS / Linux
export GITHUB_TOKEN=ghp_...
./start.sh
```

Ohne Token läuft der Prozess trotzdem durch: Das Issue wird nicht angelegt, und `githubIssueStatus` zeigt in den Masken der Anwendungstechnik „nicht angelegt: Umgebungsvariable GITHUB_TOKEN fehlt“.

## 3 Deployment

Alle Dateien müssen in **einem** Deployment liegen, sonst findet die Engine Formulare und Skripte nicht (`camunda:formRef`, `deployment://…js`).

1. `bpmn/ZelleEinrichten.bpmn` im Camunda Modeler öffnen, Raketen-Symbol (Deploy).
2. Unter **Include additional files** hinzufügen: `bpmn/InbetriebnahmeBeimKunden.bpmn`, alle 14 Dateien `forms/Zelle_*.form`, `scripts/githubIssueAnlegen.js`, `scripts/githubIssueSchliessen.js`.
3. Deploy. In Cockpit unter *Deployments* müssen 18 Ressourcen stehen.

Die Formulare sind mit `camunda:formRefBinding="latest"` eingebunden; nach einer Änderung an einem Formular reicht es also, alles erneut zu deployen.

Die User Tasks haben Kandidatengruppen (`projektleitung`, `anwendungstechnik`, `einkauf`, `buchhaltung`, `servicetechniker`). Im Test mit dem Benutzer `demo` die Tasks über den Filter **All tasks** öffnen und mit **Claim** übernehmen.

## 4 E-Mail-Task ohne Worker testen

„Übergabeprotokoll an den Kunden senden“ ist ein External Task (Topic `sendEmail`), den der E-Mail-Worker aus AP-44 abarbeitet. Solange der Worker nicht läuft, wartet der Prozess dort. Zum Weitertesten den Task von Hand abschließen (Git Bash oder macOS-Terminal):

```bash
curl -s -X POST http://localhost:8080/engine-rest/external-task/fetchAndLock \
  -H "Content-Type: application/json" \
  -d '{"workerId":"test","maxTasks":1,"topics":[{"topicName":"sendEmail","lockDuration":60000}]}'
# id aus der Antwort einsetzen; in der Antwort stehen auch to, subject und mailText zur Kontrolle
curl -s -X POST http://localhost:8080/engine-rest/external-task/<id>/complete \
  -H "Content-Type: application/json" -d '{"workerId":"test"}'
```

## 5 Testfälle

Beispielfall wie in den Mockups: Auftrag A-2026-0153, Beispiel Metallbau GmbH, Kundennummer 10482, Palettieren, Kauf mit Wartungsvertrag, Preis 58900, Zelle GW-2026-0042. Getestet am 22.12.2026 auf einem frischen Camunda Run 7.23.0 mit Java 17. Alle Formulare kamen aus dem Deployment, Start und erste Aufgabe wurden in der Tasklist im Browser ausgefüllt, die übrigen Aufgaben über die REST-API mit derselben Formularbibliothek wie in der Tasklist.

| Nr. | Fall | Eingaben, die vom Hauptfall abweichen | Erwartung | Ergebnis |
| --- | --- | --- | --- | --- |
| T1 | Hauptfall Kauf | alle Prüfungen bestanden, Lieferung vollständig | Issue wird angelegt (Link in „Zelle auslegen“), Subprozess läuft durch, Issue ist danach mit Kommentar geschlossen, E-Mail-Task erreicht, „Schlussrechnung stellen“ erscheint, Prozess endet in „Zelle übergeben“ | 22.12.: Ablauf bestanden, Ende in „Zelle übergeben“, kein Incident, E-Mail-Task erreicht. GitHub-Teil nur gegen einen lokalen Nachbau der GitHub-API geprüft (Issue angelegt, Kommentar, geschlossen). 27.12.: bestanden mit der echten GitHub-API, Issue #1 angelegt, kommentiert und geschlossen, Ende in „Zelle übergeben“, kein Incident, siehe Bild 4 |
| T2 | Miete | Vertragsart „Miete mit Service“, Preis 1490 | wie T1, aber ohne „Schlussrechnung stellen“ | 22.12.: bestanden |
| T3 | Lieferung unvollständig | in „Wareneingang prüfen“ zuerst ohne Häkchen abschließen | „Wareneingang prüfen“ erscheint erneut; erst mit Häkchen geht es weiter zum Join; der Subprozess startet erst, wenn auch „Roboterprogramm erstellen und testen“ erledigt ist | 22.12.: bestanden |
| T4 | Sicherheitsprüfung nicht bestanden | im Subprozess „Sicherheitsprüfung bestanden“ ohne Häkchen, Mängel eintragen | zurück zu „Roboterprogramm einspielen und einrichten“, dort sind die Mängel sichtbar; beim zweiten Mal bestanden geht es zum Probelauf | 22.12.: bestanden |
| T5 | Abnahme nicht bestanden | „Abnahme bestanden“ ohne Häkchen, Mängel eintragen | „Mängel beheben“ zeigt die Mängel; danach erscheint die Abnahme erneut mit der Maßnahme | 22.12.: bestanden |
| T6 | GitHub nicht erreichbar | Camunda Run ohne `GITHUB_TOKEN` starten | kein Incident; „Zelle auslegen“ zeigt „nicht angelegt: Umgebungsvariable GITHUB_TOKEN fehlt“; der Subprozess meldet „nicht geschlossen: kein Issue vorhanden“ | 22.12.: bestanden, siehe Bild 1 |
| T7 | Variablenübergabe | während und nach T1 die Variablen beider Prozesse ansehen, laufend im Cockpit (Bild 2), beendet über `GET /history/variable-instance?processInstanceId=<id>`, weil das Cockpit der Community Edition beendete Instanzen nicht zeigt | im Subprozess stehen die 17 Eingabevariablen (z. B. seriennummer, montageTermin, githubIssueStatus); im Hauptprozess stehen danach die 9 Rückgabevariablen (montiertAm, eingespielteVersion, sicherheitsPruefungAm, taktzeitIst, teileImProbelauf, ausschussTeile, geschulteBediener, schulungAm, githubIssueStatus) | 22.12.: bestanden, 17 Eingabe- und 9 Rückgabevariablen vollständig |
| T8 | Formulargrenzen | Startformular: Kundennummer 100000, Beschreibung leer; „Zelle auslegen“: Soll-Taktzeit 121 | Formular lässt sich nicht absenden; mit 99999 und 120 geht es | 22.12.: bestanden, 14 Grenzwerte geprüft |

**Bild 1: „Zelle auslegen“ in der Tasklist, GitHub ohne Token (T6)**

![Maske Zelle auslegen in der Tasklist](ZelleEinrichten_ZelleAuslegen_Tasklist.png)

**Bild 2: Subprozess mit den übergebenen Variablen im Cockpit (T7)**

![Laufender Subprozess Inbetriebnahme beim Kunden im Cockpit](InbetriebnahmeBeimKunden_ProbelaufDurchfuehren_Cockpit.png)

**Bild 3: Hauptprozess wartet am E-Mail-Task**

![Hauptprozess Zelle einrichten im Cockpit](ZelleEinrichten_UebergabeprotokollSenden_Cockpit.png)

**Bild 4: Vom Workflow angelegtes und geschlossenes Issue auf GitHub (T1, 27.12.)**

![Issue 1 mit Auftragsdaten, Kommentar mit Inbetriebnahmedaten und Status geschlossen](ZelleEinrichten_GithubIssueAnlegen_Issue.png)

## 6 Änderungen gegenüber der Konzeption (Aufgabe 2)

| Änderung | Grund |
| --- | --- |
| Formulare als Camunda-Formulare (`.form`) statt eingebetteter Formularfelder | Regel README 3.2; Beschreibungstext und Aufbau der Mockups im Formular |
| Grenzen in den Formularen ohne „max + 1“ (z. B. Kundennummer bis 99999) | Camunda-Formulare prüfen Höchstwerte einschließlich; die Werte entsprechen jetzt Tabelle 3 |
| Neues Gateway „Lieferung vollständig?“ nach „Wareneingang prüfen“ mit Rücksprung | Punkt 3 von Hermann an AP-18: das Häkchen wirkte nicht auf den Ablauf |
| Feld „Positionen an der Zelle eingeteacht“ entfällt (Maske „Roboterprogramm einspielen und einrichten“) | ebenfalls Punkt 3 an AP-18; das Einteachen steht im Beschreibungstext, das Ergebnis prüft die Sicherheitsprüfung |
| Neue Variable `githubIssueStatus`, auch als Rückgabe der Call Activity | Fehler des Dienstes kontrolliert anzeigen statt Incident (DoD AP-41) |
| Datumsfelder speichern Text im Format JJJJ-MM-TT | Verhalten der Camunda-Formulare; im Glossar 7.2 vermerkt |
| HTTP mit `java.net.http.HttpClient` statt `java.net.URL` | Schließen des Issues braucht PATCH; README 7 nennt bisher nur `java.net.URL` |
| Datum im Übergabeprotokoll als TT.MM.JJJJ (22.12.) | Regel aus README, Abschnitt 8 |
| `githubIssueStatus` geht jetzt auch in den Subprozess (22.12.) | Test vom 22.12.: Der Status war in „Roboterprogramm einspielen und einrichten“ leer |
| Link zum Issue ist ausgeblendet, solange es kein Issue gibt (22.12.) | wie beim Slack-Link im Service |

## 7 Stand der Prüfung

Bestanden am 22.12.2026: Deployment mit 18 Ressourcen, T1 bis T8 (T1 ohne echten GitHub-Aufruf), jede Kante beider Modelle mindestens einmal durchlaufen, bpmnlint (recommended) ohne Befund. Die beiden Skripte liefen in Camunda auch gegen einen lokalen Nachbau der GitHub-API: Issue-Nummer und Link stehen in den Variablen, HTTP 401 und eine fehlende Verbindung brechen den Prozess nicht ab.

Bestanden am 27.12.2026: T1 mit der echten GitHub-API auf Camunda Run 7.23.0 mit Java 17 unter Windows, 18:29 bis 18:37 Uhr, alle Aufgaben in der Tasklist im Browser. Das Skript hat [Issue #1](https://github.com/heldine2007/mas-wise26-team14-greifwerk/issues/1) angelegt, der Status in „Zelle auslegen“ war „angelegt: Issue #1 in heldine2007/mas-wise26-team14-greifwerk“, nach dem Subprozess „geschlossen: Issue #1 mit Inbetriebnahmedaten“. Den E-Mail-Task haben wir dabei von Hand abgeschlossen (Abschnitt 4).

Offen: eine echte Mail aus diesem Prozess über den E-Mail-Worker.
