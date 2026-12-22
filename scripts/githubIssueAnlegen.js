/*
 * S2 – GitHub-Issue für das Roboterprogramm anlegen
 * Prozess ZelleEinrichten, Script Task "GitHub-Issue für das Roboterprogramm anlegen" (AP-41)
 *
 * REST-Aufruf:  POST https://api.github.com/repos/<GITHUB_REPO>/issues
 * Eingabe:      auftragsNummer, firmenName, aufgabenArt, beschreibung, einsatzort,
 *               montageTermin, abnahmeTermin, schutzzaunNoetig
 * Ergebnis:     githubIssueNummer (Zahl oder null), githubIssueUrl (Text, leer bei Fehler),
 *               githubIssueStatus (Text, in den Masken der Anwendungstechnik angezeigt)
 *
 * Konfiguration (README 4.4: keine Zugangsdaten im Repository):
 *   GITHUB_TOKEN  Personal Access Token mit Schreibrecht auf Issues (Pflicht)
 *   GITHUB_REPO   Ziel-Repository "owner/name" (optional, Standard: Team-Repository)
 *   Beide als Umgebungsvariablen setzen, bevor Camunda Run gestartet wird.
 *
 * Fehlerbehandlung: Ein Fehler des Dienstes (kein Token, HTTP-Fehler, Zeitüberschreitung,
 * keine Verbindung) bricht den Prozess nicht ab. Der Task endet normal, githubIssueStatus
 * beschreibt den Fehler, und die Anwendungstechnik legt das Issue bei Bedarf von Hand an.
 *
 * HTTP über java.net.http.HttpClient (Java 17), weil das spätere Schließen PATCH braucht,
 * das java.net.HttpURLConnection nicht unterstützt.
 */
var HttpClient = Java.type("java.net.http.HttpClient");
var HttpRequest = Java.type("java.net.http.HttpRequest");
var BodyPublishers = Java.type("java.net.http.HttpRequest$BodyPublishers");
var BodyHandlers = Java.type("java.net.http.HttpResponse$BodyHandlers");
var URI = Java.type("java.net.URI");
var Duration = Java.type("java.time.Duration");
var JavaSystem = Java.type("java.lang.System");

var STANDARD_REPO = "heldine2007/mas-wise26-team14-greifwerk";

var AUFGABEN_ART = {
  palettieren: "Palettieren",
  verpacken: "Verpacken",
  beladen: "Maschinen be- und entladen",
  sortieren: "Teile sortieren",
  schrauben: "Schrauben",
  sonstiges: "Sonstiges"
};

function text(name) {
  var wert = execution.getVariable(name);
  return (wert === null || wert === undefined) ? "" : String(wert);
}

function fehlerText(status) {
  if (status === 401) return "Token ungültig oder abgelaufen (HTTP 401)";
  if (status === 403) return "keine Berechtigung oder Abruflimit erreicht (HTTP 403)";
  if (status === 404) return "Repository nicht gefunden (HTTP 404)";
  if (status === 410) return "Issues im Repository abgeschaltet (HTTP 410)";
  if (status === 422) return "GitHub hat die Daten abgelehnt (HTTP 422)";
  return "unerwartete Antwort (HTTP " + status + ")";
}

function ergebnis(nummer, url, status) {
  execution.setVariable("githubIssueNummer", nummer);
  execution.setVariable("githubIssueUrl", url);
  execution.setVariable("githubIssueStatus", status);
}

var token = JavaSystem.getenv("GITHUB_TOKEN");
var repo = JavaSystem.getenv("GITHUB_REPO") || STANDARD_REPO;

if (!token) {
  ergebnis(null, "", "nicht angelegt: Umgebungsvariable GITHUB_TOKEN fehlt");
} else {
  var art = AUFGABEN_ART[text("aufgabenArt")] || text("aufgabenArt");
  var issue = {
    title: "Roboterprogramm " + text("auftragsNummer") + " – " + text("firmenName"),
    body: "Roboterprogramm für den Auftrag **" + text("auftragsNummer") + "** (Greifwerk GmbH, Prozess Zelle einrichten)\n\n"
      + "| Angabe | Wert |\n| --- | --- |\n"
      + "| Firma | " + text("firmenName") + " |\n"
      + "| Einsatzort | " + text("einsatzort") + " |\n"
      + "| Art der Aufgabe | " + art + " |\n"
      + "| Schutzzaun nötig | " + (execution.getVariable("schutzzaunNoetig") === true ? "ja" : "nein") + " |\n"
      + "| Montagetermin | " + text("montageTermin") + " |\n"
      + "| Abnahmetermin | " + text("abnahmeTermin") + " |\n\n"
      + "**Aufgabe des Kunden:** " + text("beschreibung") + "\n\n"
      + "_Angelegt vom Workflow (Prozessinstanz " + execution.getProcessInstanceId() + "). "
      + "Das Issue wird nach der Inbetriebnahme beim Kunden mit den Inbetriebnahmedaten geschlossen._",
    labels: ["roboterprogramm", text("aufgabenArt")]
  };

  try {
    var client = HttpClient.newBuilder().connectTimeout(Duration.ofSeconds(10)).build();
    var request = HttpRequest.newBuilder()
      .uri(URI.create("https://api.github.com/repos/" + repo + "/issues"))
      .timeout(Duration.ofSeconds(20))
      .header("Accept", "application/vnd.github+json")
      .header("Authorization", "Bearer " + token)
      .header("X-GitHub-Api-Version", "2022-11-28")
      .header("User-Agent", "Camunda-Run-Team14-ZelleEinrichten")
      .header("Content-Type", "application/json; charset=utf-8")
      .POST(BodyPublishers.ofString(JSON.stringify(issue)))
      .build();
    var response = client.send(request, BodyHandlers.ofString());
    var status = response.statusCode();

    if (status === 201) {
      var antwort = JSON.parse(String(response.body()));
      ergebnis(antwort.number, String(antwort.html_url), "angelegt: Issue #" + antwort.number + " in " + repo);
    } else {
      ergebnis(null, "", "nicht angelegt: " + fehlerText(status));
    }
  } catch (e) {
    ergebnis(null, "", "nicht angelegt: keine Verbindung zu GitHub (" + String(e).substring(0, 150) + ")");
  }
}
