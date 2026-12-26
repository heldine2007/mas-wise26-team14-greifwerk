# Service (Störung bearbeiten) – Umsetzung und Test

Team 14 · Aufgabe 3 · AP-42, AP-43, AP-44, AP-56, AP-60 · Phi Le · Stand 26.12.2026

## 1 Dateien

| Ordner | Datei | Inhalt |
| --- | --- | --- |
| `bpmn/` | `StoerungBearbeiten.bpmn` | Prozess mit der ID `StoerungBearbeiten` |
| `forms/` | `Stoerung_Start.form` und 5 weitere `Stoerung_<TaskName>.form` | Startformular „Störungsmeldung“ und je ein Formular für die 5 User Tasks |
| `scripts/` | `slackBereitschaftAlarmieren.js` | Störung in den Slack-Kanal der Bereitschaft posten |
| `scripts/` | `slackLoesungMelden.js` | Lösung im selben Slack-Thread melden |
| `bots/` | `B2_ErsatzteilBot/` | UiPath-Projekt des Ersatzteil-Bots mit eigenem README, Lieferantenportal und Testdaten |

## 2 Deployment

Alle neun Dateien gehören in **ein** Deployment.

1. `bpmn/StoerungBearbeiten.bpmn` im Camunda Modeler öffnen und auf das Raketen-Symbol (Deploy) klicken
2. Unter **Include additional files** die sechs Dateien `forms/Stoerung_*.form` und die zwei Skripte `scripts/slack*.js` hinzufügen
3. Auf **Deploy** klicken, im Cockpit stehen unter *Deployments* danach 9 Ressourcen

Danach in der Tasklist mit `demo` anmelden, über **Start process** „Störung bearbeiten“ starten, die Aufgaben über den Filter **All tasks** öffnen und mit **Claim** übernehmen.

| Aufgabe | Gruppe |
| --- | --- |
| Störung aus der Ferne analysieren | `servicetechniker` |
| Wareneingang bestätigen | `einkauf` |
| Störung beheben | `servicetechniker` |
| Einsatzbericht prüfen | `serviceleitung` |
| Einsatz abrechnen | `buchhaltung` |

## 3 Ohne Slack, Bot und Mail-Worker testen

**Slack** braucht keinen Ersatz. Ohne `SLACK_BOT_TOKEN` läuft der Prozess weiter, und in der Maske steht der Grund (README, Abschnitt 7).

**Bot und Mail** sind External Tasks. Läuft der Bot oder der Worker nicht, wartet der Prozess dort. Zum Weitertesten den Task von Hand abschließen (Git Bash oder macOS-Terminal).

Ersatzteilbestellung statt des Bots B2, die `id` aus der ersten Antwort im zweiten Befehl einsetzen

```bash
curl -s -X POST http://localhost:8080/engine-rest/external-task/fetchAndLock \
  -H "Content-Type: application/json" \
  -d '{"workerId":"test","maxTasks":1,"topics":[{"topicName":"ersatzteilBestellen","lockDuration":60000}]}'
```

```bash
curl -s -X POST http://localhost:8080/engine-rest/external-task/<id>/complete \
  -H "Content-Type: application/json" \
  -d '{"workerId":"test","variables":{"bestellNummer":{"value":"LP-845673","type":"String"},"liefertermin":{"value":"2027-01-06","type":"String"}}}'
```

E-Mail an den Kunden statt des Workers, in der ersten Antwort stehen `to`, `subject` und `mailText` zur Kontrolle

```bash
curl -s -X POST http://localhost:8080/engine-rest/external-task/fetchAndLock \
  -H "Content-Type: application/json" \
  -d '{"workerId":"test","maxTasks":1,"topics":[{"topicName":"sendEmail","lockDuration":60000}]}'
```

```bash
curl -s -X POST http://localhost:8080/engine-rest/external-task/<id>/complete \
  -H "Content-Type: application/json" -d '{"workerId":"test"}'
```

Den kürzesten Weg ohne Bot gibt es, wenn „Ersatzteil nötig“ in der Ferndiagnose leer bleibt.

## 4 Testfälle

Beispielfall Beispiel Metallbau GmbH, Kundennummer 10427, Zelle GW-2026-0042, Zelle steht. T1 bis T6 liefen am 24.12.2026 auf einem frischen Camunda Run 7.23.0 mit Java 21 und dem Stand `f4c82f0` des Repositorys. Die Aufgaben wurden über die REST-API abgeschlossen, Bot und Mail-Worker von Hand ersetzt wie in Abschnitt 3.

| Nr. | Fall | Eingaben | Erwartung | Ergebnis |
| --- | --- | --- | --- | --- |
| T1 | ohne Ersatzteil, gedeckt | Miete mit Service, Programmfehler, Fernwartung | Mail nennt „durch Ihren Vertrag gedeckt“, keine Rechnung, Ende in „Einsatz abgeschlossen“ | 24.12.: bestanden |
| T2 | ohne Ersatzteil, nicht gedeckt | Bedienfehler, Einsatz vor Ort | Mail kündigt die Rechnung an, danach erscheint „Einsatz abrechnen“ | 24.12.: bestanden |
| T3 | mit Ersatzteil, gedeckt | Verschleiß, Teil GB-40, Menge 2 | Bot-Task bekommt Teilenummer und Menge, „Wareneingang bestätigen“ zeigt Bestellnummer und Liefertermin | 24.12.: bestanden, Bot von Hand ersetzt |
| T4 | mit Ersatzteil, nicht gedeckt | Äußere Einwirkung, Teil GB-40, Menge 2 | wie T3, dazu „Einsatz abrechnen“ mit Teilenummer und Menge | 24.12.: bestanden, Bot von Hand ersetzt |
| T5 | Bot meldet einen Fehler | wie T3, Bestellung schlägt fehl | Incident mit dem Grund im Cockpit, nach dem Erhöhen der Retries läuft der Prozess weiter | 24.12.: bestanden, Bot von Hand ersetzt |
| T6 | Slack ohne Token | Camunda Run ohne `SLACK_BOT_TOKEN` | kein Incident, die Masken zeigen den Grund in „Alarmmeldung in Slack“ und „Meldung in Slack“ | 24.12.: bestanden |
| T7 | Formulargrenzen | Kundennummer 100000, Firma mit einem Zeichen, Adresse ohne @, Menge 21, Arbeitszeit 1441 | Formular lässt sich nicht absenden, mit 99999 geht es | 12.12.: bestanden, Startformular am 24.12. in der Tasklist noch einmal geprüft |
| T8 | Slack mit Token | Störung melden und beheben | Alarm im Kanal, Antwort im selben Thread | 19.12.: bestanden, Nachweis im README, Abschnitt 7 |
| T9 | echte E-Mail | eigene HTW-Adresse als Empfänger, Mail-Worker läuft | Mail kommt im Postfach an | 17.12.: bestanden, Nachweis im README, Abschnitt 8 |
| T10 | Ende zu Ende mit dem Bot B2 | wie T3, Bot bestellt im Lieferantenportal | Bestellnummer und Liefertermin kommen vom Bot, Prozess endet ohne Eingriff von Hand am Bot-Task | 25.12.: bestanden, in einem Durchgang vom Startformular bis „Einsatz abgeschlossen“ (LP-488823, Liefertermin 2026-12-29, kein Incident). Alle Aufgaben liefen über die Tasklist, nur der Mail-Task wurde von Hand abgeschlossen |
| T11 | zwei Bestellungen warten | GB-40 mit Menge 2, `gb-40` mit Menge 12 | der Bot bestellt beide nacheinander und beendet sich | 25.12.: bestanden, LP-387653 und LP-184005 |
| T12 | keine Bestellung wartet | keine | der Bot meldet das im Log und beendet sich | 25.12.: bestanden |
| T13 | Portal lehnt ab | Menge 99, über die REST-API gesetzt | Incident mit dem Text des Portals, der nächste Auftrag ist dran | 25.12.: bestanden |
| T14 | Portal fehlt | Ordner `Lieferantenportal/` umbenannt | Incident nennt die fehlende Datei, nach dem Erhöhen der Retries bestellt der Bot | 25.12.: bestanden |
| T15 | Camunda ist aus | Camunda Run beendet | klare Meldung im Log, der Bot beendet sich | 25.12.: bestanden |
| T16 | Start im UiPath Assistant | GB-40, Menge 2, Störung über die REST-API angelegt | der veröffentlichte Bot bestellt, „Wareneingang bestätigen“ ist offen | 25.12.: bestanden, LP-369757, Liefertermin 2026-12-29, kein Incident |

T10 bis T16 liefen am 25.12.2026 auf Windows mit UiPath Studio 26.0.194, Bot-Version 1.0.0 und Camunda Run 7.23.0 (Java 21). In T10 wurde der Bot in Studio gestartet, in T11 bis T15 über die Kommandozeile von UiPath und in T16 im Assistant. Bild 1 und 2 zeigen eine weitere Bestellung vom selben Tag (LP-118598).

**Bild 1: Bestellung des Bots im Lieferantenportal**

![Bestellbestätigung im Lieferantenportal](StoerungBearbeiten_ErsatzteilBestellen_Lieferantenportal.png)

**Bild 2: Bestellnummer und Liefertermin im Prozess**

![Variablen des Prozesses im Cockpit](StoerungBearbeiten_ErsatzteilBestellen_Cockpit.png)

## 5 Stand der Prüfung

Alle Testfälle T1 bis T16 sind bestanden. In T1 bis T5 wurden alle 15 Elemente des Prozesses durchlaufen, in jeder Maske waren die Anzeigefelder gefüllt, und am Ende war kein Incident offen.

Auf dem Mac ist der Bot nicht getestet.
