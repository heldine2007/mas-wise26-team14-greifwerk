/*
 * S2 (Teil 2) – GitHub-Issue mit Inbetriebnahmedaten schließen
 * Subprozess InbetriebnahmeBeimKunden, Script Task "GitHub-Issue mit Inbetriebnahmedaten schließen" (AP-40, AP-41)
 *
 * REST-Aufrufe: 1. POST  https://api.github.com/repos/<GITHUB_REPO>/issues/<githubIssueNummer>/comments
 *               2. PATCH https://api.github.com/repos/<GITHUB_REPO>/issues/<githubIssueNummer>  (state = closed)
 * Eingabe:      githubIssueNummer, seriennummer, eingespielteVersion, montiertAm, sicherheitsPruefungAm,
 *               taktzeitSoll, taktzeitIst, teileImProbelauf, ausschussTeile, geschulteBediener, schulungAm
 * Ergebnis:     githubIssueStatus (Text, geht über die Call Activity zurück an ZelleEinrichten)
 *
 * Konfiguration und Fehlerbehandlung wie githubIssueAnlegen.js: GITHUB_TOKEN und GITHUB_REPO als
 * Umgebungsvariablen; ein Fehler des Dienstes bricht den Subprozess nicht ab, sondern steht in
 * githubIssueStatus. Ohne Issue-Nummer (Anlegen war fehlgeschlagen) wird nichts aufgerufen.
 */
var HttpClient = Java.type("java.net.http.HttpClient");
var HttpRequest = Java.type("java.net.http.HttpRequest");
var BodyPublishers = Java.type("java.net.http.HttpRequest$BodyPublishers");
var BodyHandlers = Java.type("java.net.http.HttpResponse$BodyHandlers");
var URI = Java.type("java.net.URI");
var Duration = Java.type("java.time.Duration");
var JavaSystem = Java.type("java.lang.System");

var STANDARD_REPO = "heldine2007/mas-wise26-team14-greifwerk";

function text(name) {
  var wert = execution.getVariable(name);
  return (wert === null || wert === undefined) ? "" : String(wert);
}

function fehlerText(status) {
  if (status === 401) return "Token ungültig oder abgelaufen (HTTP 401)";
  if (status === 403) return "keine Berechtigung oder Abruflimit erreicht (HTTP 403)";
  if (status === 404) return "Issue oder Repository nicht gefunden (HTTP 404)";
  if (status === 410) return "Issue gelöscht oder Issues abgeschaltet (HTTP 410)";
  if (status === 422) return "GitHub hat die Daten abgelehnt (HTTP 422)";
  return "unerwartete Antwort (HTTP " + status + ")";
}

function senden(client, methode, url, token, daten) {
  var request = HttpRequest.newBuilder()
    .uri(URI.create(url))
    .timeout(Duration.ofSeconds(20))
    .header("Accept", "application/vnd.github+json")
    .header("Authorization", "Bearer " + token)
    .header("X-GitHub-Api-Version", "2022-11-28")
    .header("User-Agent", "Camunda-Run-Team14-Inbetriebnahme")
    .header("Content-Type", "application/json; charset=utf-8")
    .method(methode, BodyPublishers.ofString(JSON.stringify(daten)))
    .build();
  return client.send(request, BodyHandlers.ofString()).statusCode();
}

var nummer = execution.getVariable("githubIssueNummer");
var token = JavaSystem.getenv("GITHUB_TOKEN");
var repo = JavaSystem.getenv("GITHUB_REPO") || STANDARD_REPO;

if (nummer === null || nummer === undefined || String(nummer) === "") {
  execution.setVariable("githubIssueStatus", "nicht geschlossen: kein Issue vorhanden (Anlegen war fehlgeschlagen)");
} else if (!token) {
  execution.setVariable("githubIssueStatus", "nicht geschlossen: Umgebungsvariable GITHUB_TOKEN fehlt");
} else {
  var basis = "https://api.github.com/repos/" + repo + "/issues/" + nummer;
  var kommentar = "### Inbetriebnahme beim Kunden abgeschlossen\n\n"
    + "| Angabe | Wert |\n| --- | --- |\n"
    + "| Seriennummer der Zelle | " + text("seriennummer") + " |\n"
    + "| Eingespielte Programmversion | " + text("eingespielteVersion") + " |\n"
    + "| Montiert am | " + text("montiertAm") + " |\n"
    + "| Sicherheitsprüfung bestanden am | " + text("sicherheitsPruefungAm") + " |\n"
    + "| Taktzeit Ist / Soll | " + text("taktzeitIst") + " s / " + text("taktzeitSoll") + " s |\n"
    + "| Teile im Probelauf, davon Ausschuss | " + text("teileImProbelauf") + ", " + text("ausschussTeile") + " |\n"
    + "| Geschulte Bediener | " + text("geschulteBediener") + " am " + text("schulungAm") + " |\n\n"
    + "_Geschrieben vom Workflow (Prozessinstanz " + execution.getProcessInstanceId() + "). "
    + "Programmversion " + text("eingespielteVersion") + " ist der dokumentierte Stand dieser Zelle._";

  try {
    var client = HttpClient.newBuilder().connectTimeout(Duration.ofSeconds(10)).build();
    var statusKommentar = senden(client, "POST", basis + "/comments", token, { body: kommentar });
    if (statusKommentar !== 201) {
      execution.setVariable("githubIssueStatus", "nicht geschlossen: Kommentar abgelehnt, " + fehlerText(statusKommentar));
    } else {
      var statusSchliessen = senden(client, "PATCH", basis, token, { state: "closed", state_reason: "completed" });
      if (statusSchliessen === 200) {
        execution.setVariable("githubIssueStatus", "geschlossen: Issue #" + nummer + " mit Inbetriebnahmedaten");
      } else {
        execution.setVariable("githubIssueStatus", "Kommentar geschrieben, Issue offen: " + fehlerText(statusSchliessen));
      }
    }
  } catch (e) {
    execution.setVariable("githubIssueStatus", "nicht geschlossen: keine Verbindung zu GitHub (" + String(e).substring(0, 150) + ")");
  }
}
