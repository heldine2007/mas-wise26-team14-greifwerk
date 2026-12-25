# Ersatzteil-Bot B2

UiPath-Bot für den Prozess „Störung bearbeiten“ (`StoerungBearbeiten`) der Greifwerk GmbH. Er übernimmt den Task „Ersatzteil im Lieferantenportal bestellen“: Er holt den Auftrag bei Camunda ab, bestellt das Teil auf der Website des Lieferanten und gibt Bestellnummer und Liefertermin an den Prozess zurück.

Der Bot arbeitet alle wartenden Bestellungen nacheinander ab und beendet sich dann.

## Voraussetzungen

| Was | Version oder Einstellung |
| --- | --- |
| UiPath Studio | gebaut mit 26.0.194, Projekt plattformübergreifend (Cross-platform), Sprache VB |
| Google Chrome | mit der UiPath-Erweiterung |
| Zugriff auf Datei-URLs | in `chrome://extensions` bei der UiPath-Erweiterung unter **Details** einschalten, sonst sieht der Bot das Portal nicht |
| Camunda Run | 7.23.0 unter `http://localhost:8080`, mit Java 17 oder 21. Mit Java 25 startet der Prozess nicht, weil JavaScript fehlt |
| Prozessmodell | `StoerungBearbeiten.bpmn` zusammen mit den sechs Formularen und zwei Slack-Skripten deployt |

Die UiPath-Pakete stehen in `project.json`, Studio lädt sie beim Öffnen.

| Paket | Version |
| --- | --- |
| `UiPath.System.Activities` | 26.2.6 |
| `UiPath.UIAutomation.Activities` | 26.10.12 |
| `UiPath.WebAPI.Activities` | 2.5.3 |

## Starten

**In Studio**

1. Camunda Run starten
2. In Studio `project.json` aus diesem Ordner öffnen
3. `Main.xaml` öffnen und auf **Ausführen** klicken

**Im UiPath Assistant**

1. Projekt in Studio über **Veröffentlichen** bereitstellen
2. Im Assistant `B2_ErsatzteilBot` starten

Während der Bot läuft, öffnet und schließt er für jede Bestellung ein eigenes Chrome-Fenster.

## Aufbau

| Datei oder Ordner | Inhalt |
| --- | --- |
| `Main.xaml` | holt die Aufträge bei Camunda ab und meldet Ergebnis oder Fehler zurück |
| `PortalBestellen.xaml` | macht eine Bestellung auf der Website |
| `Lieferantenportal/` | die Website des Lieferanten, eigenes README mit allen ids |
| `Testdaten/` | fünf JSON-Dateien für die Tests |
| `.objects/`, `.screenshots/` | Object Repository mit den Selektoren und den Bildern dazu |

## Argumente

`Main.xaml`, alle mit Standardwert:

| Argument | Standardwert | Bedeutung |
| --- | --- | --- |
| `in_EngineUrl` | `http://localhost:8080/engine-rest` | REST-API von Camunda |
| `in_WorkerId` | `B2_ErsatzteilBot` | Name, unter dem der Bot Aufträge sperrt |
| `in_Topic` | `ersatzteilBestellen` | Topic des External Tasks |

`PortalBestellen.xaml`:

| Argument | Typ | Bedeutung |
| --- | --- | --- |
| `in_Teilenummer` | Text | Teilenummer, zum Beispiel `GB-40` |
| `in_Menge` | ganze Zahl | Menge von 1 bis 20 |
| `out_BestellNummer` | Text | Bestellnummer aus dem Portal, zum Beispiel `LP-845673` |
| `out_Liefertermin` | Text | Liefertermin im Format JJJJ-MM-TT |

## Eingabe und Rückgabe

Die Eingabedaten kommen aus Camunda, nicht aus einer Datei. Der Bot liest die Prozessvariablen `teilenummer` und `menge`, die der Servicetechniker im Formular „Störung aus der Ferne analysieren“ eingetragen hat.

| Richtung | Variable | Typ | Beispiel |
| --- | --- | --- | --- |
| Eingabe | `teilenummer` | String | `GB-40` |
| Eingabe | `menge` | Integer | `2` |
| Rückgabe | `bestellNummer` | String | `LP-845673` |
| Rückgabe | `liefertermin` | String | `2026-12-30` |

Danach steht der Prozess bei „Wareneingang bestätigen“.

## Ablauf

1. Auftrag bei Camunda abholen (`fetchAndLock`), er ist dann fünf Minuten für den Bot gesperrt
2. Wartet nichts, Meldung ins Log und Ende
3. Teilenummer und Menge lesen
4. Portal in Chrome öffnen, Teilenummer und Menge eintragen, Bestellung absenden
5. Höchstens 10 Sekunden auf die Bestellnummer warten, dann Bestellnummer, Liefertermin und Menge auslesen
6. Bestellte Menge mit der gewünschten vergleichen, Liefertermin umrechnen
7. Ergebnis an Camunda melden (`complete`)
8. Zurück zu Schritt 1

## Wenn etwas schiefgeht

| Fall | Was der Bot macht |
| --- | --- |
| Portal lehnt die Bestellung ab oder ist nicht da | meldet den Auftrag an Camunda als fehlgeschlagen (`failure`). Im Cockpit entsteht ein Incident mit dem Grund, der nächste Auftrag ist dran |
| Bestellung ist ausgelöst, danach tritt ein Fehler auf | wie oben, die Bestellnummer steht im Incident |
| Camunda ist nicht erreichbar | schreibt eine Fehlermeldung ins Log und beendet sich |

**Vor dem erneuten Freigeben den Incident lesen.** Steht dort „Bestellung LP-… ist ausgelöst“, ist das Teil schon bestellt. Der Bot würde es sonst ein zweites Mal bestellen.

Ist der Grund behoben und noch nichts bestellt, gibt diese Anfrage den Auftrag wieder frei:

```http
PUT http://localhost:8080/engine-rest/external-task/{id}/retries
{ "retries": 1 }
```

## Testdaten

| Datei | Zweck |
| --- | --- |
| `1_Stoerung_starten.json` | Störung anlegen |
| `2_Analyse_mit_Ersatzteil.json` | Analyse mit `GB-40`, Menge 2 abschließen, danach wartet eine Bestellung |
| `3_fetchAndLock.json` | Auftrag abholen, zum Vergleich mit der Anfrage des Bots |
| `4_complete.json` | Auftrag abschließen, nur zum Testen ohne Bot |
| `5_failure.json` | Auftrag als fehlgeschlagen melden, nur zum Testen ohne Bot |

Eine Bestellung auslösen, in PowerShell im Ordner `Testdaten`:

```powershell
$B = "http://localhost:8080/engine-rest"
$p = curl.exe -s -H "Content-Type: application/json" -d "@1_Stoerung_starten.json" "$B/process-definition/key/StoerungBearbeiten/submit-form" | ConvertFrom-Json
$t = curl.exe -s "$B/task?processInstanceId=$($p.id)" | ConvertFrom-Json
curl.exe -s -w "%{http_code}" -H "Content-Type: application/json" -d "@2_Analyse_mit_Ersatzteil.json" "$B/task/$(@($t)[0].id)/submit-form"
```

Am Ende steht `204`. Jetzt den Bot starten. Das Ergebnis zeigt das Cockpit oder diese Abfrage:

```powershell
curl.exe -s "$B/process-instance/$($p.id)/variables"
```
