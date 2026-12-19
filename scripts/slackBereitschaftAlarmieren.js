// Bereitschaft per Slack alarmieren (S3, AP-43)
// Eingabe: firmenName, seriennummer, stoerungsArt, produktionSteht, beschreibung
// Ergebnis: slackKanal, slackTs, slackLink, slackStatus
// Der Bot-Token kommt aus der Umgebungsvariable SLACK_BOT_TOKEN und gehört nicht ins Repository
// Klappt der Aufruf nicht, läuft der Prozess weiter und slackStatus nennt den Grund

var System = Java.type("java.lang.System");
var URL = Java.type("java.net.URL");
var BufferedReader = Java.type("java.io.BufferedReader");
var InputStreamReader = Java.type("java.io.InputStreamReader");
var OutputStreamWriter = Java.type("java.io.OutputStreamWriter");
var StandardCharsets = Java.type("java.nio.charset.StandardCharsets");

var kanal = "#bereitschaft";
var stoerungsArten = {
  stillstand: "Zelle steht",
  sicherheitsstopp: "Sicherheitsstopp ausgelöst",
  qualitaet: "Fehlteile oder Ausschuss",
  sonstiges: "Sonstiges"
};

// Ruft eine Methode der Slack Web API auf, mit Daten als POST (JSON), ohne Daten als GET
function slackAufruf(methode, daten) {
  var token = System.getenv("SLACK_BOT_TOKEN");
  if (!token) {
    throw new Error("SLACK_BOT_TOKEN ist nicht gesetzt");
  }

  var conn = new URL("https://slack.com/api/" + methode).openConnection();
  conn.setConnectTimeout(5000);
  conn.setReadTimeout(10000);
  conn.setRequestProperty("Authorization", "Bearer " + token.trim());
  if (daten) {
    conn.setRequestMethod("POST");
    conn.setRequestProperty("Content-Type", "application/json; charset=utf-8");
    conn.setDoOutput(true);
    var writer = new OutputStreamWriter(conn.getOutputStream(), StandardCharsets.UTF_8);
    writer.write(JSON.stringify(daten));
    writer.close();
  }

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

// Steht die Produktion, bekommen alle im Kanal eine Benachrichtigung
var produktionSteht = execution.getVariable("produktionSteht");
var text = (produktionSteht ? "<!channel> " : "")
  + "*Neue Störung an der Zelle " + maskieren(execution.getVariable("seriennummer")) + "*"
  + "\nKunde: " + maskieren(execution.getVariable("firmenName"))
  + "\nArt der Störung: " + stoerungsArten[execution.getVariable("stoerungsArt")]
  + "\nProduktion steht: " + (produktionSteht ? "ja" : "nein")
  + "\nBeschreibung: " + maskieren(execution.getVariable("beschreibung"));

var slackStatus = "Alarm nicht gesendet";
try {
  var nachricht = slackAufruf("chat.postMessage", { channel: kanal, text: text });
  execution.setVariable("slackKanal", nachricht.channel);
  execution.setVariable("slackTs", nachricht.ts);
  slackStatus = "Alarm gesendet, Link fehlt";

  var link = slackAufruf("chat.getPermalink?channel=" + nachricht.channel + "&message_ts=" + nachricht.ts);
  execution.setVariable("slackLink", link.permalink);
  slackStatus = "Alarm gesendet";
} catch (fehler) {
  slackStatus += " (" + (fehler.message || fehler) + ")";
}
execution.setVariable("slackStatus", slackStatus);
