// Fahrzeit zum Kunden berechnen (S1, AP-38)
// Eingabe: einsatzort
// Ergebnis: fahrzeitMinuten, entfernungKm, fahrzeitStatus
// Der API-Schlüssel kommt aus der Umgebungsvariable ORS_API_KEY und gehört nicht ins Repository
// Klappt der Aufruf nicht, läuft der Prozess weiter, Fahrzeit und Entfernung bleiben leer und fahrzeitStatus nennt den Grund

var System = Java.type("java.lang.System");
var URL = Java.type("java.net.URL");
var BufferedReader = Java.type("java.io.BufferedReader");
var InputStreamReader = Java.type("java.io.InputStreamReader");
var StandardCharsets = Java.type("java.nio.charset.StandardCharsets");

// Standort der Greifwerk GmbH in Berlin-Oberschöneweide, openrouteservice erwartet Länge vor Breite
var standort = "13.5253,52.4550";

// Ruft einen Dienst von openrouteservice per GET auf
function orsAufruf(pfad) {
  var schluessel = System.getenv("ORS_API_KEY");
  if (!schluessel) {
    throw new Error("ORS_API_KEY ist nicht gesetzt");
  }

  var conn = new URL("https://api.heigit.org/" + pfad).openConnection();
  conn.setConnectTimeout(5000);
  conn.setReadTimeout(10000);
  conn.setRequestProperty("Authorization", schluessel.trim());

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
  return JSON.parse(responseBody);
}

var fahrzeitStatus;
try {
  var adresse = encodeURIComponent(execution.getVariable("einsatzort"));
  var treffer = orsAufruf("pelias/v1/search?size=1&boundary.country=DE&text=" + adresse).features;
  if (treffer.length === 0) {
    throw new Error("Einsatzort nicht gefunden");
  }
  var ziel = treffer[0].geometry.coordinates;

  var route = orsAufruf("openrouteservice/v2/directions/driving-car?start=" + standort + "&end=" + ziel[0] + "," + ziel[1]);
  var summe = route.features[0].properties.summary;
  execution.setVariable("fahrzeitMinuten", Math.round(summe.duration / 60));
  execution.setVariable("entfernungKm", Math.round(summe.distance / 1000));
  fahrzeitStatus = "Fahrzeit berechnet";
} catch (fehler) {
  fahrzeitStatus = "Fahrzeit nicht berechnet (" + (fehler.message || fehler) + ")";
}
execution.setVariable("fahrzeitStatus", fahrzeitStatus);
