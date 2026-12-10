<img width="1917" height="861" alt="image" src="https://github.com/user-attachments/assets/5d3d1326-cc27-4fba-93e5-924572f98345" /># MAS Workflow-Projekt (WiSe 2026/27) – Team 14: Greifwerk GmbH

Dieses gemeinsame Git-Repository dient der Zusammenarbeit, Sicherung gemeinsamer Projektstände und technischen Integration aller Artefakte (BPMN-Prozessmodelle, Camunda-Formulare, JavaScript-Skripte und UiPath-RPA-Bots) für das Workflow-Projekt der **Greifwerk GmbH** (Nachrüstung kollaborativer Roboterzellen zum Kauf oder zur Miete).

---

## 1. Lokales Setup & Technische Umgebung

Da kein zentraler Hochschul-Deployment-Server zur Verfügung steht, entwickelt und testet jedes Teammitglied lokal auf dem eigenen Rechner mit **Camunda Platform Run**. Um ein einheitliches technisches Grundverständnis sicherzustellen und Kompatibilitätsprobleme zu vermeiden, nutzt das gesamte Team verbindlich folgende Versionen:

* **Workflow-Engine:** Camunda Platform Run **7.23.0**
* **Java-Version:** Java **17** (LTS, z. B. Eclipse Temurin / OpenJDK 17)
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
