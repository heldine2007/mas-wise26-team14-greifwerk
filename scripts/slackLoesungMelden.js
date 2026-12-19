// Lösung im Slack-Thread melden (S3, AP-43)
// Eingabe: slackKanal, slackTs, behebungsArt, massnahme
// Ergebnis: Antwort im Thread der Alarmmeldung, slackStatus
// Der Bot-Token kommt aus der Umgebungsvariable SLACK_BOT_TOKEN und gehört nicht ins Repository
// Klappt der Aufruf nicht, läuft der Prozess weiter und slackStatus nennt den Grund

var System = Java.type("java.lang.System");
var URL = Java.type("java.net.URL");
var BufferedReader = Java.type("java.io.BufferedReader");
var InputStreamReader = Java.type("java.io.InputStreamReader");
var OutputStreamWriter = Java.type("java.io.OutputStreamWriter");
var StandardCharsets = Java.type("java.nio.charset.StandardCharsets");

var behebungsArten = {
  fernwartung: "Fernwartung",
  vorOrt: "Einsatz vor Ort"
};

// Ruft eine Methode der Slack Web API auf (POST mit JSON)
function slackAufruf(methode, daten) {
  var token = System.getenv("SLACK_BOT_TOKEN");
  if (!token) {
    throw new Error("SLACK_BOT_TOKEN ist nicht gesetzt");
  }

  var conn = new URL("https://slack.com/api/" + methode).openConnection();
  conn.setConnectTimeout(5000);
  conn.setReadTimeout(10000);
  conn.setRequestProperty("Authorization", "Bearer " + token.trim());
  conn.setRequestMethod("POST");
  conn.setRequestProperty("Content-Type", "application/json; charset=utf-8");
  conn.setDoOutput(true);
  var writer = new OutputStreamWriter(conn.getOutputStream(), StandardCharsets.UTF_8);
  writer.write(JSON.stringify(daten));
  writer.close();

  var statusCode = conn.getResponseCode();
  if (statusCode !== 200) {
    throw new Error("HTTP " + statusCode);
  }
  var reader = new BufferedReader(new InputStreamReader(conn.getInputStream(), StandardCharsets.UTF_8));
  var line, responseBody = "";
  while ((line = reader.readLine()) !== null) {
    responseBody += line;
  }
  reader.close();

  // Slack antwortet auch bei Fehlern mit HTTP 200, deshalb zählt das Feld ok
  var antwort = JSON.parse(responseBody);
  if (!antwort.ok) {
    throw new Error(antwort.error);
  }
  return antwort;
}

// &, < und > sind in Slack Steuerzeichen
function maskieren(text) {
  return String(text).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
}

var text = "*Störung behoben*"
  + "\nBehoben durch: " + behebungsArten[execution.getVariable("behebungsArt")]
  + "\nMaßnahme: " + maskieren(execution.getVariable("massnahme"));

var slackStatus = "Lösung nicht gemeldet";
try {
  var slackTs = execution.getVariable("slackTs");
  if (!slackTs) {
    throw new Error("keine Alarmmeldung vorhanden");
  }
  slackAufruf("chat.postMessage", {
    channel: execution.getVariable("slackKanal"),
    thread_ts: slackTs,
    text: text
  });
  slackStatus = "Lösung gemeldet";
} catch (fehler) {
  slackStatus += " (" + (fehler.message || fehler) + ")";
}
execution.setVariable("slackStatus", slackStatus);
