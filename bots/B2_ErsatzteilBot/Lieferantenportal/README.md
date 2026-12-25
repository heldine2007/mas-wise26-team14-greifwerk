# Lieferantenportal

Kleine Website, die das Ersatzteilportal eines Lieferanten nachbildet. Im Prozess „Störung bearbeiten“ bestellt hier der Ersatzteil-Bot (UiPath-Projekt `B2_ErsatzteilBot`) das Teil aus dem Task „Ersatzteil im Lieferantenportal bestellen“. Festgelegt mit OP-03 am 02.12.2026, beschrieben in der Konzeption unter D.3, Zeile B2.

## Öffnen

`index.html` per Doppelklick in Chrome oder Edge öffnen. Die Seite braucht keinen Server, keine Anmeldung und kein Internet und verschickt keine Daten. Der Fenstertitel ist „Lieferantenportal“.

## Ablauf

1. Teilenummer und Menge eintragen
2. „Bestellung absenden“ klicken oder Enter drücken
3. Nach etwa einer halben Sekunde erscheint „Bestellung eingegangen“ mit Bestellnummer und Liefertermin
4. „Neue Bestellung“ leert das Formular für die nächste Bestellung

## Elemente für den Bot

Jedes Element hat eine feste `id`, die Selektoren in UiPath sollten sie nutzen.

| Element | id | Hinweis |
| --- | --- | --- |
| Teilenummer | `teilenummer` | Text, höchstens 30 Zeichen wie im Modell |
| Menge | `menge` | ganze Zahl von 1 bis 20 wie im Modell; steht am Anfang auf 1, deshalb vor dem Tippen leeren |
| Bestellung absenden | `bestellen` | Button |
| Bestellnummer | `bestellnummer` | Text wie `LP-845673` |
| Liefertermin | `liefertermin` | Text im Format TT.MM.JJJJ, im Attribut `data-datum` zusätzlich als JJJJ-MM-TT |
| Fehlermeldung | `fehler` | nur sichtbar, wenn eine Eingabe nicht passt |
| Neue Bestellung | `neue-bestellung` | Button, erscheint mit der Bestätigung |

## Regeln der Seite

- Der Liefertermin ist heute plus die Lieferzeit des Artikels in Werktagen. Samstag und Sonntag zählen nicht, Feiertage schon
- Teilenummern aus dem Katalog zeigen Bezeichnung und Lieferzeit, alle anderen gelten als Sonderbeschaffung mit 10 Werktagen. Die Bestellung klappt also mit jeder Teilenummer
- Groß- und Kleinschreibung der Teilenummer ist egal, die Bestätigung zeigt sie groß
- Die letzten 20 Bestellungen stehen unter „Letzte Bestellungen“. Im localStorage des Browsers bleiben sie auch nach dem Neuladen, „Verlauf löschen“ leert die Liste

## Katalog

| Teilenummer | Bezeichnung | Lieferzeit in Werktagen |
| --- | --- | --- |
| GB-40 | Greiferbacken-Satz 40 mm | 2 |
| GB-60 | Greiferbacken-Satz 60 mm | 2 |
| VS-25 | Vakuumsauger 25 mm mit Halter | 1 |
| VE-10 | Vakuumerzeuger kompakt | 3 |
| GM-03 | Gelenkmotor mit Getriebe, Achse 1 bis 3 | 7 |
| GM-06 | Gelenkmotor mit Getriebe, Achse 4 bis 6 | 7 |
| NH-01 | Not-Halt-Taster mit Gehäuse | 1 |
| LS-300 | Sicherheitslaserscanner | 5 |
| KS-5 | Kabelsatz Roboterarm, 5 m | 3 |
| NT-24 | Netzteil 24 V für die Steuerung | 2 |
| TP-01 | Bedienhandgerät mit Kabel | 10 |

`GB-40` mit Menge 2 ist das Beispiel aus den Mockups und passt auch für Test und Video.

## Einbindung in Camunda

Der Task „Ersatzteil im Lieferantenportal bestellen“ ist ein External Task mit dem Topic `ersatzteilBestellen`. Der Bot holt ihn über die REST-API von Camunda Run ab, bestellt im Portal und schließt ihn mit dem Ergebnis ab.

1. Task abholen

   ```http
   POST http://localhost:8080/engine-rest/external-task/fetchAndLock
   {
     "workerId": "B2_ErsatzteilBot",
     "maxTasks": 1,
     "topics": [
       { "topicName": "ersatzteilBestellen", "lockDuration": 300000, "variables": ["teilenummer", "menge"] }
     ]
   }
   ```

2. Portal öffnen, `teilenummer` und `menge` eintragen, absenden, Bestellnummer und Liefertermin auslesen

3. Task abschließen, die `id` steht in der Antwort von Schritt 1

   ```http
   POST http://localhost:8080/engine-rest/external-task/{id}/complete
   {
     "workerId": "B2_ErsatzteilBot",
     "variables": {
       "bestellNummer": { "value": "LP-845673", "type": "String" },
       "liefertermin": { "value": "2026-12-16", "type": "String" }
     }
   }
   ```

Den Liefertermin als Text im Format JJJJ-MM-TT übergeben, also genau den Wert aus dem Attribut `data-datum`. In diesem Format speichern alle Datumsfelder der Formulare (`forms/Stoerung_*.form`), und so zeigt ihn die Maske „Wareneingang bestätigen“ an. Liefert `fetchAndLock` eine leere Liste, wartet gerade keine Bestellung.

## Ablage

Im Git-Repository unter `bots/B2_ErsatzteilBot/Lieferantenportal/`, also direkt im UiPath-Projekt des Bots, im Team-Drive im selben Ordner unter `Aufgabe_3_Implementierung_und_Test/`.
